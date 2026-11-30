const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { execFileSync } = require('node:child_process');
const { runCodexSecurityAgent, runProductionSecurityRemediationCycle, isSecurityRemediationMerged, prepareRestrictedVerificationCommand, readGitHubDefaultBranchTree } = require('../out/securityRemediationProduction.js');

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const git = (root, args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const tree = (root, revision) => new Map(git(root, ['ls-tree', '-r', revision]).split('\n').filter(Boolean).map(line => {
  const match = line.match(/^(\d+)\s+(blob|commit)\s+([0-9a-f]{40})\t(.+)$/);
  return [match[4], `${match[1]}:${match[2]}:${match[3]}`];
}));

test('formal verification is wrapped in a no-network, cleared-environment filesystem sandbox', () => {
  if (process.platform !== 'linux') return;
  const prepared = prepareRestrictedVerificationCommand({ projectPath: '/project', workspacePath: '/isolated/worktree', command: 'npm', args: ['run', 'test'] });
  assert.match(prepared.command, /bwrap$/);
  assert.ok(prepared.args.includes('--unshare-net'));
  assert.ok(prepared.args.includes('--clearenv'));
  assert.deepEqual(prepared.args.slice(-4), ['--', 'npm', 'run', 'test']);
  assert.equal(prepared.args.includes('/home/ubuntu'), false);
});

test('production remediation scheduling never waits for a long project task before returning to the Runtime heartbeat', async () => {
  let operationStarted;
  const started = new Promise(resolve => { operationStarted = resolve; });
  const never = new Promise(() => undefined);
  const cycle = runProductionSecurityRemediationCycle({
    globalDataPath: '/data/nonblocking-remediation',
    projects: [{ path: '/project/nonblocking-remediation', securityRemediationEnabled: true, securityRemediationThreshold: 1 }],
    config: { mode: 'agent_cli', agentCli: 'codex', model: 'auto' },
    operation: async () => {
      operationStarted();
      return never;
    }
  });

  await started;
  const outcome = await Promise.race([
    cycle.then(() => 'returned'),
    new Promise(resolve => setTimeout(() => resolve('blocked'), 50))
  ]);
  assert.equal(outcome, 'returned');
});

test('merge recheck passes the persisted repository to the formal GitHub refresh operation', async () => {
  let refreshed;
  const refreshCalled = new Promise(resolve => { refreshed = resolve; });
  const security = {
    schemaVersion: 2,
    repo: 'owner/project',
    syncedAt: '2026-11-30T00:00:00.000Z',
    complete: true,
    coverage: { dependabot: true, 'code-scanning': true },
    alerts: [{ alertId: 'owner/project/dependabot/7', source: 'Dependabot', title: 'unsafe', severity: 'high', state: 'open', url: '' }]
  };
  const ledger = {
    schemaVersion: 1,
    batchId: 'batch-refresh',
    fingerprint: 'fingerprint-refresh',
    status: 'rechecking',
    alertIds: ['owner/project/dependabot/7'],
    repo: 'owner/project',
    updatedAt: '2026-11-30T00:00:00.000Z'
  };
  await runProductionSecurityRemediationCycle({
    globalDataPath: '/data/recheck-repository',
    projects: [{ path: '/project/recheck-repository', securityRemediationEnabled: true, securityRemediationThreshold: 1 }],
    config: { mode: 'agent_cli', agentCli: 'codex', model: 'auto' },
    operation: async request => {
      if (request.operation === 'read_analysis_state') {
        return request.input.namespace === 'external' ? { revision: 1, value: security } : { revision: 1, value: ledger };
      }
      if (request.operation === 'read_project_autonomy_authorization') return { enabled: true, epoch: 1 };
      if (request.operation === 'read_project_active_run_count') return { count: 0 };
      if (request.operation === 'refresh_project_signal') {
        refreshed(request.input);
        return { value: security };
      }
      if (request.operation === 'write_analysis_state') return { revision: 2, value: request.input.value };
      throw new Error(`unexpected_operation:${request.operation}`);
    }
  });
  const input = await Promise.race([
    refreshCalled,
    new Promise((_, reject) => setTimeout(() => reject(new Error('refresh_not_called')), 200))
  ]);
  assert.equal(input.repo, 'owner/project');
});

test('manual priority and authorization revocation stop the entire automatic Agent process tree', async t => {
  if (process.platform === 'win32') return t.skip('POSIX process-group behavior');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-process-tree-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const executable = path.join(root, 'codex');
  const marker = path.join(root, 'descendant-writes.txt');
  const argsMarker = path.join(root, 'codex-args.json');
  fs.writeFileSync(executable, `#!/usr/bin/env node
const { spawn } = require('node:child_process');
const marker = ${JSON.stringify(marker)};
require('fs').writeFileSync(${JSON.stringify(argsMarker)}, JSON.stringify(process.argv.slice(2)));
spawn(process.execPath, ['-e', 'const fs=require("fs");setInterval(()=>fs.appendFileSync(' + JSON.stringify(marker) + ',"x"),20)'], { stdio: 'ignore' });
setInterval(() => {}, 1000);
`);
  fs.chmodSync(executable, 0o755);
  let manual = false;
  let authorized = true;
  let childPid = 0;
  const lockPath = path.join(root, 'execution.lock');
  fs.mkdirSync(lockPath);
  const selfStat = fs.readFileSync(`/proc/${process.pid}/stat`, 'utf8');
  fs.writeFileSync(path.join(lockPath, 'owner.json'), JSON.stringify({ token: 'test-token', ownerPid: process.pid,
    ownerBirth: String(selfStat.slice(selfStat.lastIndexOf(')') + 2).split(' ')[19]) }));
  t.after(() => { if (childPid) { try { process.kill(-childPid, 'SIGKILL'); } catch {} } });
  const running = runCodexSecurityAgent({
    config: { mode: 'agent_cli', agentCli: executable, model: 'auto' },
    workspacePath: root,
    prompt: 'test',
    launchGuard: { lockPath, token: 'test-token' },
    authorizationCurrent: async () => authorized,
    manualRunActive: async () => manual,
    onProcessStarted: pid => { childPid = pid; }
  });
  while (!fs.existsSync(marker)) await delay(25);
  const codexArgs = JSON.parse(fs.readFileSync(argsMarker, 'utf8'));
  assert.ok(codexArgs.includes('--ignore-user-config'));
  assert.ok(codexArgs.includes('--ignore-rules'));
  assert.ok(codexArgs.includes('sandbox_workspace_write.network_access=false'));
  manual = true;
  await delay(650);
  const pausedSize = fs.statSync(marker).size;
  await delay(250);
  assert.equal(fs.statSync(marker).size, pausedSize);
  manual = false;
  await delay(650);
  assert.ok(fs.statSync(marker).size > pausedSize);
  authorized = false;
  await assert.rejects(() => running, /security_remediation_authorization_revoked/);
  const revokedSize = fs.statSync(marker).size;
  await delay(250);
  assert.equal(fs.statSync(marker).size, revokedSize);
});

test('remote default-branch merge is detected while the local checkout remains stale', async t => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-remote-'));
  const bare = path.join(base, 'remote.git'); const local = path.join(base, 'local'); const merger = path.join(base, 'merger');
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  git(base, ['init', '--bare', bare]); git(base, ['clone', bare, local]);
  git(local, ['config', 'user.email', 'test@solomap.local']); git(local, ['config', 'user.name', 'SoloMap Test']);
  fs.writeFileSync(path.join(local, 'file.txt'), 'base\n'); git(local, ['add', '.']); git(local, ['commit', '-m', 'base']); git(local, ['branch', '-M', 'main']); git(local, ['push', '-u', 'origin', 'main']);
  git(bare, ['symbolic-ref', 'HEAD', 'refs/heads/main']);
  fs.writeFileSync(path.join(local, 'file.txt'), 'fixed\n'); git(local, ['add', '.']); git(local, ['commit', '-m', 'fix']); const resultRevision = git(local, ['rev-parse', 'HEAD']);
  git(local, ['branch', 'feature-with-fix', resultRevision]);
  git(local, ['reset', '--hard', 'HEAD^']);
  git(local, ['checkout', 'feature-with-fix']);
  assert.equal(await isSecurityRemediationMerged(local, { schemaVersion: 1, batchId: 'b', fingerprint: 'f', status: 'awaiting_merge', alertIds: [], repo: 'owner/project', resultRevision, updatedAt: new Date().toISOString() }, { remoteTree: tree(bare, 'main') }), false, 'a local feature branch is not a default-branch merge');
  git(local, ['checkout', 'main']);
  git(base, ['clone', bare, merger]); git(merger, ['config', 'user.email', 'test@solomap.local']); git(merger, ['config', 'user.name', 'SoloMap Test']);
  git(merger, ['fetch', local, resultRevision]); git(merger, ['cherry-pick', 'FETCH_HEAD']); git(merger, ['push', 'origin', 'main']);
  const before = git(local, ['rev-parse', 'HEAD']);
  assert.equal(await isSecurityRemediationMerged(local, { schemaVersion: 1, batchId: 'b', fingerprint: 'f', status: 'awaiting_merge', alertIds: [], repo: 'owner/project', resultRevision, updatedAt: new Date().toISOString() }, { remoteTree: tree(bare, 'main') }), true);
  assert.equal(git(local, ['rev-parse', 'HEAD']), before);
});

