import * as childProcess from 'child_process';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import type { ProjectSecurityAlert } from './projectExternalSignals.js';

interface AgentRunResult { exitCode: number; output: string }

export interface IsolatedSecurityRemediationInput {
  projectPath: string;
  globalDataPath: string;
  batchId: string;
  alertIds: string[];
  alertContexts?: ProjectSecurityAlert[];
  authorizationEpoch: number;
  readAuthorization(): Promise<{ enabled: boolean; epoch: number }>;
  countActiveManualRuns(): Promise<number>;
  prepareVerificationCommand(workspacePath: string, command: string, args: string[]): { command: string; args: string[] };
  runAgent(input: {
    workspacePath: string;
    prompt: string;
    authorizationCurrent(): Promise<boolean>;
    manualRunActive(): Promise<boolean>;
    launchGuard: { lockPath: string; token: string };
    onProcessStarted?(pid: number, processBirth?: string): Promise<void> | void;
  }): Promise<AgentRunResult>;
}

export interface IsolatedSecurityRemediationResult {
  executionId: string;
  baseRevision: string;
  resultRevision: string;
  resultBranch: string;
  verificationSummary: string;
  workspacePath: string;
}

function runGit(cwd: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    childProcess.execFile('git', args, { cwd, windowsHide: true, maxBuffer: 8 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) {
        reject(new Error(`security_remediation_git_failed:${args[0]}:${String(stderr || error.message).trim()}`));
        return;
      }
      resolve(String(stdout).trim());
    });
  });
}

async function verifyWorkspace(workspacePath: string, run: (command: string, args: string[], purpose: string) => Promise<string>): Promise<string> {
  const packagePath = path.join(workspacePath, 'package.json');
  if (fs.existsSync(packagePath)) {
    const manifest = JSON.parse(await fs.promises.readFile(packagePath, 'utf8')) as { scripts?: Record<string, unknown> };
    const scripts = manifest.scripts || {};
    const script = ['test', 'compile', 'check', 'build'].find(name => typeof scripts[name] === 'string' && String(scripts[name]).trim());
    if (script) {
      const output = await run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', script], 'verification');
      return `npm run ${script} (exit 0)\n${output}`.trim();
    }
  }
  await runGit(workspacePath, ['diff', 'HEAD', '--check']);
  return 'git diff --check (exit 0)';
}

function executionPrompt(alertIds: string[], alertContexts: ProjectSecurityAlert[] = []): string {
  const contexts = new Map(alertContexts.map(alert => [String(alert.alertId || ''), alert]));
  return [
    '你正在 SoloMap 创建的隔离工作区内处理本项目的高危安全告警。',
    '你处于强制离线沙箱中。只修复下列告警直接涉及的问题，不改变产品边界，不推送、不创建 PR、不部署，也不要切换原项目工作区。',
    '完成最窄相关测试；若项目有既定编译或验证命令，也应执行。不要自行提交，SoloMap 会在验证后记录本地结果。',
    '',
    '告警：',
    ...alertIds.flatMap(id => {
      const alert = contexts.get(id);
      if (!alert) return [`- ${id}`];
      const location = alert.location?.path
        ? `${alert.location.path}${alert.location.startLine ? `:${alert.location.startLine}` : ''}`
        : '';
      return [
        `- ${id}`,
        `  来源：${alert.source || 'GitHub'}；标题：${alert.title || '未提供'}`,
        ...[alert.packageName && `  依赖：${alert.packageName}`, alert.manifestPath && `  清单：${alert.manifestPath}`,
          alert.vulnerableVersionRange && `  受影响版本：${alert.vulnerableVersionRange}`,
          alert.firstPatchedVersion && `  首个修复版本：${alert.firstPatchedVersion}`,
          alert.ruleId && `  规则：${alert.ruleId}`, location && `  位置：${location}`, alert.url && `  参考：${alert.url}`].filter((value): value is string => Boolean(value))
      ];
    })
  ].join('\n');
}

function processBirth(pid: number): string | undefined {
  try {
    if (process.platform === 'linux') {
      const stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8');
      return String(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19] || '');
    }
    if (process.platform === 'darwin') {
      return String(childProcess.execFileSync('/bin/ps', ['-o', 'lstart=', '-p', String(pid)], { encoding: 'utf8' })).trim() || undefined;
    }
    if (process.platform === 'win32') {
      return String(childProcess.execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
        `(Get-Process -Id ${pid} -ErrorAction Stop).StartTime.ToUniversalTime().Ticks`], { encoding: 'utf8', windowsHide: true })).trim() || undefined;
    }
  } catch {}
  return undefined;
}

