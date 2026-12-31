const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

test('workspace evidence preserves project changes and excludes internal or ignored files without writing snapshots', async () => {
  const { snapshotWorkspace, workspaceChanges } = require('../out/runWorkspace.js');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-workspace-'));
  execFileSync('git', ['init', '-q', root]);
  fs.mkdirSync(path.join(root, '.solopreneur'));
  fs.writeFileSync(path.join(root, '.gitignore'), '*.secret\n.solopreneur/\n');
  fs.writeFileSync(path.join(root, 'old.txt'), 'before');
  fs.writeFileSync(path.join(root, 'gone.txt'), 'gone');
  fs.writeFileSync(path.join(root, 'ignored.secret'), 'private');
  fs.writeFileSync(path.join(root, '.solopreneur', 'roadmap.csv'), 'user roadmap');
  fs.writeFileSync(path.join(root, '.solopreneur', 'status.json'), 'internal');
  fs.mkdirSync(path.join(root, 'node_modules'));
  fs.writeFileSync(path.join(root, 'node_modules', 'dependency'), 'package');
  const before = await snapshotWorkspace(root);
  assert.deepEqual(Object.keys(before).sort(), ['.gitignore', '.solopreneur/roadmap.csv', 'gone.txt', 'old.txt']);
  fs.writeFileSync(path.join(root, 'old.txt'), 'longer content');
  fs.writeFileSync(path.join(root, 'new 🌿.txt'), 'new');
  fs.writeFileSync(path.join(root, '__proto__'), 'a real user file');
  fs.unlinkSync(path.join(root, 'gone.txt')); // Only this test's newly generated file.
  const after = await snapshotWorkspace(root);
  assert.deepEqual(workspaceChanges(before, after), ['A __proto__', 'A new 🌿.txt', 'D gone.txt', 'M old.txt']);
  assert.deepEqual(fs.readdirSync(path.join(root, '.solopreneur')).sort(), ['roadmap.csv', 'status.json']);
});

test('unversioned workspace evidence applies existing generated-directory exclusions and propagates unavailable roots', async () => {
  const { snapshotWorkspace } = require('../out/runWorkspace.js');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-workspace-unversioned-'));
  for (const dir of ['out', 'build', '.next', 'src', '.solopreneur', '.git', 'node_modules']) fs.mkdirSync(path.join(root, dir));
  for (const dir of ['out', 'build', '.next', 'src', '.solopreneur', '.git', 'node_modules']) fs.writeFileSync(path.join(root, dir, 'data'), 'body');
  assert.deepEqual(Object.keys(await snapshotWorkspace(root)), ['src/data']);
  await assert.rejects(snapshotWorkspace(path.join(root, 'missing')), /ENOENT/);
});

test('large Git file inventories are read completely rather than bounded by exec maxBuffer', async () => {
  const { snapshotWorkspace } = require('../out/runWorkspace.js');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-workspace-inventory-'));
  execFileSync('git', ['init', '-q', root]);
  for (let index = 0; index < 5000; index++) fs.writeFileSync(path.join(root, `file-${String(index).padStart(5, '0')}-${'x'.repeat(210)}`), 'body');
  const snapshot = await snapshotWorkspace(root);
  assert.equal(Object.keys(snapshot).length, 5000);
  assert.equal(fs.readdirSync(root).length, 5001);
});

test('sealed Git evidence keeps the editable roadmap and excludes ignored or internal state', async () => {
  const { captureRunGitEvidence, snapshotWorkspace } = require('../out/runWorkspace.js');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-git-evidence-boundary-'));
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
  git('init', '-q'); git('config', 'user.name', 'Fixture'); git('config', 'user.email', 'fixture@example.invalid');
  fs.mkdirSync(path.join(root, '.solopreneur'));
  fs.writeFileSync(path.join(root, '.solopreneur', 'roadmap.csv'), 'original roadmap');
  fs.writeFileSync(path.join(root, 'ignored.secret'), 'original secret');
  fs.writeFileSync(path.join(root, '.gitignore'), 'ignored.secret\n');
  git('add', '-f', '.solopreneur/roadmap.csv', 'ignored.secret', '.gitignore'); git('commit', '-q', '-m', 'fixture baseline');
  const baseline = git('rev-parse', 'HEAD');
  fs.writeFileSync(path.join(root, '.solopreneur', 'roadmap.csv'), 'actual changed user roadmap');
  fs.writeFileSync(path.join(root, 'ignored.secret'), 'private new secret');
  fs.writeFileSync(path.join(root, '.solopreneur', 'agent_status.json'), 'internal state');
  const evidence = await captureRunGitEvidence(root, baseline, await snapshotWorkspace(root));
  assert.equal(evidence.available, true); assert.ok(evidence.patch.includes('actual changed user roadmap'));
  assert.ok(!evidence.patch.includes('private new secret')); assert.ok(!evidence.patch.includes('internal state'));
  assert.equal(Object.hasOwn(evidence.files, 'ignored.secret'), false);
  assert.ok(evidence.files['.solopreneur/roadmap.csv']);
});