test('default-branch tree reads through the authenticated GitHub CLI path', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-gh-tree-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const gh = path.join(root, 'gh');
  const calls = path.join(root, 'calls');
  fs.writeFileSync(gh, `#!/usr/bin/env node
const fs=require('fs'); const args=process.argv.slice(2); fs.appendFileSync(${JSON.stringify(calls)}, JSON.stringify(args)+'\\n');
const endpoint=args[1]||'';
if(endpoint==='repos/owner/private' && args[3]==='.default_branch') process.stdout.write('main');
else if(endpoint==='repos/owner/private/commits/main' && args[3]==='.commit.tree.sha') process.stdout.write('${'a'.repeat(40)}');
else if(endpoint==='repos/owner/private/git/trees/${'a'.repeat(40)}?recursive=1') process.stdout.write(JSON.stringify({truncated:false,tree:[{path:'package-lock.json',mode:'100644',sha:'${'b'.repeat(40)}',type:'blob'}]}));
else process.exit(9);
`, { mode: 0o755 });
  const remote = await readGitHubDefaultBranchTree('owner/private', gh);
  assert.equal(remote.get('package-lock.json'), `100644:blob:${'b'.repeat(40)}`);
  const invoked = fs.readFileSync(calls, 'utf8');
  assert.match(invoked, /repos\/owner\/private\/git\/trees/);
  assert.match(invoked, /repos\/owner\/private\/commits\/main/);
  assert.doesNotMatch(invoked, /git\/commits\/main/);
  assert.doesNotMatch(invoked, /token|credential|helper/i);
});