function processActive(pid: number, birth?: string): boolean {
  if (!Number.isSafeInteger(pid) || pid < 1) return false;
  if (!birth) return false;
  if (birth && processBirth(pid) !== birth) return false;
  try { process.kill(pid, 0); return true; }
  catch (error) { return (error as NodeJS.ErrnoException).code === 'EPERM'; }
}

interface ExecutionLock {
  token: string;
  ownerPid: number;
  ownerBirth?: string;
  childPid?: number;
  childBirth?: string;
  revoked?: boolean;
}

const processSupervisorPath = path.join(__dirname, 'securityRemediationProcessSupervisor.js');

function executionIdentity(projectPath: string, batchId: string): string {
  return crypto.createHash('sha256').update(`${path.resolve(projectPath)}\0${batchId}`).digest('hex').slice(0, 20);
}

function executionLockPath(globalDataPath: string, executionId: string): string {
  return path.join(globalDataPath, 'runtime', 'security-remediation-locks', `${executionId}.lock`);
}

function readExecutionLock(lockPath: string): ExecutionLock | null {
  try { return JSON.parse(fs.readFileSync(path.join(lockPath, 'owner.json'), 'utf8')) as ExecutionLock; }
  catch { return null; }
}

function executionLockActive(lock: ExecutionLock | null): boolean {
  return Boolean(lock && (processActive(lock.ownerPid, lock.ownerBirth)
    || (lock.childPid && processActive(lock.childPid, lock.childBirth))));
}

export function isIsolatedSecurityRemediationActive(input: { projectPath: string; globalDataPath: string; batchId: string }): boolean {
  const executionId = executionIdentity(input.projectPath, input.batchId);
  return executionLockActive(readExecutionLock(executionLockPath(input.globalDataPath, executionId)));
}

