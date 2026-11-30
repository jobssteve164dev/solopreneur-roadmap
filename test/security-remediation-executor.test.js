const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync, spawn } = require('node:child_process');
const test = require('node:test');

const { executeIsolatedSecurityRemediation, reconcileIsolatedSecurityRemediation } = require('../out/securityRemediationExecutor.js');

function git(root, args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
}
const testVerification = { prepareVerificationCommand: (_workspacePath, command, args) => ({ command, args }) };

test('security remediation commits only in an isolated worktree and leaves a mergeable local branch', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-project-'));
  const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-data-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  t.after(() => fs.rmSync(dataRoot, { recursive: true, force: true }));
  git(root, ['init', '-b', 'main']);
  git(root, ['config', 'user.email', 'test@solomap.local']);
  git(root, ['config', 'user.name', 'SoloMap Test']);
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ scripts: { test: 'node --test' } }));
  fs.writeFileSync(path.join(root, 'dependency.txt'), 'unsafe\n');
  git(root, ['add', '.']);
  git(root, ['commit', '-m', 'base']);
  const base = git(root, ['rev-parse', 'HEAD']);

  const result = await executeIsolatedSecurityRemediation({
    ...testVerification,
    projectPath: root,
    globalDataPath: dataRoot,
    batchId: 'batch-7',
    alertIds: ['owner/project/dependabot/7'],
    alertContexts: [{ alertId: 'owner/project/dependabot/7', source: 'Dependabot', title: 'unsafe dependency', severity: 'high', state: 'open', url: 'https://example.invalid/7', packageName: 'unsafe-package', manifestPath: 'package-lock.json', firstPatchedVersion: '2.0.0' }],
    authorizationEpoch: 3,
    readAuthorization: async () => ({ enabled: true, epoch: 3 }),
    countActiveManualRuns: async () => 0,
    runAgent: async ({ workspacePath, prompt }) => {
      assert.match(prompt, /dependabot\/7/);
      assert.match(prompt, /unsafe-package/);
      assert.match(prompt, /package-lock\.json/);
      assert.match(prompt, /2\.0\.0/);
      fs.writeFileSync(path.join(workspacePath, 'dependency.txt'), 'safe\n');
      return { exitCode: 0, output: 'npm test: passed' };
    }
  });

  assert.equal(git(root, ['rev-parse', 'HEAD']), base);
  assert.notEqual(result.resultRevision, base);
  assert.equal(git(root, ['rev-parse', result.resultBranch]), result.resultRevision);
  assert.equal(fs.existsSync(result.workspacePath), false);
  assert.match(result.verificationSummary, /passed/);

  const recovered = await executeIsolatedSecurityRemediation({
    ...testVerification,
    projectPath: root,
    globalDataPath: dataRoot,
    batchId: 'batch-7',
    alertIds: ['owner/project/dependabot/7'],
    authorizationEpoch: 3,
    readAuthorization: async () => ({ enabled: true, epoch: 3 }),
    countActiveManualRuns: async () => 0,
    runAgent: async () => assert.fail('a completed batch must recover its existing local result')
  });
  assert.equal(recovered.resultRevision, result.resultRevision);
  assert.match(recovered.verificationSummary, /Recovered/);
});

test('authorization revocation aborts before an isolated result can be published', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-revoke-'));
  const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-revoke-data-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  t.after(() => fs.rmSync(dataRoot, { recursive: true, force: true }));
  git(root, ['init', '-b', 'main']);
  git(root, ['config', 'user.email', 'test@solomap.local']);
  git(root, ['config', 'user.name', 'SoloMap Test']);
  fs.writeFileSync(path.join(root, 'file.txt'), 'base\n');
  git(root, ['add', '.']);
  git(root, ['commit', '-m', 'base']);
  await assert.rejects(() => executeIsolatedSecurityRemediation({
    ...testVerification,
    projectPath: root,
    globalDataPath: dataRoot,
    batchId: 'batch-revoked',
    alertIds: ['alert'],
    authorizationEpoch: 3,
    readAuthorization: async () => ({ enabled: false, epoch: 4 }),
    countActiveManualRuns: async () => 0,
    runAgent: async () => ({ exitCode: 0, output: '' })
  }), /security_remediation_authorization_revoked/);
});

