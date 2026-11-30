import * as childProcess from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

import { getAgentCliFamily, resolveCommandOnSearchPath } from './agentCli.js';
import type { RuntimeDataRequest } from './autonomousRuntimeControl.js';
import type { CognitiveRuntimeConfig } from './cognitiveRuntimeConfig.js';
import { summarizeSecurityCache, type SecurityCacheFile } from './projectExternalSignals.js';
import type { SolopreneurProject } from './projectRegistry.js';
import { executeIsolatedSecurityRemediation, reconcileIsolatedSecurityRemediation } from './securityRemediationExecutor.js';
import { runSecurityRemediationCycle, type SecurityRemediationState } from './securityRemediationRuntime.js';

type Operation = (request: RuntimeDataRequest) => Promise<unknown>;

const activeProjectCycles = new Map<string, Promise<void>>();
const processSupervisorPath = path.join(__dirname, 'securityRemediationProcessSupervisor.js');

function rawSecurity(value: unknown): SecurityCacheFile | null {
  const envelope = value && typeof value === 'object' ? value as Record<string, unknown> : null;
  const cache = (envelope?.cache && typeof envelope.cache === 'object' ? envelope.cache : envelope) as Record<string, unknown> | null;
  return cache && typeof cache.repo === 'string' && Array.isArray(cache.alerts) ? cache as unknown as SecurityCacheFile : null;
}

async function git(projectPath: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => childProcess.execFile('git', args, {
    cwd: projectPath,
    windowsHide: true,
    maxBuffer: 8 * 1024 * 1024,
    timeout: 15_000,
    killSignal: 'SIGKILL',
    env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null', GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' }
  }, (error, stdout, stderr) => error
    ? reject(new Error(`security_remediation_git_failed:${args[0]}:${String(stderr || error.message).trim()}`))
    : resolve(String(stdout).trim())));
}

function runCommand(command: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => childProcess.execFile(command, args, {
    windowsHide: true, maxBuffer: 16 * 1024 * 1024, timeout: 15_000, killSignal: 'SIGKILL', env: { ...process.env, GH_PROMPT_DISABLED: '1' }
  }, (error, stdout, stderr) => error
    ? reject(new Error(`security_remediation_remote_read_failed:${String(stderr || error.message).trim()}`))
    : resolve(String(stdout).trim())));
}

export async function readGitHubDefaultBranchTree(repo: string, ghPath = resolveCommandOnSearchPath('gh')): Promise<Map<string, string>> {
  if (!ghPath || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) throw new Error('security_remediation_github_access_unavailable');
  const defaultBranch = await runCommand(ghPath, ['api', `repos/${repo}`, '--jq', '.default_branch']);
  if (!defaultBranch) throw new Error('security_remediation_default_branch_unavailable');
  const treeSha = await runCommand(ghPath, ['api', `repos/${repo}/commits/${encodeURIComponent(defaultBranch)}`, '--jq', '.commit.tree.sha']);
  if (!/^[0-9a-f]{40}$/i.test(treeSha)) throw new Error('security_remediation_default_tree_unavailable');
  const response = JSON.parse(await runCommand(ghPath, ['api', `repos/${repo}/git/trees/${treeSha}?recursive=1`])) as { truncated?: boolean; tree?: Array<{ path?: string; mode?: string; sha?: string; type?: string }> };
  if (response.truncated || !Array.isArray(response.tree)) throw new Error('security_remediation_default_tree_incomplete');
  return new Map(response.tree.filter(item => item.path && item.mode && item.sha && ['blob', 'commit'].includes(String(item.type || '')))
    .map(item => [String(item.path), `${String(item.mode)}:${String(item.type)}:${String(item.sha)}`]));
}

export async function isSecurityRemediationMerged(projectPath: string, state: SecurityRemediationState, options: { remoteTree?: Map<string, string> } = {}): Promise<boolean> {
  if (!state.resultRevision || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(state.repo || '')) return false;
  try {
    const changes = (await git(projectPath, ['diff-tree', '--no-commit-id', '--name-status', '-r', '-z', '--no-renames', `${state.resultRevision}^`, state.resultRevision])).split('\0');
    const expected = new Map<string, string | null>();
    for (let index = 0; index + 1 < changes.length; index += 2) {
      const status = changes[index]; const file = changes[index + 1];
      if (!status || !file) continue;
      if (status === 'D') { expected.set(file, null); continue; }
      const row = await git(projectPath, ['ls-tree', state.resultRevision, '--', file]);
      const entry = row.match(/^(\d+)\s+(blob|commit)\s+([0-9a-f]{40})\t/);
      if (!entry) return false;
      expected.set(file, `${entry[1]}:${entry[2]}:${entry[3]}`);
    }
    if (!expected.size) return false;
    const remote = options.remoteTree || await readGitHubDefaultBranchTree(state.repo!);
    return [...expected].every(([file, sha]) => sha === null ? !remote.has(file) : remote.get(file) === sha);
  } catch { return false; }
}

