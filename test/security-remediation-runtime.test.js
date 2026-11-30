const assert = require('node:assert/strict');
const test = require('node:test');

const {
  decideSecurityRemediation,
  manualSecurityRemediationClaim,
  claimManualSecurityRemediationLedger,
  runSecurityRemediationCycle
} = require('../out/securityRemediationRuntime.js');

test('manual launch retries a database race and starts only after owning the ledger', async () => {
  let revision = 0;
  let value = null;
  let writes = 0;
  const claimed = await claimManualSecurityRemediationLedger({
    batchId: 'batch-7', fingerprint: 'fingerprint-7', alertIds: ['owner/project/dependabot/7'],
    baseRevision: 'base', repo: 'owner/project', manualClaimId: 'launch-race', manualRunIntentId: 'intent-race', now: () => '2026-11-29T10:00:00.000Z',
    read: async () => ({ revision, value }),
    write: async (expectedRevision, next) => {
      writes++;
      if (writes === 1) { revision++; throw new Error('revision_conflict'); }
      assert.equal(expectedRevision, revision); value = next; revision++; return { value };
    }
  });
  assert.equal(writes, 2);
  assert.equal(claimed.manualClaimId, 'launch-race');
  assert.equal(claimed.status, 'manual_running');
});

test('a completed old episode does not block manual ownership of a new batch', () => {
  const claimed = manualSecurityRemediationClaim({ schemaVersion: 1, batchId: 'old', fingerprint: 'old', status: 'completed', alertIds: ['old'],
    lastAutomaticStartedAt: '2026-11-29T10:00:00.000Z', updatedAt: '2026-11-29T10:00:00.000Z' }, {
    batchId: 'new', fingerprint: 'new-fingerprint', alertIds: ['owner/project/dependabot/8'], baseRevision: 'base',
    repo: 'owner/project', manualClaimId: 'launch-new', manualRunIntentId: 'intent-new', now: '2026-11-30T10:00:00.000Z'
  });
  assert.equal(claimed.batchId, 'new');
  assert.deepEqual(claimed.alertIds, ['owner/project/dependabot/8']);
  assert.equal(claimed.lastAutomaticStartedAt, '2026-11-29T10:00:00.000Z');
  assert.equal(claimed.resultRevision, undefined);
});

const candidate = {
  schemaVersion: 2,
  repo: 'owner/project',
  syncedAt: '2026-11-29T10:00:00.000Z',
  complete: true,
  coverage: { dependabot: true, 'code-scanning': true },
  alerts: [
    { alertId: 'owner/project/dependabot/7', source: 'Dependabot', severity: 'high', state: 'open', title: 'unsafe dependency', url: '' }
  ],
  remediation: { threshold: 1, batchId: 'batch-7', fingerprint: 'fingerprint-7' }
};

test('manual project work keeps a security batch pending without claiming execution', () => {
  const result = decideSecurityRemediation({
    current: null,
    security: candidate,
    policy: { enabled: true, threshold: 1, authorizationEnabled: true },
    activeManualRuns: 1,
    merged: false,
    now: '2026-11-29T10:00:01.000Z'
  });
  assert.equal(result.action, 'wait');
  assert.equal(result.state.status, 'pending');
  assert.equal(result.state.waitingReason, 'manual_run_active');
});

test('a manual security action permanently takes over the same running automatic batch', () => {
  const running = {
    schemaVersion: 1,
    batchId: 'batch-7',
    fingerprint: 'fingerprint-7',
    status: 'running',
    alertIds: ['owner/project/dependabot/7'],
    repo: 'owner/project',
    updatedAt: '2026-11-29T10:00:00.000Z'
  };
  const claimed = manualSecurityRemediationClaim(running, {
    batchId: 'batch-7', fingerprint: 'fingerprint-7', alertIds: running.alertIds,
    baseRevision: 'base', repo: 'owner/project', manualClaimId: 'launch-1', manualRunIntentId: 'intent-1', now: '2026-11-29T10:00:01.000Z'
  });
  assert.equal(claimed.status, 'manual_running');
  assert.equal(claimed.baseRevision, 'base');
  assert.equal(claimed.manualClaimId, 'launch-1');
  assert.equal(claimed.manualRunIntentId, 'intent-1');
});