test('a successful Agent exit cannot publish a remediation result when the project verification fails', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-validation-'));
  const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-validation-data-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  t.after(() => fs.rmSync(dataRoot, { recursive: true, force: true }));
  git(root, ['init', '-b', 'main']);
  git(root, ['config', 'user.email', 'test@solomap.local']);
  git(root, ['config', 'user.name', 'SoloMap Test']);
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ scripts: { test: 'node -e "process.exit(7)"' } }));
  fs.writeFileSync(path.join(root, 'file.txt'), 'unsafe\n');
  git(root, ['add', '.']);
  git(root, ['commit', '-m', 'base']);

  await assert.rejects(() => executeIsolatedSecurityRemediation({
    ...testVerification,
    projectPath: root,
    globalDataPath: dataRoot,
    batchId: 'batch-validation-fails',
    alertIds: ['alert'],
    authorizationEpoch: 3,
    readAuthorization: async () => ({ enabled: true, epoch: 3 }),
    countActiveManualRuns: async () => 0,
    runAgent: async ({ workspacePath }) => {
      fs.writeFileSync(path.join(workspacePath, 'file.txt'), 'changed-but-unverified\n');
      return { exitCode: 0, output: 'agent exited successfully' };
    }
  }), /security_remediation_verification_failed/);
  assert.equal(git(root, ['branch', '--list', 'solomap/security/*']), '');
});

test('a persisted execution lock prevents a second Runtime from running the same batch concurrently', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-single-flight-'));
  const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-single-flight-data-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  t.after(() => fs.rmSync(dataRoot, { recursive: true, force: true }));
  git(root, ['init', '-b', 'main']);
  git(root, ['config', 'user.email', 'test@solomap.local']);
  git(root, ['config', 'user.name', 'SoloMap Test']);
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ scripts: { test: 'node -e "process.exit(0)"' } }));
  fs.writeFileSync(path.join(root, 'file.txt'), 'unsafe\n');
  git(root, ['add', '.']);
  git(root, ['commit', '-m', 'base']);
  let release;
  let markStarted;
  const started = new Promise(resolve => { markStarted = resolve; });
  const wait = new Promise(resolve => { release = resolve; });
  const input = {
    ...testVerification,
    projectPath: root,
    globalDataPath: dataRoot,
    batchId: 'batch-single-flight',
    alertIds: ['alert'],
    authorizationEpoch: 3,
    readAuthorization: async () => ({ enabled: true, epoch: 3 }),
    countActiveManualRuns: async () => 0
  };
  const executionId = crypto.createHash('sha256').update(`${path.resolve(root)}\0batch-single-flight`).digest('hex').slice(0, 20);
  const staleLock = path.join(dataRoot, 'runtime', 'security-remediation-locks', `${executionId}.lock`);
  fs.mkdirSync(staleLock, { recursive: true });
  fs.writeFileSync(path.join(staleLock, 'owner.json'), JSON.stringify({ token: 'stale', ownerPid: 99999999 }));
  const first = executeIsolatedSecurityRemediation({
    ...input,
    runAgent: async ({ workspacePath }) => {
      markStarted();
      await wait;
      fs.writeFileSync(path.join(workspacePath, 'file.txt'), 'safe\n');
      return { exitCode: 0, output: '' };
    }
  });
  await started;
  await assert.rejects(() => executeIsolatedSecurityRemediation({
    ...input,
    runAgent: async () => assert.fail('the second Runtime must not start an Agent')
  }), /security_remediation_execution_active/);
  release();
  await first;
});