test('file fingerprints support a project root alias and reject a file symlink outside the project', async () => {
  const { captureRunGitEvidence, snapshotWorkspace, matchesRunFileEvidence } = require('../out/runWorkspace.js');
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-file-evidence-alias-'));
  const root = path.join(base, 'project'); const alias = path.join(base, 'alias'); fs.mkdirSync(root);
  fs.symlinkSync(root, alias, 'dir'); fs.writeFileSync(path.join(root, 'result.txt'), 'original actual content🌿');
  fs.writeFileSync(path.join(base, 'outside.txt'), 'outside'); fs.symlinkSync(path.join(base, 'outside.txt'), path.join(root, 'outside-link.txt'));
  const evidence = await captureRunGitEvidence(alias, '', await snapshotWorkspace(alias));
  assert.ok(evidence.files['result.txt']); assert.equal(matchesRunFileEvidence(alias, 'result.txt', evidence.files['result.txt']), true);
  assert.equal(Object.hasOwn(evidence.files, 'outside-link.txt'), false);
});

test('unversioned snapshots and hashes use bounded concurrency and retain fresh byte evidence', async t => {
  const { snapshotWorkspace, captureRunGitEvidence, matchesRunFileEvidence } = require('../out/runWorkspace.js');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-evidence-refresh-'));
  for (let i = 0; i < 80; i++) fs.writeFileSync(path.join(root, String(i)), 'one');
  const stat = fs.promises.stat, open = fs.promises.open;
  let pending = 0, peak = 0, reads = 0;
  t.mock.method(fs.promises, 'stat', async (...args) => {
    peak = Math.max(peak, ++pending);
    try { return await stat(...args); } finally { pending--; }
  });
  t.mock.method(fs.promises, 'open', async (...args) => {
    if (String(args[0]).startsWith(root + path.sep)) reads++;
    return open(...args);
  });
  const snapshot = await snapshotWorkspace(root);
  assert.ok(peak > 1 && peak <= 32);
  const capture = () => captureRunGitEvidence(root, '', snapshot);
  const first = await capture();
  assert.equal(Object.keys(first.files).length, 80);
  assert.equal(reads, 80);
  reads = 0;
  assert.deepEqual((await capture()).files, first.files);
  if (fs.statSync(path.join(root, '0'), { bigint: true }).ctimeNs % 1000000n !== 0n) assert.ok(reads < 80);
  const file = path.join(root, '0');
  const before = fs.statSync(file);
  fs.writeFileSync(file, 'two');
  fs.utimesSync(file, before.atime, before.mtime);
  fs.renameSync(path.join(root, '1'), path.join(root, 'moved'));
  fs.symlinkSync(file, path.join(root, '1'));
  const next = await capture();
  assert.equal(matchesRunFileEvidence(root, '0', next.files['0']), true);
  assert.notEqual(next.files['0'].digest, first.files['0'].digest);
  assert.equal(Object.hasOwn(next.files, '1'), false);
});

test('a moving file retries without publishing stale hashes or preventing other evidence', async t => {
  const { snapshotWorkspace, captureRunGitEvidence, matchesRunFileEvidence } = require('../out/runWorkspace.js');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-workspace-moving-'));
  for (const name of ['stable', 'once', 'active']) fs.writeFileSync(path.join(root, name), 'start');
  const open = fs.promises.open;
  let once = true;
  t.mock.method(fs.promises, 'open', async (file, ...args) => {
    const handle = await open(file, ...args);
    if (file === path.join(root, 'active') || (once && file === path.join(root, 'once'))) {
      if (file === path.join(root, 'once')) once = false;
      fs.appendFileSync(file, 'more');
    }
    return handle;
  });
  const snapshot = await snapshotWorkspace(root);
  const evidence = await captureRunGitEvidence(root, '', snapshot);
  assert.ok(snapshot.active);
  assert.equal(Object.hasOwn(evidence.files, 'active'), false);
  for (const name of ['once', 'stable']) assert.ok(matchesRunFileEvidence(root, name, evidence.files[name]));
});