test('a disabled project continues only an existing manual remediation ledger', async () => {
  let readSecurity = 0;
  await runProductionSecurityRemediationCycle({ globalDataPath: '/data/disabled-ledger', projects: [{ path: '/project/disabled', securityRemediationEnabled: false }],
    config: { mode: 'agent_cli', agentCli: 'codex', model: 'auto' },
    operation: async request => {
      if (request.operation === 'read_analysis_state') {
        if (request.input.namespace === 'security-remediation') return { revision: 0, value: null };
        readSecurity++; return { revision: 0, value: null };
      }
      throw new Error(`unexpected_operation:${request.operation}`);
    } });
  await delay(50);
  assert.equal(readSecurity, 0);
});

test('production manual completion uses only the claimed run intent commit', async () => {
  const ledger = { schemaVersion: 1, batchId: 'manual-batch', fingerprint: 'fingerprint', status: 'manual_running',
    alertIds: ['owner/project/dependabot/7'], repo: 'owner/project', baseRevision: 'base', manualClaimId: 'action-1',
    manualRunIntentId: 'intent-1', updatedAt: '2026-11-30T00:00:00.000Z' };
  let written;
  let resolveWrite;
  const wrote = new Promise(resolve => { resolveWrite = resolve; });
  await runProductionSecurityRemediationCycle({ globalDataPath: '/data/manual-result', projects: [{ path: '/project/manual-result', securityRemediationEnabled: false }],
    config: { mode: 'agent_cli', agentCli: 'codex', model: 'auto' },
    now: () => '2026-11-30T00:01:00.000Z',
    operation: async request => {
      if (request.operation === 'read_analysis_state') {
        if (request.input.namespace === 'security-remediation') return { revision: 1, value: ledger };
        return { revision: 1, value: { schemaVersion: 2, repo: 'owner/project', syncedAt: '2026-11-30T00:00:00.000Z', complete: true, alerts: [] } };
      }
      if (request.operation === 'read_project_autonomy_authorization') return { enabled: true, epoch: 1 };
      if (request.operation === 'read_project_active_run_count') return { count: 0 };
      if (request.operation === 'read_run_intent') {
        assert.equal(request.input.launchIntentId, 'intent-1');
        return { status: { finishedAt: '2026-11-30T00:00:30.000Z', exitCode: 0, workspaceAfterGitHash: 'security-commit' } };
      }
      if (request.operation === 'write_analysis_state') {
        written = request.input.value; resolveWrite(); return { revision: 2, value: written };
      }
      throw new Error(`unexpected_operation:${request.operation}`);
    } });
  await Promise.race([wrote, new Promise((_, reject) => setTimeout(() => reject(new Error('manual_result_not_written')), 500))]);
  assert.equal(written.status, 'awaiting_merge');
  assert.equal(written.resultRevision, 'security-commit');
});
