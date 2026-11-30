const assert = require('node:assert/strict');
const test = require('node:test');
const { todaySecurityRevision } = require('../out/todayDecisionInputs.js');

test('Today security revision changes only with decision-relevant security semantics', () => {
  const cache = {
    cache: {
      repo: 'owner/project',
      syncedAt: '2026-11-30T00:00:00.000Z',
      complete: true,
      coverage: { dependabot: true, 'code-scanning': true },
      alerts: [{ alertId: 'alert-7', source: 'Dependabot', title: 'unsafe', severity: 'high', state: 'open', url: '' }],
      remediation: { batchId: 'batch-7', fingerprint: 'fingerprint-7', threshold: 1 }
    },
    requestedAt: 1
  };
  const ledger = { batchId: 'batch-7', fingerprint: 'fingerprint-7', status: 'pending', alertIds: ['alert-7'], updatedAt: '2026-11-30T00:00:00.000Z' };
  const first = todaySecurityRevision(cache, ledger);
  const refreshed = todaySecurityRevision({ ...cache, requestedAt: 2, cache: { ...cache.cache, syncedAt: '2026-11-30T00:05:00.000Z' } }, { ...ledger, updatedAt: '2026-11-30T00:05:00.000Z' });
  assert.equal(refreshed, first);
  assert.notEqual(todaySecurityRevision(cache, { ...ledger, status: 'completed' }), first);
  assert.notEqual(todaySecurityRevision({ ...cache, cache: { ...cache.cache, alerts: [] } }, ledger), first);
  const withLow = { ...cache, cache: { ...cache.cache, alerts: [...cache.cache.alerts, { alertId: 'low-1', source: 'Dependabot', title: 'low', severity: 'low', state: 'open', url: '' }] } };
  assert.equal(todaySecurityRevision(withLow, ledger), first);
});