test('manual project work pauses formal verification and verification resumes without publishing early', async t => {
  if (process.platform === 'win32') return t.skip('POSIX process-group behavior');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-verify-pause-'));
  const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-verify-pause-data-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  t.after(() => fs.rmSync(dataRoot, { recursive: true, force: true }));
  git(root, ['init', '-b', 'main']); git(root, ['config', 'user.email', 'test@solomap.local']); git(root, ['config', 'user.name', 'SoloMap Test']);
  fs.writeFileSync(path.join(root, 'verify.js'), `const fs=require('fs');const marker=process.env.MARKER;const stop=process.env.STOP;const timer=setInterval(()=>{fs.appendFileSync(marker,'x');if(fs.existsSync(stop)){clearInterval(timer);process.exit(0)}},20);`);
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ scripts: { test: 'node verify.js' } }));
  fs.writeFileSync(path.join(root, 'file.txt'), 'unsafe\n'); git(root, ['add', '.']); git(root, ['commit', '-m', 'base']);
  const marker = path.join(root, 'verification-marker'); const stop = path.join(root, 'verification-stop');
  const oldMarker = process.env.MARKER; const oldStop = process.env.STOP; process.env.MARKER = marker; process.env.STOP = stop;
  t.after(() => { if (oldMarker === undefined) delete process.env.MARKER; else process.env.MARKER = oldMarker; if (oldStop === undefined) delete process.env.STOP; else process.env.STOP = oldStop; });
  let manual = 0;
  const execution = executeIsolatedSecurityRemediation({ ...testVerification, projectPath: root, globalDataPath: dataRoot, batchId: 'verify-pause', alertIds: ['alert'], authorizationEpoch: 1,
    readAuthorization: async () => ({ enabled: true, epoch: 1 }), countActiveManualRuns: async () => manual,
    runAgent: async ({ workspacePath }) => { fs.writeFileSync(path.join(workspacePath, 'file.txt'), 'safe\n'); return { exitCode: 0, output: '' }; } });
  while (!fs.existsSync(marker)) await new Promise(resolve => setTimeout(resolve, 25));
  manual = 1; await new Promise(resolve => setTimeout(resolve, 400)); const size = fs.statSync(marker).size;
  await new Promise(resolve => setTimeout(resolve, 200)); assert.equal(fs.statSync(marker).size, size);
  manual = 0; fs.writeFileSync(stop, 'stop'); const result = await execution;
  assert.ok(result.resultRevision); assert.equal(fs.existsSync(result.workspacePath), false);
});

test('candidate-controlled commit hooks are not executed by automatic remediation', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-hook-'));
  const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-hook-data-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true })); t.after(() => fs.rmSync(dataRoot, { recursive: true, force: true }));
  git(root, ['init', '-b', 'main']); git(root, ['config', 'user.email', 'test@solomap.local']); git(root, ['config', 'user.name', 'SoloMap Test']);
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ scripts: { test: 'node verify.js' } }));
  fs.writeFileSync(path.join(root, 'verify.js'), 'if(require("fs").readFileSync("file.txt","utf8")!=="safe\\n")process.exit(9);\n');
  fs.writeFileSync(path.join(root, 'file.txt'), 'unsafe\n'); git(root, ['add', '.']); git(root, ['commit', '-m', 'base']);
  const hook = path.join(root, '.git', 'hooks', 'pre-commit'); fs.writeFileSync(hook, '#!/bin/sh\nprintf "broken\\n" > file.txt\ngit add file.txt\n', { mode: 0o755 });
  const result = await executeIsolatedSecurityRemediation({ ...testVerification, projectPath: root, globalDataPath: dataRoot, batchId: 'hook-mutation', alertIds: ['alert'], authorizationEpoch: 1,
    readAuthorization: async () => ({ enabled: true, epoch: 1 }), countActiveManualRuns: async () => 0,
    runAgent: async ({ workspacePath }) => { fs.writeFileSync(path.join(workspacePath, 'file.txt'), 'safe\n'); return { exitCode: 0, output: '' }; } });
  assert.equal(git(root, ['show', `${result.resultBranch}:file.txt`]), 'safe');
});

test('a new Runtime terminates an orphaned automatic process tree before recovering the batch', async t => {
  if (process.platform === 'win32') return t.skip('POSIX process-group behavior');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-orphan-'));
  const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-orphan-data-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true })); t.after(() => fs.rmSync(dataRoot, { recursive: true, force: true }));
  const marker = path.join(root, 'writes');
  const child = spawn(process.execPath, ['-e', `const fs=require('fs');setInterval(()=>fs.appendFileSync(${JSON.stringify(marker)},'x'),20)`], { detached: true, stdio: 'ignore' });
  t.after(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} });
  while (!fs.existsSync(marker)) await new Promise(resolve => setTimeout(resolve, 20));
  const stat = fs.readFileSync(`/proc/${child.pid}/stat`, 'utf8'); const childBirth = String(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19]);
  const batchId = 'orphan-batch'; const executionId = crypto.createHash('sha256').update(`${path.resolve(root)}\0${batchId}`).digest('hex').slice(0, 20);
  const lock = path.join(dataRoot, 'runtime', 'security-remediation-locks', `${executionId}.lock`); fs.mkdirSync(lock, { recursive: true });
  fs.writeFileSync(path.join(lock, 'owner.json'), JSON.stringify({ token: 'orphan', ownerPid: 99999999, ownerBirth: 'missing', childPid: child.pid, childBirth }));
  assert.equal(await reconcileIsolatedSecurityRemediation({ projectPath: root, globalDataPath: dataRoot, batchId }), false);
  const size = fs.statSync(marker).size; await new Promise(resolve => setTimeout(resolve, 150)); assert.equal(fs.statSync(marker).size, size);
});