test('authorization recovery starts the same previously blocked batch', () => {
  const blocked = decideSecurityRemediation({
    current: null, security: candidate,
    policy: { enabled: true, threshold: 1, authorizationEnabled: false },
    activeManualRuns: 0, merged: false, now: '2026-11-29T10:00:00.000Z'
  }).state;
  const recovered = decideSecurityRemediation({
    current: blocked, security: candidate,
    policy: { enabled: true, threshold: 1, authorizationEnabled: true },
    activeManualRuns: 0, merged: false, now: '2026-11-29T10:01:00.000Z'
  });
  assert.equal(recovered.action, 'start');
  assert.equal(recovered.state.status, 'running');
});

test('one eligible batch starts once and repeated refreshes attach to it', () => {
  const first = decideSecurityRemediation({
    current: null,
    security: candidate,
    policy: { enabled: true, threshold: 1, authorizationEnabled: true },
    activeManualRuns: 0,
    merged: false,
    now: '2026-11-29T10:00:01.000Z'
  });
  assert.equal(first.action, 'start');
  assert.equal(first.state.batchId, 'batch-7');
  const repeated = decideSecurityRemediation({
    current: { ...first.state, status: 'running', executionId: 'execution-7' },
    security: candidate,
    policy: { enabled: true, threshold: 1, authorizationEnabled: true },
    activeManualRuns: 0,
    merged: false,
    now: '2026-11-29T10:00:02.000Z'
  });
  assert.equal(repeated.action, 'wait');
  assert.equal(repeated.state.executionId, 'execution-7');
});

test('a completed batch stays closed while a crashed running batch is recoverable', () => {
  const completed = decideSecurityRemediation({
    current: {
      schemaVersion: 1, batchId: 'batch-7', fingerprint: 'fingerprint-7', status: 'completed',
      alertIds: ['owner/project/dependabot/7'], updatedAt: '2026-11-29T10:00:00.000Z'
    },
    security: candidate,
    policy: { enabled: true, threshold: 1, authorizationEnabled: true },
    activeManualRuns: 0,
    merged: true,
    now: '2026-11-29T10:01:00.000Z'
  });
  assert.equal(completed.action, 'wait');

  const recovered = decideSecurityRemediation({
    current: { ...completed.state, status: 'running' },
    security: candidate,
    policy: { enabled: true, threshold: 1, authorizationEnabled: true },
    activeManualRuns: 0,
    merged: false,
    runningExecutionActive: false,
    now: '2026-11-29T10:02:00.000Z'
  });
  assert.equal(recovered.action, 'start');
  assert.equal(recovered.state.waitingReason, 'recovering_interrupted_execution');
});

test('the same alert set recurring in a new observation episode creates a new batch', () => {
  const result = decideSecurityRemediation({
    current: { schemaVersion: 1, batchId: 'old-episode', fingerprint: 'fingerprint-7', status: 'completed',
      alertIds: ['owner/project/dependabot/7'], updatedAt: '2026-11-28T10:00:00.000Z' },
    security: { ...candidate, remediation: { ...candidate.remediation, batchId: 'new-episode' } },
    policy: { enabled: true, threshold: 1, authorizationEnabled: true }, activeManualRuns: 0, merged: false,
    now: '2026-11-30T10:00:00.000Z'
  });
  assert.equal(result.action, 'start');
  assert.equal(result.state.batchId, 'new-episode');
});

test('a merged local fix is rechecked and only complete coverage can close it', () => {
  const awaiting = {
    schemaVersion: 1,
    batchId: 'batch-7',
    fingerprint: 'fingerprint-7',
    status: 'awaiting_merge',
    alertIds: ['owner/project/dependabot/7'],
    repo: 'owner/project',
    baseRevision: 'base',
    resultRevision: 'fix',
    updatedAt: '2026-11-29T10:10:00.000Z'
  };
  const request = decideSecurityRemediation({
    current: awaiting,
    security: candidate,
    policy: { enabled: true, threshold: 1, authorizationEnabled: true },
    activeManualRuns: 0,
    merged: true,
    now: '2026-11-29T10:11:00.000Z'
  });
  assert.equal(request.action, 'recheck');
  const completed = decideSecurityRemediation({
    current: { ...awaiting, status: 'rechecking' },
    security: { ...candidate, complete: true, alerts: [], remediation: undefined },
    policy: { enabled: true, threshold: 1, authorizationEnabled: true },
    activeManualRuns: 0,
    merged: true,
    now: '2026-11-29T10:12:00.000Z'
  });
  assert.equal(completed.action, 'complete');
  assert.equal(completed.state.status, 'completed');
});