function signalProcessTree(pid: number, signal: NodeJS.Signals): void {
  if (process.platform === 'win32') {
    childProcess.execFile('taskkill.exe', ['/PID', String(pid), '/T', ...(signal === 'SIGKILL' ? ['/F'] : [])], { windowsHide: true }, () => undefined);
    return;
  }
  try { process.kill(-pid, signal); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ESRCH') { try { process.kill(pid, signal); } catch {} } }
}

export async function stopIsolatedSecurityRemediation(input: { projectPath: string; globalDataPath: string; batchId: string; onlyIfOwnerExited?: boolean }): Promise<boolean> {
  const lockPath = executionLockPath(input.globalDataPath, executionIdentity(input.projectPath, input.batchId));
  let lock = readExecutionLock(lockPath);
  if (!lock) return false;
  if (input.onlyIfOwnerExited && processActive(lock.ownerPid, lock.ownerBirth)) return false;
  lock = await revokeExecutionLock(lockPath, lock.token);
  if (!lock?.childPid || !processActive(lock.childPid, lock.childBirth)) return false;
  signalProcessTree(lock.childPid, 'SIGTERM');
  const deadline = Date.now() + 2_000;
  while (Date.now() < deadline && processActive(lock.childPid, lock.childBirth)) await new Promise(resolve => setTimeout(resolve, 50));
  if (processActive(lock.childPid, lock.childBirth)) {
    signalProcessTree(lock.childPid, 'SIGKILL');
    const killedDeadline = Date.now() + 2_000;
    while (Date.now() < killedDeadline && processActive(lock.childPid, lock.childBirth)) await new Promise(resolve => setTimeout(resolve, 50));
    if (processActive(lock.childPid, lock.childBirth)) throw new Error('security_remediation_process_tree_still_active');
  }
  return true;
}

export async function reconcileIsolatedSecurityRemediation(input: { projectPath: string; globalDataPath: string; batchId: string }): Promise<boolean> {
  const lockPath = executionLockPath(input.globalDataPath, executionIdentity(input.projectPath, input.batchId));
  const lock = readExecutionLock(lockPath);
  if (!lock) return false;
  if (processActive(lock.ownerPid, lock.ownerBirth)) return true;
  await stopIsolatedSecurityRemediation({ ...input, onlyIfOwnerExited: true });
  return false;
}

async function removeKnownLockDirectory(lockPath: string): Promise<void> {
  await fs.promises.unlink(path.join(lockPath, 'owner.json')).catch(() => undefined);
  await fs.promises.unlink(path.join(lockPath, 'revoked')).catch(() => undefined);
  await fs.promises.rmdir(lockPath).catch(() => undefined);
}

async function acquireExecutionLock(lockPath: string): Promise<ExecutionLock> {
  await fs.promises.mkdir(path.dirname(lockPath), { recursive: true });
  const token = crypto.randomUUID();
  const candidate = `${lockPath}.candidate-${process.pid}-${token}`;
  await fs.promises.mkdir(candidate, { mode: 0o700 });
  const ownerBirth = processBirth(process.pid);
  if (!ownerBirth) { await removeKnownLockDirectory(candidate); throw new Error('security_remediation_process_identity_unavailable'); }
  const lock: ExecutionLock = { token, ownerPid: process.pid, ownerBirth };
  await fs.promises.writeFile(path.join(candidate, 'owner.json'), JSON.stringify(lock), { flag: 'wx', mode: 0o600 });
  for (let attempt = 0; attempt < 8; attempt++) {
    try { await fs.promises.rename(candidate, lockPath); return lock; }
    catch (error) {
      if (!['EEXIST', 'ENOTEMPTY'].includes((error as NodeJS.ErrnoException).code || '')) throw error;
    }
    const existing = readExecutionLock(lockPath);
    if (executionLockActive(existing)) { await removeKnownLockDirectory(candidate); throw new Error('security_remediation_execution_active'); }
    const quarantine = `${lockPath}.stale-${process.pid}-${crypto.randomUUID()}`;
    try {
      await fs.promises.rename(lockPath, quarantine);
      const quarantined = readExecutionLock(quarantine);
      if (quarantined?.token !== existing?.token) {
        try { await fs.promises.rename(quarantine, lockPath); } catch { /* Its owner remains recoverable from quarantine. */ }
        await removeKnownLockDirectory(candidate);
        throw new Error('security_remediation_execution_active');
      }
      await removeKnownLockDirectory(quarantine);
    }
    catch (error) {
      if ((error as Error).message === 'security_remediation_execution_active') throw error;
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') continue;
    }
  }
  await removeKnownLockDirectory(candidate);
  throw new Error('security_remediation_execution_active');
}

async function updateExecutionLock(lockPath: string, lock: ExecutionLock): Promise<void> {
  const current = readExecutionLock(lockPath);
  if (current?.token !== lock.token) throw new Error('security_remediation_execution_lock_lost');
  if (current.revoked) lock.revoked = true;
  const temporary = path.join(lockPath, `owner-${lock.token}.tmp`);
  await fs.promises.writeFile(temporary, JSON.stringify(lock), { flag: 'wx', mode: 0o600 });
  if (readExecutionLock(lockPath)?.token !== lock.token) { await fs.promises.unlink(temporary).catch(() => undefined); throw new Error('security_remediation_execution_lock_lost'); }
  await fs.promises.rename(temporary, path.join(lockPath, 'owner.json'));
}

async function releaseExecutionLock(lockPath: string, token: string): Promise<void> {
  if (readExecutionLock(lockPath)?.token !== token) return;
  await removeKnownLockDirectory(lockPath);
}

async function revokeExecutionLock(lockPath: string, token: string): Promise<ExecutionLock | null> {
  await fs.promises.writeFile(path.join(lockPath, 'revoked'), token, { flag: 'wx', mode: 0o600 }).catch(error => {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  });
  for (let attempt = 0; attempt < 4; attempt++) {
    const current = readExecutionLock(lockPath);
    if (!current || current.token !== token) return current;
    const temporary = path.join(lockPath, `revoke-${crypto.randomUUID()}.tmp`);
    await fs.promises.writeFile(temporary, JSON.stringify({ ...current, revoked: true }), { flag: 'wx', mode: 0o600 });
    if (readExecutionLock(lockPath)?.token !== token) { await fs.promises.unlink(temporary).catch(() => undefined); continue; }
    await fs.promises.rename(temporary, path.join(lockPath, 'owner.json'));
    return readExecutionLock(lockPath);
  }
  throw new Error('security_remediation_execution_lock_lost');
}

export async function executeIsolatedSecurityRemediation(input: IsolatedSecurityRemediationInput): Promise<IsolatedSecurityRemediationResult> {
  const authorizationCurrent = async () => {
    const current = await input.readAuthorization();
    return current.enabled && current.epoch === input.authorizationEpoch;
  };
  if (!await authorizationCurrent()) throw new Error('security_remediation_authorization_revoked');
  if (await input.countActiveManualRuns() > 0) throw new Error('security_remediation_manual_run_active');

  const executionId = executionIdentity(input.projectPath, input.batchId);
  const branch = `solomap/security/${executionId}`;
  const candidateBranch = `solomap-internal/security-candidate/${executionId}`;
  const worktreesRoot = path.join(input.globalDataPath, 'runtime', 'security-remediation-worktrees');
  const workspacePath = path.join(worktreesRoot, executionId);
  const lockPath = executionLockPath(input.globalDataPath, executionId);
  await fs.promises.mkdir(worktreesRoot, { recursive: true });
  try {
    const resultRevision = await runGit(input.projectPath, ['rev-parse', '--verify', `refs/heads/${branch}`]);
    const subject = await runGit(input.projectPath, ['log', '-1', '--format=%s', resultRevision]);
    if (subject !== `fix(security): remediate ${input.batchId}`) throw new Error('security_remediation_result_branch_conflict');
    if (executionLockActive(readExecutionLock(lockPath))) throw new Error('security_remediation_execution_active');
    const recoveryLock = await acquireExecutionLock(lockPath);
    await releaseExecutionLock(lockPath, recoveryLock.token);
    if (fs.existsSync(workspacePath)) {
      const listed = await runGit(input.projectPath, ['worktree', 'list', '--porcelain']);
      if (listed.split(/\r?\n/).includes(`worktree ${workspacePath}`)) {
        await runGit(input.projectPath, ['worktree', 'remove', '--force', workspacePath]);
      }
    }
    await runGit(input.projectPath, ['branch', '-D', candidateBranch]).catch(() => undefined);
    const baseRevision = await runGit(input.projectPath, ['rev-parse', `${resultRevision}^`]);
    return { executionId, baseRevision, resultRevision, resultBranch: branch, verificationSummary: 'Recovered verified local remediation result.', workspacePath };
  } catch (error) {
    if (['security_remediation_result_branch_conflict', 'security_remediation_execution_active'].includes((error as Error).message)) throw error;
    /* No completed local result exists for this batch. */
  }
  const lock = await acquireExecutionLock(lockPath);
  const controlledRun = (cwd: string, command: string, args: string[], purpose: string): Promise<string> => new Promise((resolve, reject) => {
    const goFile = `go-${crypto.randomUUID()}`;
    const payload = Buffer.from(JSON.stringify({ lockPath, token: lock.token, goFile, command, args, cwd, env: { ...process.env, CI: 'true' } })).toString('base64url');
    const child = childProcess.spawn(process.execPath, [processSupervisorPath, payload], { cwd, shell: false, detached: true, windowsHide: true,
      env: { ...process.env, CI: 'true' }, stdio: ['ignore', 'pipe', 'pipe'] });
    const chunks: Buffer[] = [];
    let size = 0;
    let paused = false;
    let stoppedReason = '';
    const signalTree = (signal: NodeJS.Signals) => {
      if (!child.pid) return;
      if (process.platform === 'win32') { childProcess.execFile('taskkill.exe', ['/PID', String(child.pid), '/T', ...(signal === 'SIGKILL' ? ['/F'] : [])], { windowsHide: true }, () => undefined); return; }
      try { process.kill(-child.pid, signal); } catch { child.kill(signal); }
    };
    const capture = (chunk: Buffer) => { chunks.push(Buffer.from(chunk)); size += chunk.length; while (size > 8 * 1024 * 1024 && chunks.length > 1) size -= chunks.shift()!.length; };
    child.stdout.on('data', capture); child.stderr.on('data', capture);
    child.once('error', reject);
    const registered = child.pid ? (async () => {
      const deadline = Date.now() + 5_000;
      while (Date.now() < deadline) {
        const current = readExecutionLock(lockPath);
        if (current?.token === lock.token && current.childPid === child.pid && current.childBirth) {
          Object.assign(lock, current);
          await fs.promises.writeFile(path.join(lockPath, goFile), '', { flag: 'wx', mode: 0o600 });
          return;
        }
        if (child.exitCode !== null) throw new Error('security_remediation_process_supervisor_failed');
        await new Promise(wait => setTimeout(wait, 20));
      }
      throw new Error('security_remediation_process_supervisor_timeout');
    })() : Promise.reject(new Error('security_remediation_process_supervisor_failed'));
    void registered.catch(() => { stoppedReason = 'security_remediation_execution_lock_lost'; signalTree('SIGTERM'); });
    const monitor = setInterval(() => {
      void Promise.all([authorizationCurrent(), input.countActiveManualRuns()]).then(([authorized, manualRuns]) => {
        if (stoppedReason) return;
        if (!authorized) {
          stoppedReason = 'security_remediation_authorization_revoked';
          if (paused && process.platform !== 'win32') signalTree('SIGCONT');
          signalTree('SIGTERM'); const force = setTimeout(() => signalTree('SIGKILL'), 2_000); force.unref(); return;
        }
        const manual = manualRuns > 0;
        if (process.platform === 'win32') { if (manual) { stoppedReason = 'security_remediation_manual_run_active'; signalTree('SIGTERM'); } return; }
        if (manual && !paused) { signalTree('SIGSTOP'); paused = true; }
        else if (!manual && paused) { signalTree('SIGCONT'); paused = false; }
      }).catch(() => { stoppedReason = 'security_remediation_authorization_revoked'; signalTree('SIGTERM'); });
    }, 250);
    monitor.unref();
    child.once('close', code => {
      clearInterval(monitor);
      lock.childPid = undefined; lock.childBirth = undefined;
      void registered.then(async () => {
        await updateExecutionLock(lockPath, lock);
        const output = Buffer.concat(chunks).toString('utf8').trim();
        if (stoppedReason) { reject(new Error(stoppedReason)); return; }
        if (code !== 0) { reject(new Error(`security_remediation_${purpose}_failed:${command}:${code ?? 'unknown'}:${output.slice(-2048)}`)); return; }
        resolve(output);
      }, reject);
    });
  });
  let baseRevision = '';
  let worktreeAdded = false;
  try {
    let candidateRevision = '';
    try { candidateRevision = await runGit(input.projectPath, ['rev-parse', '--verify', `refs/heads/${candidateBranch}`]); } catch {}
    if (candidateRevision) {
      const subject = await runGit(input.projectPath, ['log', '-1', '--format=%s', candidateRevision]);
      if (subject === `fix(security): remediate ${input.batchId}`) {
        if (fs.existsSync(workspacePath)) {
          const listed = await runGit(input.projectPath, ['worktree', 'list', '--porcelain']);
          if (listed.split(/\r?\n/).includes(`worktree ${workspacePath}`)) await runGit(input.projectPath, ['worktree', 'remove', '--force', workspacePath]);
        }
        await runGit(input.projectPath, ['worktree', 'add', workspacePath, candidateBranch]);
        worktreeAdded = true;
        baseRevision = await runGit(workspacePath, ['rev-parse', 'HEAD^']);
        if ((await runGit(workspacePath, ['status', '--porcelain'])).trim()) throw new Error('security_remediation_recovery_workspace_dirty');
        const verificationSummary = await verifyWorkspace(workspacePath, (command, args, purpose) => {
          const prepared = input.prepareVerificationCommand(workspacePath, command, args);
          return controlledRun(workspacePath, prepared.command, prepared.args, purpose);
        });
        if ((await runGit(workspacePath, ['status', '--porcelain'])).trim()) throw new Error('security_remediation_verification_left_workspace_dirty');
        if (!await authorizationCurrent()) throw new Error('security_remediation_authorization_revoked');
        if (await input.countActiveManualRuns() > 0) throw new Error('security_remediation_manual_run_active');
        await controlledRun(input.projectPath, 'git', ['branch', '-f', branch, candidateRevision], 'publish');
        await runGit(input.projectPath, ['worktree', 'remove', '--force', workspacePath]);
        worktreeAdded = false;
        await runGit(input.projectPath, ['branch', '-D', candidateBranch]);
        return { executionId, baseRevision, resultRevision: candidateRevision, resultBranch: branch,
          verificationSummary: `Recovered and reverified local remediation result.\n${verificationSummary}`.slice(-8 * 1024), workspacePath };
      }
    }
    if (fs.existsSync(workspacePath)) {
      const listed = await runGit(input.projectPath, ['worktree', 'list', '--porcelain']);
      if (!listed.split(/\r?\n/).includes(`worktree ${workspacePath}`)) throw new Error('security_remediation_workspace_conflict');
      baseRevision = await runGit(workspacePath, ['rev-parse', 'HEAD']);
      worktreeAdded = true;
    } else {
      baseRevision = candidateRevision || await runGit(input.projectPath, ['rev-parse', 'HEAD']);
      if (!candidateRevision) await runGit(input.projectPath, ['branch', candidateBranch, baseRevision]);
      await runGit(input.projectPath, ['worktree', 'add', workspacePath, candidateBranch]);
      worktreeAdded = true;
    }
    const result = await input.runAgent({
      workspacePath,
      prompt: executionPrompt(input.alertIds, input.alertContexts),
      authorizationCurrent,
      manualRunActive: async () => (await input.countActiveManualRuns()) > 0,
      launchGuard: { lockPath, token: lock.token },
      onProcessStarted: async (pid, childBirth) => {
        lock.childPid = pid;
        lock.childBirth = processBirth(pid) || childBirth;
        if (!lock.childBirth) throw new Error('security_remediation_process_identity_unavailable');
        await updateExecutionLock(lockPath, lock);
      }
    });
    if (!await authorizationCurrent()) throw new Error('security_remediation_authorization_revoked');
    if (result.exitCode !== 0) throw new Error(`security_remediation_agent_failed:${result.exitCode}`);
    await runGit(workspacePath, ['add', '-A']);
    try {
      await runGit(workspacePath, ['diff', '--cached', '--quiet']);
      throw new Error('security_remediation_no_changes');
    } catch (error) {
      if ((error as Error).message === 'security_remediation_no_changes') throw error;
      if (!(error as Error).message.includes('security_remediation_git_failed:diff:')) throw error;
    }
    const parentRevision = await runGit(workspacePath, ['rev-parse', 'HEAD']);
    const treeRevision = await runGit(workspacePath, ['write-tree']);
    const resultRevision = await runGit(workspacePath, [
      '-c', 'user.name=SoloMap Security Remediation', '-c', 'user.email=security-remediation@solomap.local',
      'commit-tree', treeRevision, '-p', parentRevision, '-m', `fix(security): remediate ${input.batchId}`
    ]);
    await runGit(workspacePath, ['update-ref', `refs/heads/${candidateBranch}`, resultRevision, parentRevision]);
    if ((await runGit(workspacePath, ['status', '--porcelain'])).trim()) throw new Error('security_remediation_commit_left_workspace_dirty');
    const verificationSummary = await verifyWorkspace(workspacePath, (command, args, purpose) => {
      const prepared = input.prepareVerificationCommand(workspacePath, command, args);
      return controlledRun(workspacePath, prepared.command, prepared.args, purpose);
    });
    if ((await runGit(workspacePath, ['status', '--porcelain'])).trim()) throw new Error('security_remediation_verification_left_workspace_dirty');
    if (!await authorizationCurrent()) throw new Error('security_remediation_authorization_revoked');
    if (await input.countActiveManualRuns() > 0) throw new Error('security_remediation_manual_run_active');
    await controlledRun(input.projectPath, 'git', ['branch', '-f', branch, resultRevision], 'publish');
    await runGit(input.projectPath, ['worktree', 'remove', '--force', workspacePath]);
    worktreeAdded = false;
    await runGit(input.projectPath, ['branch', '-D', candidateBranch]);
    return {
      executionId,
      baseRevision,
      resultRevision,
      resultBranch: branch,
      verificationSummary: `${verificationSummary}\n${result.output}`.slice(-8 * 1024),
      workspacePath
    };
  } finally {
    if (worktreeAdded) await runGit(input.projectPath, ['worktree', 'remove', '--force', workspacePath]).catch(() => undefined);
    await runGit(input.projectPath, ['branch', '-D', candidateBranch]).catch(() => undefined);
    await releaseExecutionLock(lockPath, lock.token);
  }
}