test('a persisted revocation marker wins the supervisor launch race before go', async t => {
  if (process.platform !== 'linux') return t.skip('Linux process-birth fixture');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-supervisor-race-'));
  const lockPath = path.join(root, 'execution.lock');
  const marker = path.join(root, 'launched');
  const token = crypto.randomUUID();
  const goFile = 'go';
  fs.mkdirSync(lockPath, { recursive: true });
  const stat = fs.readFileSync(`/proc/${process.pid}/stat`, 'utf8');
  const ownerBirth = String(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19]);
  fs.writeFileSync(path.join(lockPath, 'owner.json'), JSON.stringify({ token, ownerPid: process.pid, ownerBirth }));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const payload = Buffer.from(JSON.stringify({
    lockPath,
    token,
    goFile,
    command: process.execPath,
    args: ['-e', `require('fs').writeFileSync(${JSON.stringify(marker)}, 'launched')`],
    cwd: root,
    env: process.env
  })).toString('base64url');
  const supervisor = spawn(process.execPath, [path.join(__dirname, '..', 'out', 'securityRemediationProcessSupervisor.js'), payload], { stdio: 'ignore' });
  t.after(() => { try { process.kill(supervisor.pid, 'SIGKILL'); } catch {} });

  const deadline = Date.now() + 2_000;
  while (Date.now() < deadline) {
    const owner = JSON.parse(fs.readFileSync(path.join(lockPath, 'owner.json'), 'utf8'));
    if (owner.childPid === supervisor.pid) break;
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  assert.equal(JSON.parse(fs.readFileSync(path.join(lockPath, 'owner.json'), 'utf8')).childPid, supervisor.pid);
  fs.writeFileSync(path.join(lockPath, 'revoked'), token, { flag: 'wx' });
  fs.writeFileSync(path.join(lockPath, goFile), 'go', { flag: 'wx' });
  const exitCode = await new Promise(resolve => supervisor.once('close', resolve));

  assert.equal(exitCode, 125);
  assert.equal(fs.existsSync(marker), false);
});

test('a committed candidate survives a Runtime crash before result-branch publication', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-candidate-'));
  const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-security-candidate-data-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true })); t.after(() => fs.rmSync(dataRoot, { recursive: true, force: true }));
  git(root, ['init', '-b', 'main']); git(root, ['config', 'user.email', 'test@solomap.local']); git(root, ['config', 'user.name', 'SoloMap Test']);
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ scripts: { test: 'node -e "process.exit(0)"' } })); fs.writeFileSync(path.join(root, 'file.txt'), 'unsafe\n');
  git(root, ['add', '.']); git(root, ['commit', '-m', 'base']);
  const batchId = 'crash-candidate'; const executionId = crypto.createHash('sha256').update(`${path.resolve(root)}\0${batchId}`).digest('hex').slice(0, 20);
  const candidate = `solomap-internal/security-candidate/${executionId}`; const workspace = path.join(dataRoot, 'runtime', 'security-remediation-worktrees', executionId);
  fs.mkdirSync(path.dirname(workspace), { recursive: true }); git(root, ['branch', candidate]); git(root, ['worktree', 'add', workspace, candidate]);
  fs.writeFileSync(path.join(workspace, 'file.txt'), 'safe\n'); git(workspace, ['add', '.']); git(workspace, ['commit', '-m', `fix(security): remediate ${batchId}`]);
  const expected = git(workspace, ['rev-parse', 'HEAD']);
  const result = await executeIsolatedSecurityRemediation({ ...testVerification, projectPath: root, globalDataPath: dataRoot, batchId, alertIds: ['alert'], authorizationEpoch: 1,
    readAuthorization: async () => ({ enabled: true, epoch: 1 }), countActiveManualRuns: async () => 0,
    runAgent: async () => assert.fail('the committed candidate must be recovered without a second Agent') });
  assert.equal(result.resultRevision, expected); assert.equal(git(root, ['rev-parse', result.resultBranch]), expected);
  assert.equal(git(root, ['branch', '--list', candidate]), ''); assert.equal(fs.existsSync(workspace), false);
});