test('automatic remediation has a one-day per-project start budget while manual takeover remains available', () => {
  const current = {
    schemaVersion: 1,
    batchId: 'older-batch',
    fingerprint: 'older-fingerprint',
    status: 'completed',
    alertIds: ['older-alert'],
    lastAutomaticStartedAt: '2026-11-29T11:00:00.000Z',
    updatedAt: '2026-11-29T11:30:00.000Z'
  };
  const result = decideSecurityRemediation({
    current,
    security: candidate,
    policy: { enabled: true, threshold: 1, authorizationEnabled: true },
    activeManualRuns: 0,
    merged: false,
    now: '2026-11-30T10:00:00.000Z'
  });
  assert.equal(result.action, 'wait');
  assert.equal(result.state.status, 'pending');
  assert.equal(result.state.waitingReason, 'automatic_budget_cooldown');
  assert.equal(result.state.nextEligibleAt, '2026-11-30T11:00:00.000Z');
  const repeated = decideSecurityRemediation({
    current: result.state,
    security: candidate,
    policy: { enabled: true, threshold: 1, authorizationEnabled: true },
    activeManualRuns: 0,
    merged: false,
    now: '2026-11-30T10:30:00.000Z'
  });
  assert.equal(repeated.action, 'wait');
  assert.equal(repeated.state.waitingReason, 'automatic_budget_cooldown');
});

test('the automatic start budget survives blocked candidate replacement', () => {
  const blocked = decideSecurityRemediation({
    current: {
      schemaVersion: 1, batchId: 'old', fingerprint: 'old', status: 'completed', alertIds: [],
      lastAutomaticStartedAt: '2026-11-30T09:00:00.000Z', updatedAt: '2026-11-30T09:10:00.000Z'
    },
    security: candidate,
    policy: { enabled: true, threshold: 1, authorizationEnabled: false },
    activeManualRuns: 0, merged: false, now: '2026-11-30T10:00:00.000Z'
  }).state;
  const nextCandidate = { ...candidate, remediation: { threshold: 1, batchId: 'batch-8', fingerprint: 'fingerprint-8' } };
  const result = decideSecurityRemediation({
    current: blocked, security: nextCandidate,
    policy: { enabled: true, threshold: 1, authorizationEnabled: true },
    activeManualRuns: 0, merged: false, now: '2026-11-30T10:30:00.000Z'
  });
  assert.equal(result.state.waitingReason, 'automatic_budget_cooldown');
  assert.equal(result.state.lastAutomaticStartedAt, '2026-11-30T09:00:00.000Z');
});

test('rechecks use bounded exponential backoff and eventually require manual review', () => {
  let current = {
    schemaVersion: 1, batchId: 'batch-7', fingerprint: 'fingerprint-7', repo: 'owner/project',
    status: 'rechecking', alertIds: ['owner/project/dependabot/7'], updatedAt: '2026-11-29T10:00:00.000Z'
  };
  for (let attempt = 1; attempt <= 8; attempt++) {
    const result = decideSecurityRemediation({ current, security: candidate,
      policy: { enabled: true, threshold: 1, authorizationEnabled: true }, activeManualRuns: 0,
      merged: true, now: `2026-11-29T${String(10 + attempt).padStart(2, '0')}:00:00.000Z` });
    current = result.state.status === 'awaiting_merge' ? { ...result.state, status: 'rechecking' } : result.state;
  }
  assert.equal(current.status, 'blocked');
  assert.equal(current.waitingReason, 'recheck_limit_reached');
  assert.equal(current.recheckAttempts, 8);
});

test('an eligible batch blocked by project authorization is persisted in the management ledger', async () => {
  let ledger = null;
  let revision = 0;
  await runSecurityRemediationCycle({
    projects: [{ path: '/project', securityRemediationEnabled: true, securityRemediationThreshold: 1 }],
    readSecurity: async () => candidate,
    readLedger: async () => ({ revision, value: ledger }),
    writeLedger: async (_project, expectedRevision, value) => {
      assert.equal(expectedRevision, revision);
      ledger = value;
      revision++;
      return { revision, value };
    },
    readAuthorization: async () => ({ enabled: false, epoch: 4 }),
    countActiveManualRuns: async () => 0,
    isMerged: async () => false,
    execute: async () => assert.fail('authorization-blocked batches must not execute'),
    refreshSecurity: async () => candidate,
    now: () => '2026-11-29T10:00:01.000Z'
  });
  assert.equal(ledger.status, 'blocked');
  assert.equal(ledger.waitingReason, 'project_authorization_disabled');
});

