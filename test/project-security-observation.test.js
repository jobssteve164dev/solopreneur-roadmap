const assert = require('node:assert/strict');
const test = require('node:test');
const { summarizeSecurityCache } = require('../out/projectExternalSignals.js');

test('only a fresh observation with confirmed coverage can establish a clean project', () => {
  const cache = { schemaVersion: 1, repo: 'owner/project', syncedAt: '2026-11-29T00:00:00Z', alerts: [], message: '' };
  for (const complete of [undefined, false, true]) {
    const observation = { ...cache, complete };
    assert.equal(summarizeSecurityCache(cache.repo, observation).status, complete ? 'healthy' : 'unknown');
    assert.equal(summarizeSecurityCache(cache.repo, observation, true).status, 'unknown');
  }
  const high = { source: 'Dependabot', state: 'open', severity: 'high', title: 'dependency', url: '' };
  assert.equal(summarizeSecurityCache(cache.repo, { ...cache, complete: false, alerts: [high] }).status, 'risk');
});

test('fresh paginated GitHub observation survives the database round trip', async t => {
  const fs = require('node:fs');
  const os = require('node:os');
  const path = require('node:path');
  const { configureExternalSignalDataRequest, loadExternalSecuritySummary } = require('../out/projectExternalSignals.js');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-alert-pages-'));
  const gh = path.join(root, 'gh');
  fs.writeFileSync(gh, `#!/usr/bin/env node
const endpoint = process.argv[3] || '';
if (!process.argv.includes('--paginate') || !process.argv.includes('--jq')) process.exit(2);
const alert = number => ({ number, state: 'open', security_advisory: {severity:'high', summary:'dependency'},
  dependency: { package: { name: 'unsafe-package' }, manifest_path: 'package-lock.json' },
  security_vulnerability: { vulnerable_version_range: '<2.0.0', first_patched_version: { identifier: '2.0.0' } },
  html_url: 'https://github.com/owner/project/security/dependabot/' + number });
if (process.env.SOLOMAP_TEST_ALERT_PHASE === 'outage') process.exit(1);
if (endpoint.includes('code-scanning') && process.env.SOLOMAP_TEST_ALERT_PHASE === 'partial') process.exit(1);
if (endpoint.includes('dependabot') && process.env.SOLOMAP_TEST_ALERT_PHASE === 'downgrade') {
  const row = alert(1);
  row.security_advisory.severity = 'medium';
  process.stdout.write(JSON.stringify(row) + '\\n', () => process.exit(1));
} else if (endpoint.includes('dependabot') && !process.env.SOLOMAP_TEST_ALERT_PHASE) {
  for (const row of [...Array.from({length:100}, (_, i) => alert(i + 1)), alert(100), alert(101)]) console.log(JSON.stringify(row));
}
`, { mode: 0o755 });
  const originalPath = process.env.PATH;
  process.env.PATH = root + path.delimiter + originalPath;
  t.after(() => {
    process.env.PATH = originalPath;
    configureExternalSignalDataRequest(require('../out/autonomousRuntimeControl.js').sendRuntimeDataRequest);
    fs.unlinkSync(gh);
    fs.rmdirSync(root);
  });
  let saved;
  configureExternalSignalDataRequest(async (_, {operation, input}) => {
    if (operation === 'read_project_registry') return { registry: { projects: [{path: root, securityRemediationEnabled: false, securityRemediationThreshold: 200}], hiddenProjects: [] } };
    if (operation === 'read_analysis_state') return {value: saved ? {cache:saved} : null};
    if (operation === 'reserve_external_refresh') return { requestId: input.requestId, generation: 1 };
    assert.equal(operation, 'commit_external_refresh');
    saved = structuredClone(input.cache);
    return { accepted: true, state: {value: { cache: structuredClone(input.cache) }} };
  });
  const summary = await loadExternalSecuritySummary(root, { globalDataPath: root, resolvedRepo: 'owner/project', force: true });
  assert.equal(summary.stale, false);
  assert.equal(summary.openCriticalHigh, 101);
  assert.equal(saved.observation.openHigh.length, 101);
  assert.equal(saved.alerts[0].packageName, 'unsafe-package');
  assert.equal(saved.alerts[0].manifestPath, 'package-lock.json');
  assert.equal(saved.alerts[0].firstPatchedVersion, '2.0.0');
  assert.equal(saved.remediation.threshold, 200, 'an observation episode exists before the automatic threshold is reached');
  assert.equal(saved.remediation.batchId.length > 0, true, 'a disabled project still records a manual-remediation candidate');
  const batch = saved.remediation.batchId;
  assert.ok(batch);
  await loadExternalSecuritySummary(root, {globalDataPath:root, resolvedRepo:'owner/project', force:true});
  assert.equal(saved.remediation.batchId, batch);
  const options = { globalDataPath: root, resolvedRepo: 'owner/project', force: true };
  const previousPhase = process.env.SOLOMAP_TEST_ALERT_PHASE;
  t.after(() => {
    if (previousPhase === undefined) delete process.env.SOLOMAP_TEST_ALERT_PHASE;
    else process.env.SOLOMAP_TEST_ALERT_PHASE = previousPhase;
  });
  process.env.SOLOMAP_TEST_ALERT_PHASE = 'outage';
  const unavailable = await loadExternalSecuritySummary(root, options);
  assert.equal(unavailable.status, 'unknown');
  assert.equal(unavailable.openCriticalHigh, 0);
  assert.equal(unavailable.lastKnownHigh.length, 101);
  assert.equal(saved.observation.awaitingRecheck.length, 101);
  process.env.SOLOMAP_TEST_ALERT_PHASE = 'partial';
  assert.equal((await loadExternalSecuritySummary(root, options)).status, 'unknown');
  assert.equal(saved.observation.noLongerHigh.length, 101);
  assert.equal(saved.coverage['code-scanning'], false);
  process.env.SOLOMAP_TEST_ALERT_PHASE = 'clear';
  assert.equal((await loadExternalSecuritySummary(root, options)).status, 'healthy');
  assert.deepEqual(saved.observation.noLongerHigh, []);
  delete process.env.SOLOMAP_TEST_ALERT_PHASE;
  await loadExternalSecuritySummary(root, options);
  assert.notEqual(saved.remediation.batchId, batch, 'a recurrence is a new episode');
  process.env.SOLOMAP_TEST_ALERT_PHASE = 'downgrade';
  await loadExternalSecuritySummary(root, options);
  assert.equal(saved.observation.noLongerHigh.length, 1);
  assert.equal(saved.lastKnownHigh.length, 100);
  assert.ok(saved.lastKnownHigh.every(alert => alert.severity === 'high'));
  saved = {schemaVersion: 1, repo: 'owner/project', syncedAt: new Date().toISOString(), alerts: [
    {source: 'Dependabot', title: 'legacy dependency', severity: 'high', state: 'open', url: ''}
  ], message: ''};
  process.env.SOLOMAP_TEST_ALERT_PHASE = 'outage';
  const legacy = await loadExternalSecuritySummary(root, options);
  assert.equal(legacy.openCriticalHigh, 0);
  assert.equal(legacy.lastKnownHigh[0].title, 'legacy dependency');
});

test('a security automation preference belongs to its project and survives registry persistence', () => {
  const { normalizeProjectsForStorage } = require('../out/projectRegistry.js');
  const [enabled, other] = normalizeProjectsForStorage([
    { name: 'One', path: '/one', securityRemediationEnabled: true, securityRemediationThreshold: 4 },
    { name: 'Two', path: '/two' }
  ]);
  assert.equal(enabled.securityRemediationEnabled, true);
  assert.equal(enabled.securityRemediationThreshold, 4);
  assert.equal(Boolean(other.securityRemediationEnabled), false);
});