export async function runCodexSecurityAgent(input: {
  config: CognitiveRuntimeConfig;
  workspacePath: string;
  prompt: string;
  authorizationCurrent(): Promise<boolean>;
  manualRunActive(): Promise<boolean>;
  launchGuard: { lockPath: string; token: string };
  onProcessStarted?(pid: number, processBirth?: string): Promise<void> | void;
}): Promise<{ exitCode: number; output: string }> {
  if (input.config.mode !== 'agent_cli' || getAgentCliFamily(input.config.agentCli) !== 'codex') {
    throw new Error('security_remediation_supported_agent_required');
  }
  const command = resolveCommandOnSearchPath(input.config.agentCli);
  if (!command) throw new Error('security_remediation_agent_cli_unavailable');
  const args = ['exec', '--ignore-user-config', '--ignore-rules', '--color', 'never', '-C', input.workspacePath, '--skip-git-repo-check', '--sandbox', 'workspace-write', '--ask-for-approval', 'never', '--config', 'sandbox_workspace_write.network_access=false'];
  if (input.config.model && input.config.model !== 'auto') args.push('--model', input.config.model);
  args.push('-');
  return new Promise((resolve, reject) => {
    const goFile = `go-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const payload = Buffer.from(JSON.stringify({ lockPath: input.launchGuard.lockPath, token: input.launchGuard.token, goFile,
      command, args, cwd: input.workspacePath, env: { ...process.env } })).toString('base64url');
    const child = childProcess.spawn(process.execPath, [processSupervisorPath, payload], {
      cwd: input.workspacePath,
      shell: false,
      detached: true,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe']
    });
    const chunks: Buffer[] = [];
    let capturedBytes = 0;
    let paused = false;
    let revoked = false;
    const signalTree = (signal: NodeJS.Signals) => {
      if (!child.pid) return;
      if (process.platform === 'win32') {
        const args = ['/PID', String(child.pid), '/T', ...(signal === 'SIGKILL' ? ['/F'] : [])];
        childProcess.execFile('taskkill.exe', args, { windowsHide: true }, () => undefined);
        return;
      }
      try { process.kill(-child.pid, signal); }
      catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ESRCH') child.kill(signal); }
    };
    const capture = (chunk: Buffer) => {
      const value = Buffer.from(chunk);
      chunks.push(value);
      capturedBytes += value.length;
      while (capturedBytes > 8 * 1024 * 1024 && chunks.length > 1) capturedBytes -= chunks.shift()!.length;
    };
    child.stdout.on('data', capture);
    child.stderr.on('data', capture);
    child.once('error', reject);
    const registered = child.pid ? (async () => {
      const deadline = Date.now() + 5_000;
      let birth = '';
      while (Date.now() < deadline) {
        try {
          const owner = JSON.parse(fs.readFileSync(path.join(input.launchGuard.lockPath, 'owner.json'), 'utf8')) as { token?: string; childPid?: number; childBirth?: string };
          if (owner.token === input.launchGuard.token && owner.childPid === child.pid && owner.childBirth) { birth = owner.childBirth; break; }
        } catch {}
        if (child.exitCode !== null) throw new Error('security_remediation_process_supervisor_failed');
        await new Promise(wait => setTimeout(wait, 20));
      }
      if (!birth) throw new Error('security_remediation_process_supervisor_timeout');
      await input.onProcessStarted?.(child.pid!, birth);
      await fs.promises.writeFile(path.join(input.launchGuard.lockPath, goFile), '', { flag: 'wx', mode: 0o600 });
    })() : Promise.reject(new Error('security_remediation_process_supervisor_failed'));
    void registered.then(() => child.stdin.end(input.prompt), () => {
        revoked = true;
        signalTree('SIGTERM');
      });
    const monitor = setInterval(() => {
      void Promise.all([input.authorizationCurrent(), input.manualRunActive()]).then(([authorized, manual]) => {
        if (revoked) return;
        if (!authorized) {
          revoked = true;
          if (paused && process.platform !== 'win32') signalTree('SIGCONT');
          signalTree('SIGTERM');
          const force = setTimeout(() => signalTree('SIGKILL'), 2_000);
          force.unref();
          return;
        }
        if (process.platform === 'win32') {
          if (manual) signalTree('SIGTERM');
          return;
        }
        if (manual && !paused) { signalTree('SIGSTOP'); paused = true; }
        else if (!manual && paused) { signalTree('SIGCONT'); paused = false; }
      }).catch(() => {
        revoked = true;
        signalTree('SIGTERM');
      });
    }, 500);
    monitor.unref();
    child.once('close', code => {
      clearInterval(monitor);
      void registered.then(() => {
        if (revoked) { reject(new Error('security_remediation_authorization_revoked')); return; }
        resolve({ exitCode: code ?? -1, output: Buffer.concat(chunks).toString('utf8') });
      }, reject);
    });
  });
}

export function prepareRestrictedVerificationCommand(input: { projectPath: string; workspacePath: string; command: string; args: string[] }): { command: string; args: string[] } {
  if (process.platform !== 'linux') throw new Error('security_remediation_verification_sandbox_unavailable');
  const bubblewrap = resolveCommandOnSearchPath('bwrap');
  if (!bubblewrap) throw new Error('security_remediation_verification_sandbox_unavailable');
  const sandboxArgs = ['--unshare-net', '--unshare-pid', '--die-with-parent', '--new-session',
    '--ro-bind', '/usr', '/usr', '--dev', '/dev', '--proc', '/proc', '--tmpfs', '/tmp',
    '--bind', input.workspacePath, input.workspacePath, '--chdir', input.workspacePath,
    '--clearenv', '--setenv', 'PATH', '/usr/local/bin:/usr/bin:/bin', '--setenv', 'HOME', '/tmp', '--setenv', 'CI', 'true'];
  for (const systemPath of ['/usr/local', '/lib', '/lib64', '/bin']) {
    if (fs.existsSync(systemPath)) sandboxArgs.push('--ro-bind', systemPath, systemPath);
  }
  const dependencies = path.join(input.projectPath, 'node_modules');
  if (fs.existsSync(dependencies)) {
    const target = path.join(input.workspacePath, 'node_modules');
    fs.mkdirSync(target, { recursive: true });
    sandboxArgs.push('--ro-bind', dependencies, target);
  }
  sandboxArgs.push('--', input.command, ...input.args);
  return { command: bubblewrap, args: sandboxArgs };
}

export async function assertRestrictedVerificationSandboxAvailable(): Promise<void> {
  if (process.platform !== 'linux') throw new Error('security_remediation_verification_sandbox_unavailable');
  const bubblewrap = resolveCommandOnSearchPath('bwrap');
  const trueCommand = resolveCommandOnSearchPath('true');
  if (!bubblewrap || !trueCommand) throw new Error('security_remediation_verification_sandbox_unavailable');
  const trustedTrue = fs.realpathSync(trueCommand);
  await new Promise<void>((resolve, reject) => childProcess.execFile(bubblewrap, [
    '--unshare-net', '--unshare-pid', '--die-with-parent', '--new-session', '--ro-bind', '/usr', '/usr',
    '--dev', '/dev', '--proc', '/proc', '--tmpfs', '/tmp', '--clearenv', '--setenv', 'PATH', '/usr/bin:/bin', '--', trustedTrue
  ], { windowsHide: true, timeout: 5_000, env: {} }, (error, _stdout, stderr) => error
    ? reject(new Error(`security_remediation_verification_sandbox_unavailable:${String(stderr || error.message).trim()}`))
    : resolve()));
}

export async function runProductionSecurityRemediationCycle(input: {
  globalDataPath: string;
  projects: SolopreneurProject[];
  config: CognitiveRuntimeConfig;
  operation: Operation;
  now?: () => string;
  onProjectError?(projectPath: string, error: unknown): Promise<void> | void;
}): Promise<{ started: number; rechecked: number }> {
  for (const project of input.projects) {
    const cycleKey = `${input.globalDataPath}\0${project.path}`;
    if (activeProjectCycles.has(cycleKey)) continue;
    const activeExecutions = new Set<string>();
    const readSecurityCache = async (projectPath: string) => {
      const state = await input.operation({ operation: 'read_analysis_state', input: { root: projectPath, namespace: 'external', key: 'security' } }) as { value: unknown };
      const cache = rawSecurity(state.value);
      if (!cache) return { ...summarizeSecurityCache('', { schemaVersion: 2, repo: '', syncedAt: '', alerts: [], complete: false, message: 'Security signals have not been synced' }), complete: false };
      return { ...summarizeSecurityCache(cache.repo, cache), ...cache };
    };
    const cycle = (async () => {
      let preloadedLedger: { revision: number; value: SecurityRemediationState | null } | undefined;
      if (project.securityRemediationEnabled !== true) {
        preloadedLedger = await input.operation({ operation: 'read_analysis_state', input: { root: project.path, namespace: 'security-remediation', key: 'current' } }) as { revision: number; value: SecurityRemediationState | null };
        if (!preloadedLedger.value || !['manual_running', 'awaiting_merge', 'rechecking'].includes(preloadedLedger.value.status)) return;
      }
      await runSecurityRemediationCycle({
      projects: [project],
      readSecurity: readSecurityCache,
      readLedger: async projectPath => {
        if (preloadedLedger) { const value = preloadedLedger; preloadedLedger = undefined; return value; }
        return input.operation({ operation: 'read_analysis_state', input: { root: projectPath, namespace: 'security-remediation', key: 'current' } }) as Promise<{ revision: number; value: SecurityRemediationState | null }>;
      },
      writeLedger: async (projectPath, expectedRevision, value) => input.operation({
        operation: 'write_analysis_state',
        input: {
          root: projectPath,
          namespace: 'security-remediation',
          key: 'current',
          expectedRevision,
          value,
          idempotencyKey: `security-remediation:${value.batchId}:${expectedRevision}:${value.status}`
        }
      }) as Promise<{ revision: number; value: SecurityRemediationState }>,
      readAuthorization: async projectPath => input.operation({ operation: 'read_project_autonomy_authorization', input: { projectPath } }) as Promise<{ enabled: boolean; epoch: number }>,
      countActiveManualRuns: async projectPath => {
        const result = await input.operation({ operation: 'read_project_active_run_count', input: { root: projectPath } }) as { count: number };
        return result.count;
      },
      readManualRun: async (projectPath, state) => {
        if (!state.manualRunIntentId) return null;
        const run = await input.operation({ operation: 'read_run_intent', input: { root: projectPath, launchIntentId: state.manualRunIntentId } }) as { status?: Record<string, unknown> } | null;
        if (!run?.status) return null;
        const finished = Boolean(run.status.finishedAt);
        const exitCode = run.status.exitCode;
        return {
          finished,
          succeeded: finished && Number(exitCode) === 0,
          resultRevision: finished ? String(run.status.workspaceAfterGitHash || '') : ''
        };
      },
      isExecutionActive: async (projectPath, state) => activeExecutions.has(state.batchId)
        || await reconcileIsolatedSecurityRemediation({ projectPath, globalDataPath: input.globalDataPath, batchId: state.batchId }),
      isMerged: isSecurityRemediationMerged,
      preflightExecution: () => assertRestrictedVerificationSandboxAvailable(),
      execute: async execution => {
        activeExecutions.add(execution.batchId);
        try {
          return await executeIsolatedSecurityRemediation({
            projectPath: execution.projectPath,
            globalDataPath: input.globalDataPath,
            batchId: execution.batchId,
            alertIds: execution.alertIds,
            alertContexts: execution.alertContexts,
            authorizationEpoch: execution.authorizationEpoch,
            readAuthorization: async () => {
              const [authorization, ledger] = await Promise.all([
                input.operation({ operation: 'read_project_autonomy_authorization', input: { projectPath: execution.projectPath } }) as Promise<{ enabled: boolean; epoch: number }>,
                input.operation({ operation: 'read_analysis_state', input: { root: execution.projectPath, namespace: 'security-remediation', key: 'current' } }) as Promise<{ value: SecurityRemediationState | null }>
              ]);
              return {
                ...authorization,
                enabled: authorization.enabled && ledger.value?.batchId === execution.batchId && ledger.value.status === 'running'
              };
            },
            countActiveManualRuns: async () => {
              const result = await input.operation({ operation: 'read_project_active_run_count', input: { root: execution.projectPath } }) as { count: number };
              return result.count;
            },
            prepareVerificationCommand: (workspacePath, command, args) => prepareRestrictedVerificationCommand({
              projectPath: execution.projectPath, workspacePath, command, args
            }),
            runAgent: agent => runCodexSecurityAgent({ ...agent, config: input.config })
          });
        } finally { activeExecutions.delete(execution.batchId); }
      },
      refreshSecurity: async (projectPath, state) => {
        const current = await readSecurityCache(projectPath);
        if (!state.repo || current.repo !== state.repo) throw new Error('security_remediation_repository_changed');
        await input.operation({ operation: 'refresh_project_signal', input: { root: projectPath, repo: state.repo, kind: 'security', force: true } });
        const refreshed = await readSecurityCache(projectPath);
        if (refreshed.repo !== state.repo) throw new Error('security_remediation_repository_changed');
        return refreshed;
      },
      onProjectError: input.onProjectError,
      now: input.now ?? (() => new Date().toISOString())
      });
    })().then(() => undefined, async error => {
      try { await input.onProjectError?.(project.path, error); }
      catch { /* Diagnostics must not turn a settled background cycle into an unhandled rejection. */ }
    }).finally(() => {
      activeProjectCycles.delete(cycleKey);
    });
    activeProjectCycles.set(cycleKey, cycle);
  }
  return { started: 0, rechecked: 0 };
}