test('runtime cycle persists one execution, yields to manual work, and records the local commit', async () => {
  let ledger = null;
  const writes = [];
  let executions = 0;
  const result = await runSecurityRemediationCycle({
    projects: [{ path: '/project', securityRemediationEnabled: true, securityRemediationThreshold: 1 }],
    readSecurity: async () => candidate,
    readLedger: async () => ({ revision: writes.length, value: ledger }),
    writeLedger: async (_project, expectedRevision, value) => {
      assert.equal(expectedRevision, writes.length);
      ledger = value;
      writes.push(structuredClone(value));
      return { revision: writes.length, value };
    },
    readAuthorization: async () => ({ enabled: true, epoch: 3 }),
    countActiveManualRuns: async () => 0,
    isMerged: async () => false,
    execute: async input => {
      executions++;
      assert.equal(input.authorizationEpoch, 3);
      assert.deepEqual(input.alertIds, ['owner/project/dependabot/7']);
      assert.equal(input.alertContexts[0].title, 'unsafe dependency');
      await input.onManualActivity(true);
      await input.onManualActivity(false);
      return { executionId: 'execution-7', baseRevision: 'base', resultRevision: 'fix', workspacePath: '/isolated/fix' };
    },
    refreshSecurity: async () => candidate,
    now: () => '2026-11-29T10:00:01.000Z'
  });
  assert.equal(result.started, 1);
  assert.equal(executions, 1);
  assert.equal(ledger.status, 'awaiting_merge');
  assert.equal(ledger.resultRevision, 'fix');
  assert.equal(writes.filter(value => value.status === 'running').length, 1);
});

test('a committed manual takeover waits for remote-default merge before rechecking', async () => {
  let ledger = {
    schemaVersion: 1,
    batchId: 'batch-7',
    fingerprint: 'fingerprint-7',
    status: 'manual_running',
    alertIds: ['owner/project/dependabot/7'],
    repo: 'owner/project',
    baseRevision: 'base',
    manualClaimId: 'claim-manual',
    manualRunIntentId: 'intent-manual',
    updatedAt: '2026-11-29T10:00:00.000Z'
  };
  let revision = 1;
  let executions = 0;
  const result = await runSecurityRemediationCycle({
    projects: [{ name: 'Project', path: '/project', securityRemediationEnabled: true, securityRemediationThreshold: 1 }],
    readSecurity: async () => candidate,
    readLedger: async () => ({ revision, value: ledger }),
    writeLedger: async (_project, expectedRevision, value) => {
      assert.equal(expectedRevision, revision);
      ledger = value;
      revision++;
      return { revision, value };
    },
    readAuthorization: async () => ({ enabled: true, epoch: 3 }),
    countActiveManualRuns: async () => 0,
    readManualRun: async (_project, state) => {
      assert.equal(state.manualRunIntentId, 'intent-manual');
      return { finished: true, succeeded: true, resultRevision: 'manual-fix' };
    },
    isMerged: async () => assert.fail('manual completion first records its result before merge detection'),
    execute: async () => { executions++; throw new Error('should_not_execute'); },
    refreshSecurity: async () => assert.fail('an unconfirmed local manual commit must not refresh GitHub'),
    now: () => '2026-11-29T10:05:00.000Z'
  });
  assert.equal(executions, 0);
  assert.equal(result.rechecked, 0);
  assert.equal(ledger.status, 'awaiting_merge');
  assert.equal(ledger.resultRevision, 'manual-fix');
});

test('execution sandbox preflight blocks before claiming or consuming the daily automatic budget', async () => {
  let ledger = null;
  let revision = 0;
  let executions = 0;
  await runSecurityRemediationCycle({
    projects: [{ path: '/project', securityRemediationEnabled: true, securityRemediationThreshold: 1 }],
    readSecurity: async () => candidate,
    readLedger: async () => ({ revision, value: ledger }),
    writeLedger: async (_project, expectedRevision, value) => {
      assert.equal(expectedRevision, revision);
      ledger = value; revision++; return { revision, value };
    },
    readAuthorization: async () => ({ enabled: true, epoch: 1 }),
    countActiveManualRuns: async () => 0,
    isMerged: async () => false,
    preflightExecution: async () => { throw new Error('sandbox unavailable'); },
    execute: async () => { executions++; throw new Error('must_not_run'); },
    refreshSecurity: async () => candidate,
    now: () => '2026-11-29T10:00:01.000Z'
  });
  assert.equal(executions, 0);
  assert.equal(ledger.status, 'blocked');
  assert.equal(ledger.waitingReason, 'execution_sandbox_unavailable');
  assert.equal(ledger.lastAutomaticStartedAt, undefined);
});
