const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const runtime = require('../out/autonomousRuntime.js');
const runtimeHost = require('../out/autonomousRuntimeHost.js');
const cognitiveEngine = require('../out/copilotShadowEngine.js');
const cognitiveConfig = require('../out/cognitiveRuntimeConfig.js');
const { UnifiedDataStore } = require('../out/db/unifiedDataStore.js');
const { createRuntimeDataOperations } = require('./runtime-data-fixture.cjs');
const { refreshProjectRegistry } = require('../out/projectRegistry.js');
const { startRuntimeControlServer } = require('../out/autonomousRuntimeControl.js');

function createProject(root, name, rows) {
  const projectPath = path.join(root, name);
  const dataPath = path.join(projectPath, '.solopreneur');
  fs.mkdirSync(dataPath, { recursive: true });
  fs.writeFileSync(
    path.join(dataPath, 'roadmap.csv'),
    ['id,title,description,stage,dependencies,agentCli,agentPrompt,status,createdAt,completedAt', ...rows.map(row => {
      const [id, title, stage, status, dependencies] = row.split(',');
      return [id, title, '', stage, dependencies, '', '', status, '', ''].join(',');
    })].join('\n') + '\n',
    'utf8'
  );
  return projectPath;
}

async function createFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-autonomous-runtime-'));
  const globalRoot = path.join(root, '.solomap-global');
  fs.mkdirSync(globalRoot);
  const alpha = createProject(root, 'alpha', ['a1,Ship Alpha,Build,Pending,']);
  const beta = createProject(root, 'beta', ['b1,Recover Beta,Build,Failed,']);
  const hidden = createProject(root, 'hidden', ['h1,Hidden task,Build,Failed,']);
  const store = new UnifiedDataStore(globalRoot); const operations = createRuntimeDataOperations(store);
  const call = (operation, input) => operations({ operation, input });
  await refreshProjectRegistry(globalRoot, () => ({ legacyProjects: [
    { name: 'Alpha', path: alpha, priority: 'P1' },
    { name: 'Beta', path: beta, priority: 'P2' },
    { name: 'Hidden', path: hidden, priority: 'P0' }
  ], legacyHiddenProjects: [hidden] }), call);
  await call('accept_roadmap_csv', { root: alpha });
  await call('accept_roadmap_csv', { root: beta });
  return { root, globalRoot, alpha, beta, hidden, store, operations, call };
}

async function removeFixture(fixture) {
  await fixture.operations.close(); fixture.store.close();
  const runtimeRoot = path.join(fixture.globalRoot, 'runtime');
  const eventsPath = path.join(runtimeRoot, 'events.jsonl');
  const feedbackPath = path.join(runtimeRoot, 'shadow-feedback.jsonl');
  const evaluationPath = path.join(runtimeRoot, 'shadow-evaluation.json');
  const snapshotPath = path.join(runtimeRoot, 'today-shadow.json');
  const statePath = path.join(runtimeRoot, 'control.json');
  const executionRuntimePath = path.join(runtimeRoot, 'execution-runtime.json');
  const claimPath = path.join(runtimeRoot, 'control.claim');
  for (const filePath of [eventsPath, feedbackPath, evaluationPath, snapshotPath, statePath, executionRuntimePath, claimPath]) {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }
  for (const directoryPath of [path.join(runtimeRoot, 'autonomous-executions'), path.join(runtimeRoot, 'isolated-workspaces')]) {
    if (fs.existsSync(directoryPath)) fs.rmdirSync(directoryPath);
  }
  if (fs.existsSync(runtimeRoot)) fs.rmdirSync(runtimeRoot);
  for (const filePath of [path.join(fixture.globalRoot, 'solomap.db-wal'), path.join(fixture.globalRoot, 'solomap.db-shm'), path.join(fixture.globalRoot, 'solomap.db')]) {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }
  fs.rmdirSync(fixture.globalRoot);
  for (const projectPath of [fixture.alpha, fixture.beta, fixture.hidden]) {
    fs.unlinkSync(path.join(projectPath, '.solopreneur', 'roadmap.csv'));
    if (fs.existsSync(path.join(projectPath, '.solopreneur', 'project.json'))) fs.unlinkSync(path.join(projectPath, '.solopreneur', 'project.json'));
    fs.rmdirSync(path.join(projectPath, '.solopreneur'));
    fs.rmdirSync(projectPath);
  }
  fs.rmdirSync(fixture.root);
}

test('shadow cycle observes only registered visible projects and recommends the failed project', async () => {
  const fixture = await createFixture();
  try {
    const decision = runtime.runShadowDecisionCycle({
      globalDataPath: fixture.globalRoot,
      projectRegistryFileName: 'projects.json',
      now: new Date('2026-09-22T08:00:00.000Z')
    });

    assert.equal(decision.status, 'completed');
    assert.equal(decision.projectCount, 2);
    assert.equal(decision.recommendations[0].projectPath, fixture.beta);
    assert.equal(decision.recommendations.some(item => item.projectPath === fixture.hidden), false);
    assert.equal(decision.readOnly, true);
    assert.equal(fs.readFileSync(path.join(fixture.beta, '.solopreneur', 'roadmap.csv'), 'utf8').includes('Failed'), true);
  } finally {
    await removeFixture(fixture);
  }
});

test('database shadow cycle keeps authoritative roadmap candidates after legacy source isolation', async () => {
  const fixture = await createFixture();
  const retained = [fixture.alpha, fixture.beta].map(projectPath => ({
    source: path.join(projectPath, '.solopreneur', 'roadmap.csv'),
    destination: path.join(projectPath, '.solopreneur', 'roadmap.retained.csv')
  }));
  try {
    const first = await runtime.runShadowDecisionCycleFromDatabase({
      globalDataPath: fixture.globalRoot,
      projectRegistryFileName: 'projects.json',
      now: new Date('2026-09-22T08:00:00.000Z'),
      operation: fixture.operations
    });
    assert.equal(first.recommendations[0].projectPath, fixture.beta);
    retained.forEach(file => fs.renameSync(file.source, file.destination));

    const afterIsolation = await runtime.runShadowDecisionCycleFromDatabase({
      globalDataPath: fixture.globalRoot,
      projectRegistryFileName: 'projects.json',
      now: new Date('2026-09-22T08:05:00.000Z'),
      operation: fixture.operations
    });
    assert.equal(afterIsolation.recommendations[0].projectPath, fixture.beta);
    assert.equal(afterIsolation.recommendations[0].title, 'Recover Beta');
    assert.equal(afterIsolation.sourceAuthority, 'database');
  } finally {
    retained.forEach(file => { if (fs.existsSync(file.destination)) fs.renameSync(file.destination, file.source); });
    await removeFixture(fixture);
  }
});

test('database Today planning prioritizes persisted high-risk security signals', async () => {
  const fixture = await createFixture();
  try {
    const project = await fixture.store.registerProject({ root: fixture.alpha });
    const token = await fixture.store.reserveExternalRefresh(project.projectId, 'security', 'today-security');
    await fixture.store.commitExternalRefresh(project.projectId, {
      key: 'security', ...token, requestedAt: Date.now(),
      cache: {
        schemaVersion: 2, repo: 'owner/alpha', syncedAt: '2026-11-30T00:00:00.000Z', complete: true,
        alerts: [{ alertId: 'owner/alpha/dependabot/7', source: 'Dependabot', title: 'unsafe dependency', severity: 'high', state: 'open', url: '' }]
      }
    });
    const decision = await runtime.runShadowDecisionCycleFromDatabase({
      globalDataPath: fixture.globalRoot,
      now: new Date('2026-11-30T08:00:00.000Z'),
      operation: fixture.operations
    });
    assert.equal(decision.recommendations[0].projectPath, fixture.alpha);
    assert.equal(decision.recommendations[0].title, '修复安全风险');
    assert.deepEqual(decision.recommendations[0].evidence, ['高危安全告警 1 个']);
  } finally {
    await removeFixture(fixture);
  }
});

test('database Today planning isolates one project with an invalid roadmap', async () => {
  const fixture = await createFixture();
  try {
    const decision = await runtime.runShadowDecisionCycleFromDatabase({
      globalDataPath: fixture.globalRoot,
      projects: [
        { name: 'Alpha', path: fixture.alpha, priority: 'P1' },
        { name: 'Beta', path: fixture.beta, priority: 'P2' }
      ],
      now: new Date('2026-09-22T08:00:00.000Z'),
      operation: async request => {
        const result = await fixture.operations(request);
        if (request.operation === 'read_shadow_decision_inputs') {
          return {
            ...result,
            items: result.items.map(item => item.root === fixture.alpha
              ? { root: item.root, nodes: [], invalid: true }
              : item)
          };
        }
        return result;
      }
    });

    assert.equal(decision.status, 'completed');
    assert.equal(decision.projectCount, 2);
    assert.equal(decision.recommendations[0].projectPath, fixture.beta);
    assert.equal(decision.recommendations[0].title, 'Recover Beta');
  } finally {
    await removeFixture(fixture);
  }
});

test('database Today planning imports an unbound registered roadmap through the writer path', async () => {
  const fixture = await createFixture();
  await fixture.store.registerProject({ root: fixture.hidden });
  const readerStore = UnifiedDataStore.openReadOnly(fixture.globalRoot, fixture.store.databaseId);
  const readerOperations = createRuntimeDataOperations(readerStore);
  try {
    const decision = await runtime.runShadowDecisionCycleFromDatabase({
      globalDataPath: fixture.globalRoot,
      projects: [
        { name: 'Alpha', path: fixture.alpha, priority: 'P1' },
        { name: 'Hidden', path: fixture.hidden, priority: 'P0' }
      ],
      now: new Date('2026-09-22T08:00:00.000Z'),
      operation: request => request.operation === 'read_shadow_decision_inputs'
        ? readerOperations(request)
        : fixture.operations(request)
    });

    assert.equal(decision.status, 'completed');
    assert.equal(decision.projectCount, 2);
    assert.equal(decision.recommendations[0].projectPath, fixture.hidden);
    assert.equal((await fixture.call('read_roadmap', { root: fixture.hidden })).nodes[0].title, 'Hidden task');
  } finally {
    await readerOperations.close();
    readerStore.close();
    await removeFixture(fixture);
  }
});

test('database Today planning pages one background read model instead of flooding interactive roadmap reads', async () => {
  const projects = Array.from({ length: 57 }, (_, index) => ({
    name: `Project ${index + 1}`,
    path: path.join(os.tmpdir(), `solomap-shadow-project-${index + 1}`),
    priority: index === 0 ? 'P0' : 'P2'
  }));
  const calls = [];
  let active = 0;
  let maximumActive = 0;
  const decision = await runtime.runShadowDecisionCycleFromDatabase({
    globalDataPath: path.join(os.tmpdir(), 'solomap-shadow-background-root'),
    projects,
    now: new Date('2026-09-22T08:00:00.000Z'),
    operation: async request => {
      calls.push(request.operation);
      if (request.operation === 'read_project_registry') return { objectId: 'registry-background', revision: 1, legacyContextImported: true, registry: { schemaVersion: 1, projects, hiddenProjects: [] } };
      assert.equal(request.operation, 'read_shadow_decision_inputs');
      active += 1;
      maximumActive = Math.max(maximumActive, active);
      await new Promise(resolve => setImmediate(resolve));
      active -= 1;
      const roots = request.input.roots.slice(request.input.offset, request.input.offset + request.input.limit);
      return {
        items: roots.map((root, index) => ({
          root,
          nodes: [{ id: `node-${request.input.offset + index}`, title: 'Continue', stage: 'Build', status: 'Pending' }]
        })),
        nextOffset: request.input.offset + roots.length < request.input.roots.length
          ? request.input.offset + roots.length
          : null
      };
    }
  });

  assert.equal(decision.projectCount, 57);
  assert.deepEqual(calls, ['read_project_registry', ...Array(3).fill('read_shadow_decision_inputs')]);
  assert.equal(maximumActive, 1);
});

test('cognitive Today arrangement reuses unchanged database facts and reruns Pi after a committed roadmap change', async () => {
  const fixture = await createFixture();
  try {
    let plans = 0;
    const engine = {
      id: 'pi-database-engine',
      async plan(input) {
        plans++;
        return { candidateId: input.candidates[0].id, reason: `数据库候选第 ${plans} 次判断。` };
      }
    };
    const first = await runtime.runCognitiveShadowDecisionCycle({
      globalDataPath: fixture.globalRoot,
      now: new Date('2026-09-22T08:00:00.000Z'),
      operation: fixture.operations,
      engine
    });
    const unchanged = await runtime.runCognitiveShadowDecisionCycle({
      globalDataPath: fixture.globalRoot,
      now: new Date('2026-09-22T08:05:00.000Z'),
      operation: fixture.operations,
      currentDecision: first,
      engine
    });
    assert.equal(plans, 1);
    assert.equal(unchanged.decisionId, first.decisionId);

    const alpha = await fixture.call('read_roadmap', { root: fixture.alpha });
    await fixture.call('update_roadmap', {
      root: fixture.alpha,
      expectedRevision: alpha.revision,
      nodes: alpha.nodes.map(node => ({ ...node, status: 'Failed' })),
      idempotencyKey: 'today-alpha-failed'
    });
    const changed = await runtime.runCognitiveShadowDecisionCycle({
      globalDataPath: fixture.globalRoot,
      now: new Date('2026-09-22T08:10:00.000Z'),
      operation: fixture.operations,
      currentDecision: unchanged,
      engine
    });
    assert.equal(plans, 2);
    assert.equal(changed.recommendations[0].projectPath, fixture.alpha);
    assert.equal(changed.recommendations[0].title, 'Ship Alpha');
  } finally {
    await removeFixture(fixture);
  }
});

test('cognitive Today arrangement discards a Pi proposal when database facts change during planning', async () => {
  const fixture = await createFixture();
  try {
    let plans = 0;
    const seenProjects = [];
    const engine = {
      id: 'pi-concurrent-database-engine',
      async plan(input) {
        plans++;
        seenProjects.push(input.candidates[0].name);
        if (plans === 1) {
          const alpha = await fixture.call('read_roadmap', { root: fixture.alpha });
          await fixture.call('update_roadmap', {
            root: fixture.alpha,
            expectedRevision: alpha.revision,
            nodes: alpha.nodes.map(node => ({ ...node, status: 'Failed' })),
            idempotencyKey: 'today-alpha-failed-during-plan'
          });
        }
        return { candidateId: input.candidates[0].id, reason: `数据库候选第 ${plans} 次判断。` };
      }
    };

    const decision = await runtime.runCognitiveShadowDecisionCycle({
      globalDataPath: fixture.globalRoot,
      now: new Date('2026-09-22T08:00:00.000Z'),
      operation: fixture.operations,
      engine
    });

    assert.equal(plans, 2);
    assert.deepEqual(seenProjects, ['Beta', 'Alpha']);
    assert.equal(decision.recommendations[0].projectPath, fixture.alpha);
    assert.equal(decision.recommendations[0].title, 'Ship Alpha');
  } finally {
    await removeFixture(fixture);
  }
});

test('cognitive Today arrangement refreshes project metadata changed in the database during planning', async () => {
  const fixture = await createFixture();
  try {
    let plans = 0;
    const seenProjects = [];
    const engine = {
      id: 'pi-concurrent-registry-engine',
      async plan(input) {
        plans++;
        seenProjects.push(input.candidates[0].name);
        if (plans === 1) {
          const registry = await fixture.call('read_project_registry', {});
          await fixture.call('patch_project_registry', {
            expectedRevision: registry.revision,
            projectPatches: [{ path: fixture.alpha, fields: { priority: 'P0' } }],
            idempotencyKey: 'today-alpha-priority-during-plan'
          });
        }
        return { candidateId: input.candidates[0].id, reason: `数据库项目第 ${plans} 次判断。` };
      }
    };

    const decision = await runtime.runCognitiveShadowDecisionCycle({
      globalDataPath: fixture.globalRoot,
      now: new Date('2026-09-22T08:00:00.000Z'),
      operation: fixture.operations,
      engine
    });

    assert.equal(plans, 2);
    assert.deepEqual(seenProjects, ['Beta', 'Alpha']);
    assert.equal(decision.recommendations[0].projectPath, fixture.alpha);
    assert.equal(decision.recommendations[0].title, 'Ship Alpha');
  } finally {
    await removeFixture(fixture);
  }
});

test('repeating a shadow cycle for the same facts does not append another decision event', async () => {
  const fixture = await createFixture();
  try {
    const options = {
      globalDataPath: fixture.globalRoot,
      projectRegistryFileName: 'projects.json',
      now: new Date('2026-09-22T08:00:00.000Z')
    };
    const first = runtime.runShadowDecisionCycle(options);
    const second = runtime.runShadowDecisionCycle({ ...options, now: new Date('2026-09-22T08:05:00.000Z') });
    assert.equal(second.decisionId, first.decisionId);
    assert.equal(fs.existsSync(path.join(fixture.globalRoot, 'runtime', 'events.jsonl')), false);
  } finally {
    await removeFixture(fixture);
  }
});

test('persisting authoritative Today reads the source guard in preparation instead of decoding the registry in Native', async () => {
  const fixture = await createFixture();
  try {
    const expected = await runtime.runShadowDecisionCycleFromDatabase({ globalDataPath: fixture.globalRoot,
      operation: fixture.operations, now: new Date('2026-09-22T08:00:00.000Z') });
    const readRegistry = fixture.store.readProjectRegistry.bind(fixture.store);
    fixture.store.readProjectRegistry = (...args) => {
      if (fixture.store.transactionDepth) throw new Error('today_guard_decoded_registry_in_writer');
      return readRegistry(...args);
    };
    await runtime.persistShadowRuntimeState(fixture.globalRoot, fixture.operations);
    const saved = await fixture.call('read_host_settings', { namespace: 'runtime_shadow', ownerScope: 'global', keys: ['decision'] });
    assert.equal(saved.items[0].value.decisionId, expected.decisionId);
    assert.equal(saved.items[0].value.recommendedProjectPath, fixture.beta);
  } finally { await removeFixture(fixture); }
});

test('Today persistence rejects changed roadmap facts after preparation and preserves an already accepted replay', async () => {
  const fixture = await createFixture();
  try {
    const build = () => runtime.runShadowDecisionCycleFromDatabase({ globalDataPath: fixture.globalRoot,
      operation: fixture.operations, now: new Date('2026-09-22T08:00:00.000Z') });
    const changeRoadmap = async (from, to) => {
      const file = path.join(fixture.beta, '.solopreneur', 'roadmap.csv');
      fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(from, to));
      await fixture.call('accept_roadmap_csv', { root: fixture.beta });
    };
    await build();
    const compute = fixture.store.hostSettingsCompute;
    let changed = false, replayedWithoutSourceCheck = false, acceptedInput;
    fixture.store.setHostSettingsCompute({ ...compute, prepare: async request => {
      const plan = await compute.prepare(request);
      if (!changed && plan.todayGuard && !plan.todayGuard.failure) {
        changed = true;
        await changeRoadmap('Recover Beta', 'Review Beta');
      }
      if (acceptedInput && request.input.idempotencyKey === acceptedInput.idempotencyKey && plan.replay && !plan.todayGuard) {
        replayedWithoutSourceCheck = true;
      }
      return plan;
    } });
    await assert.rejects(runtime.persistShadowRuntimeState(fixture.globalRoot, fixture.operations), /today_source_conflict/);
    assert.equal(changed, true);
    const query = { namespace: 'runtime_shadow', ownerScope: 'global', keys: ['decision'] };
    assert.deepEqual((await fixture.call('read_host_settings', query)).items, []);
    const accepted = await build();
    await runtime.persistShadowRuntimeState(fixture.globalRoot, request => {
      if (request.operation === 'patch_host_settings' && request.input.todaySourceGuard) acceptedInput = request.input;
      return fixture.operations(request);
    });
    assert.ok(acceptedInput);
    await changeRoadmap('Review Beta', 'Launch Beta');
    const replay = await fixture.call('patch_host_settings', acceptedInput);
    assert.equal(replay.items.find(item => item.key === 'decision').value.decisionId, accepted.decisionId);
    assert.equal(replayedWithoutSourceCheck, true);
  } finally { await removeFixture(fixture); }
});

test('same-day Runtime persistence uses a new request identity when learning counts change', async () => {
  const fixture = await createFixture();
  try {
    const now = new Date();
    runtime.runShadowDecisionCycle({ globalDataPath: fixture.globalRoot, now });
    await runtime.persistShadowRuntimeState(fixture.globalRoot, fixture.operations);
    const projectId = (await fixture.store.registerProject({ root: fixture.alpha })).projectId;
    const evidence = fixture.store.write({ kind: 'evidence', action: 'create', scope: projectId, idempotencyKey: 'same-day-evidence', data: { type: 'host_observation', source_actor_id: 'local-runtime', content: 'new evidence', observed_at: Date.now() } });
    fixture.store.write({ kind: 'learning_event', action: 'create', scope: projectId, idempotencyKey: 'same-day-event', data: { source_object_id: evidence.objectId, source_revision: 1, event_type: 'completed', source_type: 'solo', summary: 'new learning', occurred_at: Date.now() } });
    runtime.runShadowDecisionCycle({ globalDataPath: fixture.globalRoot, now });
    await runtime.persistShadowRuntimeState(fixture.globalRoot, fixture.operations);
    await runtime.refreshShadowRuntimeState(fixture.globalRoot, fixture.operations);
    assert.equal(runtime.readCurrentRegisteredShadowDecision(fixture.globalRoot).ledgerEventCount, 1);
  } finally { await removeFixture(fixture); }
});

test('a non-owner once process requests the live owner cycle without writing the database', async () => {
  const fixture = await createFixture();
  let refreshes = 0;
  let server;
  try {
    runtime.claimRuntimeLease(fixture.globalRoot, { runtimeId: 'live-owner', pid: process.pid });
    server = await startRuntimeControlServer({ globalDataPath: fixture.globalRoot, runtimeId: 'live-owner', onCommand: command => {
      if (command === 'refresh') refreshes++;
      return { status: 'running' };
    }});
    const child = childProcess.spawn(process.execPath, [path.resolve(__dirname, '../out/autonomousRuntimeProcess.js'), '--once', '--global-data-path', fixture.globalRoot], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = ''; child.stderr.on('data', chunk => { stderr += chunk; });
    const code = await new Promise(resolve => child.once('exit', resolve));
    assert.equal(code, 0, stderr);
    assert.equal(refreshes, 1);
    assert.equal((await fixture.call('read_host_settings', { namespace: 'runtime_shadow', ownerScope: 'global' })).items.length, 0);
  } finally {
    await server?.close();
    await removeFixture(fixture);
  }
});

test('a shadow decision loses display authority when roadmap facts change', async () => {
  const fixture = await createFixture();
  try {
    runtime.runShadowDecisionCycle({
      globalDataPath: fixture.globalRoot,
      projectRegistryFileName: 'projects.json',
      now: new Date()
    });
    const projects = [
      { name: 'Alpha', path: fixture.alpha, priority: 'P1' },
      { name: 'Beta', path: fixture.beta, priority: 'P2' }
    ];
    assert.ok(runtime.readCurrentShadowDecision(fixture.globalRoot, projects));

    fs.appendFileSync(path.join(fixture.alpha, '.solopreneur', 'roadmap.csv'), 'a2,Verify Alpha,Build,Pending,\n');
    assert.equal(runtime.readCurrentShadowDecision(fixture.globalRoot, projects), null);
  } finally {
    await removeFixture(fixture);
  }
});

test('shadow feedback records one accepted or overridden outcome per operation', async () => {
  const fixture = await createFixture();
  try {
    const decision = runtime.runShadowDecisionCycle({
      globalDataPath: fixture.globalRoot,
      projectRegistryFileName: 'projects.json',
      now: new Date('2026-09-22T08:00:00.000Z')
    });
    await runtime.persistShadowRuntimeState(fixture.globalRoot, fixture.operations);
    const readSettings = fixture.store.readHostSettings.bind(fixture.store);
    fixture.store.readHostSettings = query => {
      if (fixture.store.transactionDepth && ['runtime_shadow', 'runtime_shadow_history'].includes(query.namespace)) {
        throw new Error('today_feedback_decoded_decision_in_writer');
      }
      return readSettings(query);
    };
    const input = {
      operationId: 'feedback-1',
      decisionId: decision.decisionId,
      recommendedProjectPath: fixture.beta,
      selectedProjectPath: fixture.alpha,
      outcome: 'overridden',
      recordedAt: '2026-09-22T08:10:00.000Z'
    };
    await runtime.recordShadowDecisionFeedback(fixture.globalRoot, input, fixture.operations);
    await runtime.recordShadowDecisionFeedback(fixture.globalRoot, input, fixture.operations);
    const stored = await fixture.call('read_host_settings', { namespace: 'runtime_shadow', ownerScope: 'global' });
    const rows = stored.items.find(item => item.key === 'feedback').value;
    assert.equal(rows.length, 1); assert.equal(rows[0].outcome, 'overridden'); assert.equal(rows[0].selectedProjectPath, fixture.alpha);
    assert.equal(fixture.store.rows("SELECT COUNT(*) AS count FROM learning_events WHERE source_type='today_feedback'")[0].count, 1);
    assert.equal(runtime.readShadowDecisionEvaluation(fixture.globalRoot).result, 'insufficient_evidence');
  } finally {
    await removeFixture(fixture);
  }
});

test('Today feedback pins the preceding decision revision and rolls back settings on a late event failure', async () => {
  const f = await createFixture();
  try {
    const decision = await runtime.runShadowDecisionCycleFromDatabase({ globalDataPath: f.globalRoot, operation: f.operations });
    await runtime.persistShadowRuntimeState(f.globalRoot, f.operations);
    const scope = { namespace: 'runtime_shadow', ownerScope: 'global' };
    const prior = await f.call('read_host_settings', scope);
    const source = prior.items.find(item => item.key === 'decision');
    const previousFeedback = prior.items.find(item => item.key === 'feedback');
    const feedback = { operationId: 'same-settings-feedback', decisionId: decision.decisionId, outcome: 'accepted', selectedProjectPath: decision.recommendedProjectPath };
    const input = { ...scope, idempotencyKey: 'changed-decision-and-feedback', todayFeedback: feedback, patches: [
      { key: 'decision', expectedRevision: source.revision, value: { ...source.value, feedbackSaved: true } },
      { key: 'feedback', expectedRevision: previousFeedback.revision, value: [feedback] }
    ] };
    f.store.db.run("CREATE TEMP TRIGGER reject_today_feedback_event BEFORE INSERT ON learning_events WHEN NEW.source_type='today_feedback' BEGIN SELECT RAISE(ABORT,'original_today_feedback_write'); END");
    await assert.rejects(f.call('patch_host_settings', input), /original_today_feedback_write/);
    assert.deepEqual(await f.call('read_host_settings', scope), prior);
    f.store.db.run('DROP TRIGGER temp.reject_today_feedback_event');
    const applied = await f.call('patch_host_settings', input);
    assert.equal(applied.items.find(item => item.key === 'decision').revision, source.revision + 1);
    assert.deepEqual(await f.call('patch_host_settings', input), applied);
    const events = f.store.rows("SELECT source_object_id,source_revision FROM learning_events WHERE source_type='today_feedback'");
    assert.deepEqual(events.map(event => [event.source_object_id, event.source_revision]), [[source.objectId, source.revision]]);
  } finally { await removeFixture(f); }
});

test('shadow evaluation quantifies whether cognitive choices beat the deterministic baseline', async () => {
  const fixture = await createFixture();
  try {
    const decision = await runtime.runCognitiveShadowDecisionCycle({
      globalDataPath: fixture.globalRoot,
      projectRegistryFileName: 'projects.json',
      now: new Date('2026-09-22T08:00:00.000Z'),
      engine: {
        id: 'pi-test-engine',
        async plan(input) {
          return {
            candidateId: input.candidates.find(candidate => candidate.name === 'Alpha').id,
            reason: 'Alpha 能在今天形成更完整的交付闭环。'
          };
        }
      }
    });

    await runtime.persistShadowRuntimeState(fixture.globalRoot, fixture.operations);
    await runtime.recordShadowDecisionFeedback(fixture.globalRoot, {
      operationId: 'evaluation-1',
      decisionId: decision.decisionId,
      selectedProjectPath: fixture.alpha,
      recordedAt: '2026-09-22T08:10:00.000Z'
    }, fixture.operations);
    const evaluation = runtime.readShadowDecisionEvaluation(fixture.globalRoot);

    assert.equal(evaluation.feedbackCount, 1);
    assert.equal(evaluation.cognitiveWins, 1);
    assert.equal(evaluation.baselineWins, 0);
    assert.equal(evaluation.ties, 0);
    assert.equal(evaluation.result, 'gain');
    assert.equal(evaluation.netGain, 1);
    const stored = await fixture.call('read_host_settings', { namespace: 'runtime_shadow', ownerScope: 'global' });
    assert.equal(stored.items.find(item => item.key === 'feedback').value[0].cognitive, true);
  } finally {
    await removeFixture(fixture);
  }
});

test('ignoring a shadow decision is counted without pretending a project was selected', async () => {
  const fixture = await createFixture();
  try {
    const decision = runtime.runShadowDecisionCycle({
      globalDataPath: fixture.globalRoot,
      projectRegistryFileName: 'projects.json',
      now: new Date('2026-09-22T08:00:00.000Z')
    });
    await runtime.persistShadowRuntimeState(fixture.globalRoot, fixture.operations);
    await runtime.recordShadowDecisionFeedback(fixture.globalRoot, {
      operationId: 'ignored-1',
      decisionId: decision.decisionId,
      selectedProjectPath: '',
      outcome: 'ignored',
      recordedAt: '2026-09-22T08:15:00.000Z'
    }, fixture.operations);
    await runtime.recordShadowDecisionFeedback(fixture.globalRoot, {
      operationId: 'accepted-after-ignore',
      decisionId: decision.decisionId,
      selectedProjectPath: decision.recommendedProjectPath,
      outcome: 'accepted',
      recordedAt: '2026-09-22T08:16:00.000Z'
    }, fixture.operations);

    const evaluation = runtime.readShadowDecisionEvaluation(fixture.globalRoot);
    const stored = await fixture.call('read_host_settings', { namespace: 'runtime_shadow', ownerScope: 'global' });
    const feedbackRows = stored.items.find(item => item.key === 'feedback').value;
    const row = feedbackRows[0];
    assert.equal(feedbackRows.length, 1);
    assert.equal(row.outcome, 'ignored');
    assert.equal(row.selectedProjectPath, '');
    assert.equal(evaluation.ignoredCount, 1);
    assert.equal(evaluation.cognitiveWins, 0);
    assert.equal(evaluation.result, 'insufficient_evidence');
    assert.equal(runtime.readShadowDecisionFeedbackOutcome(fixture.globalRoot, decision.decisionId), 'ignored');
    assert.equal(runtime.projectShadowDecisionForToday(decision, 'ignored').feedbackOutcome, 'ignored');
  } finally {
    await removeFixture(fixture);
  }
});

test('runtime lease allows one live owner and reclaims a stopped owner', async () => {
  const fixture = await createFixture();
  try {
    const first = runtime.claimRuntimeLease(fixture.globalRoot, {
      runtimeId: 'runtime-a',
      pid: process.pid,
      now: new Date('2026-09-22T08:00:00.000Z'),
      isProcessAlive: pid => pid === process.pid
    });
    const competing = runtime.claimRuntimeLease(fixture.globalRoot, {
      runtimeId: 'runtime-b',
      pid: 424242,
      now: new Date('2026-09-22T08:00:10.000Z'),
      isProcessAlive: pid => pid === process.pid
    });
    const reclaimed = runtime.claimRuntimeLease(fixture.globalRoot, {
      runtimeId: 'runtime-c',
      pid: 434343,
      now: new Date('2026-09-22T08:02:00.000Z'),
      isProcessAlive: () => false
    });

    assert.equal(first.acquired, true);
    assert.equal(competing.acquired, false);
    assert.equal(competing.owner.runtimeId, 'runtime-a');
    assert.equal(reclaimed.acquired, true);
    assert.equal(reclaimed.owner.runtimeId, 'runtime-c');
  } finally {
    await removeFixture(fixture);
  }
});

test('runtime lease reclaims a dead claim file, preserves a live claim and fences reused pids by process birth', async () => {
  const fixture = await createFixture();
  const runtimeRoot = path.join(fixture.globalRoot, 'runtime'); const claimPath = path.join(runtimeRoot, 'control.claim');
  try {
    fs.mkdirSync(runtimeRoot, { recursive: true });
    fs.writeFileSync(claimPath, JSON.stringify({ schemaVersion: 1, runtimeId: 'crashed-claim', pid: 999991, processBirth: 'proc:dead', token: 'dead', createdAt: Date.now() - 1000 }));
    const recovered = runtime.claimRuntimeLease(fixture.globalRoot, { runtimeId: 'recovered', pid: 42, processBirth: 'proc:new', isProcessOwnerAlive: (pid, birth) => pid === 42 && birth === 'proc:new' });
    assert.equal(recovered.acquired, true);
    assert.equal(fs.existsSync(claimPath), false, 'a verified dead claim must be reclaimed and the new claim released');

    fs.writeFileSync(claimPath, JSON.stringify({ schemaVersion: 1, runtimeId: 'live-claim', pid: 43, processBirth: 'proc:live', token: 'live', createdAt: Date.now() }));
    assert.throws(() => runtime.claimRuntimeLease(fixture.globalRoot, { runtimeId: 'blocked', pid: 44, processBirth: 'proc:other', isProcessOwnerAlive: (pid, birth) => pid === 43 && birth === 'proc:live' }), /lease claim is busy/);
    assert.equal(JSON.parse(fs.readFileSync(claimPath, 'utf8')).token, 'live');
    fs.unlinkSync(claimPath);

    const reused = runtime.claimRuntimeLease(fixture.globalRoot, { runtimeId: 'after-pid-reuse', pid: 42, processBirth: 'proc:replacement', isProcessOwnerAlive: (_pid, birth) => birth === 'proc:replacement' });
    assert.equal(reused.acquired, true);
    assert.equal(reused.owner.processBirth, 'proc:replacement');
    const live = runtime.claimRuntimeLease(fixture.globalRoot, { runtimeId: 'competitor', pid: 45, processBirth: 'proc:competitor', isProcessOwnerAlive: (_pid, birth) => birth === 'proc:replacement' });
    assert.equal(live.acquired, false);
    assert.equal(live.owner.runtimeId, 'after-pid-reuse');
  } finally { await removeFixture(fixture); }
});

test('runtime lease treats the parent and child publication of one process identity as the same claim', async () => {
  const fixture = await createFixture();
  const claimPath = path.join(fixture.globalRoot, 'runtime', 'control.claim');
  const ownerPath = path.join(claimPath, 'owner.json');
  try {
    fs.mkdirSync(claimPath, { recursive: true });
    fs.writeFileSync(ownerPath, JSON.stringify({
      schemaVersion: 1,
      runtimeId: 'shared-startup-runtime',
      pid: 4242,
      processBirth: 'proc:shared-startup',
      token: 'other-publisher-token',
      createdAt: Date.now()
    }));

    const lease = runtime.claimRuntimeLease(fixture.globalRoot, {
      runtimeId: 'shared-startup-runtime',
      pid: 4242,
      processBirth: 'proc:shared-startup',
      isProcessOwnerAlive: (pid, birth) => pid === 4242 && birth === 'proc:shared-startup'
    });

    assert.equal(lease.acquired, true);
    assert.equal(lease.owner.runtimeId, 'shared-startup-runtime');
    assert.equal(lease.owner.pid, 4242);
    assert.equal(JSON.parse(fs.readFileSync(ownerPath, 'utf8')).token, 'other-publisher-token',
      'the second publisher must not remove the first publisher claim token');
  } finally {
    if (fs.existsSync(ownerPath)) fs.unlinkSync(ownerPath);
    if (fs.existsSync(claimPath)) fs.rmdirSync(claimPath);
    await removeFixture(fixture);
  }
});

test('runtime lease recovers after an interrupted disk-full claim left two empty owner files', async () => {
  const fixture = await createFixture();
  const runtimeRoot = path.join(fixture.globalRoot, 'runtime');
  const claimPath = path.join(runtimeRoot, 'control.claim');
  const reclaimedPath = `${claimPath}.reclaimed`;
  try {
    for (const directory of [claimPath, reclaimedPath]) {
      fs.mkdirSync(directory, { recursive: true });
      fs.writeFileSync(path.join(directory, 'owner.json'), '');
      const stale = new Date(Date.now() - 10_000);
      fs.utimesSync(directory, stale, stale);
    }

    const recovered = runtime.claimRuntimeLease(fixture.globalRoot, {
      runtimeId: 'recovered-after-disk-full',
      pid: process.pid,
      processBirth: 'proc:current',
      isProcessOwnerAlive: () => false
    });

    assert.equal(recovered.acquired, true);
    assert.equal(recovered.owner.runtimeId, 'recovered-after-disk-full');
    assert.equal(fs.existsSync(claimPath), false);
    assert.equal(fs.existsSync(reclaimedPath), false);
  } finally {
    for (const directory of [claimPath, reclaimedPath]) {
      const ownerPath = path.join(directory, 'owner.json');
      if (fs.existsSync(ownerPath)) fs.unlinkSync(ownerPath);
      if (fs.existsSync(directory)) fs.rmdirSync(directory);
    }
    await removeFixture(fixture);
  }
});

test('two simultaneous runtime contenders serialize through the database and elect one owner', async () => {
  const fixture = await createFixture();
  const children = [];
  const source = `const runtime=require(${JSON.stringify(path.resolve(__dirname, '../out/autonomousRuntime.js'))});process.on('message',()=>process.exit(0));const root=process.argv[1],id=process.argv[2];const result=runtime.claimRuntimeLease(root,{runtimeId:id,pid:process.pid});process.stdout.write(JSON.stringify({id,acquired:result.acquired,owner:result.owner.runtimeId}));`;
  const launch = id => new Promise((resolve, reject) => {
    const child = childProcess.spawn(process.execPath, ['-e', source, fixture.globalRoot, id], { stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
    const ended = require('node:events').once(child, 'exit');
    children.push({child,ended});
    let stdout = '', stderr = '';
    child.stdout.on('data', chunk => {
      stdout += chunk;
      try { resolve(JSON.parse(stdout)); } catch { /* Wait for the complete result. */ }
    });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.once('error', reject);
    child.once('exit', code => { if (code !== 0) reject(new Error(stderr || `contender ${id} exited ${code}`)); });
  });
  try {
    const results = await Promise.all([launch('contender-a'), launch('contender-b')]);
    assert.ok(children.every(({child}) => child.exitCode === null && child.signalCode === null), 'both contenders must remain alive until ownership is checked');
    assert.equal(results.filter(result => result.acquired).length, 1);
    assert.equal(results[0].owner, results[1].owner);
    assert.equal(runtime.readRuntimeState(fixture.globalRoot).runtimeId, results[0].owner);
    assert.equal(fs.existsSync(path.join(fixture.globalRoot, 'runtime', 'control.claim')), false);
  } finally {
    for (const {child,ended} of children) { if (child.connected) child.send('release'); await ended; }
    await removeFixture(fixture);
  }
});

test('a paused runtime keeps its single-writer lease until it resumes', async () => {
  const fixture = await createFixture();
  try {
    runtime.claimRuntimeLease(fixture.globalRoot, {
      runtimeId: 'runtime-paused',
      pid: process.pid,
      isProcessAlive: pid => pid === process.pid
    });
    runtime.updateRuntimeState(fixture.globalRoot, 'runtime-paused', { status: 'paused' });

    assert.equal(runtime.hasRuntimeLease(fixture.globalRoot, 'runtime-paused', process.pid), true);
  } finally {
    await removeFixture(fixture);
  }
});

test('a live database owner cannot lose its lease to a stale heartbeat or reused runtime ID', async () => {
  const fixture = await createFixture();
  try {
    const started = new Date('2026-09-22T08:00:00.000Z');
    runtime.claimRuntimeLease(fixture.globalRoot, { runtimeId: 'owner', pid: process.pid, now: started });
    for (const status of ['running', 'paused', 'stopped']) {
      runtime.updateRuntimeState(fixture.globalRoot, 'owner', { status }, started);
      for (const runtimeId of ['competitor', 'owner']) {
        const result = runtime.claimRuntimeLease(fixture.globalRoot, {
          runtimeId, pid: 424242, now: new Date('2026-09-22T09:00:00.000Z'),
          isProcessAlive: pid => pid === process.pid
        });
        assert.equal(result.acquired, false, `${status}: a live process still owns its database connection`);
        assert.equal(result.owner.pid, process.pid);
      }
    }
    let spawns = 0;
    const result = runtimeHost.ensureAutonomousRuntime({
      extensionPath: '/opt/solomap', globalDataPath: fixture.globalRoot,
      now: new Date('2026-09-22T09:00:00.000Z'), isProcessAlive: pid => pid === process.pid,
      spawnProcess() { spawns++; throw new Error('a second database owner must not start'); }
    });
    assert.equal(spawns, 0);
    assert.deepEqual(result, { started: false, pid: process.pid, runtimeId: 'owner' });
  } finally { await removeFixture(fixture); }
});

test('standalone runtime entry can create a database shadow decision without VS Code', async () => {
  const fixture = await createFixture();
  try {
    const entry = path.resolve(__dirname, '../out/autonomousRuntimeProcess.js');
    const result = childProcess.spawnSync(process.execPath, [entry, '--once', '--global-data-path', fixture.globalRoot], {
      encoding: 'utf8'
    });

    assert.equal(result.status, 0, result.stderr);
    await runtime.refreshShadowRuntimeState(fixture.globalRoot, fixture.operations);
    const decision = runtime.readCurrentRegisteredShadowDecision(fixture.globalRoot);
    assert.equal(decision.source, 'runtime_shadow');
    assert.equal(decision.recommendedProjectPath, fixture.beta);
    assert.equal(fs.existsSync(path.join(fixture.globalRoot, 'runtime', 'today-shadow.json')), false);
  } finally {
    await removeFixture(fixture);
  }
});

test('shadow decision projects into the existing Today arrangement contract', async () => {
  const fixture = await createFixture();
  try {
    const decision = runtime.runShadowDecisionCycle({
      globalDataPath: fixture.globalRoot,
      projectRegistryFileName: 'projects.json',
      now: new Date('2026-09-22T08:00:00.000Z')
    });
    const review = runtime.projectShadowDecisionForToday(decision);

    assert.equal(review.source, 'runtime_shadow');
    assert.equal(review.status, 'completed');
    assert.equal(review.decisionId, decision.decisionId);
    assert.deepEqual(review.todos.map(item => item.projectPath), decision.recommendations.map(item => item.projectPath));
    assert.equal(review.todos[0].title, 'Recover Beta');
  } finally {
    await removeFixture(fixture);
  }
});

test('Today arrangement projection keeps at most three additional project suggestions', async () => {
  const recommendations = Array.from({ length: 8 }, (_, index) => ({
    id: `candidate-${index + 1}`,
    projectPath: `/workspace/project-${index + 1}`,
    projectName: `Project ${index + 1}`,
    nodeId: `step-${index + 1}`,
    title: `推进 Project ${index + 1}`,
    reason: `Reason ${index + 1}`,
    action: 'advance_step'
  }));
  const review = runtime.projectShadowDecisionForToday({
    schemaVersion: 1,
    decisionId: 'decision-many-projects',
    generatedAt: '2026-09-22T08:00:00.000Z',
    status: 'completed',
    projectCount: recommendations.length,
    readOnly: true,
    baselineProjectPath: recommendations[0].projectPath,
    recommendedProjectPath: recommendations[0].projectPath,
    summary: 'Today arrangement',
    recommendations
  });

  assert.equal(review.todos.length, 6);
  assert.deepEqual(
    review.todos.map(item => item.projectPath),
    recommendations.slice(0, 6).map(item => item.projectPath)
  );
  assert.deepEqual(review.todos.map(item => item.suggestionGroup), [
    'today', 'today', 'today', 'other', 'other', 'other'
  ]);
  assert.equal(review.todos.filter(item => item.suggestionGroup === 'other').length, 3);
});

test('extension host starts one detached runtime and reuses its live instance', async () => {
  const fixture = await createFixture();
  try {
    const launches = [];
    const spawnProcess = (command, args, options) => {
      launches.push({ command, args, options });
      return { pid: 31337, unref() {} };
    };
    const first = runtimeHost.ensureAutonomousRuntime({
      extensionPath: '/opt/solomap',
      globalDataPath: fixture.globalRoot,
      execPath: '/usr/bin/node',
      runtimeId: 'host-runtime',
      spawnProcess,
      isProcessAlive: () => false,
      now: new Date('2026-09-22T08:00:00.000Z')
    });
    const second = runtimeHost.ensureAutonomousRuntime({
      extensionPath: '/opt/solomap',
      globalDataPath: fixture.globalRoot,
      execPath: '/usr/bin/node',
      runtimeId: 'other-runtime',
      spawnProcess,
      isProcessAlive: pid => pid === 31337,
      now: new Date('2026-09-22T08:00:10.000Z')
    });

    assert.equal(first.started, true);
    assert.equal(second.started, false);
    assert.equal(launches.length, 1);
    assert.equal(launches[0].command, '/usr/bin/node');
    assert.deepEqual(launches[0].args, [
      '/opt/solomap/out/autonomousRuntimeProcess.js',
      '--global-data-path', fixture.globalRoot,
      '--runtime-id', 'host-runtime',
      '--database-required'
    ]);
    assert.equal(launches[0].options.detached, true);
    assert.equal(launches[0].options.stdio, 'ignore');
  } finally {
    await removeFixture(fixture);
  }
});

test('Today arrangement reads the current Runtime shadow decision', async () => {
  const fixture = await createFixture();
  const Module = require('node:module');
  const originalLoad = Module._load;
  try {
    runtime.runShadowDecisionCycle({
      globalDataPath: fixture.globalRoot,
      projectRegistryFileName: 'projects.json',
      now: new Date()
    });
    Module._load = function(request, parent, isMain) {
      if (request === 'vscode') return { Uri: { joinPath() { return {}; } } };
      return originalLoad.call(this, request, parent, isMain);
    };
    delete require.cache[require.resolve('../out/dailyReview.js')];
    const { readTodayReview } = require('../out/dailyReview.js');
    const review = readTodayReview(fixture.globalRoot, [
      { name: 'Alpha', path: fixture.alpha, priority: 'P1' },
      { name: 'Beta', path: fixture.beta, priority: 'P2' }
    ]);

    assert.equal(review.source, 'runtime_shadow');
    assert.equal(review.todos[0].projectPath, fixture.beta);
    assert.equal(review.readOnly, true);
  } finally {
    Module._load = originalLoad;
    await removeFixture(fixture);
  }
});

test('Today arrangement keeps a compatible same-day database snapshot visible while the Runtime catches up', async () => {
  const fixture = await createFixture();
  const Module = require('node:module');
  const originalLoad = Module._load;
  try {
    runtime.runShadowDecisionCycle({
      globalDataPath: fixture.globalRoot,
      projects: [
        { name: 'Alpha', path: fixture.alpha, priority: 'P1' },
        { name: 'Beta', path: fixture.beta, priority: 'P2' }
      ],
      now: new Date()
    });
    Module._load = function(request, parent, isMain) {
      if (request === 'vscode') return { Uri: { joinPath() { return {}; } } };
      return originalLoad.call(this, request, parent, isMain);
    };
    delete require.cache[require.resolve('../out/dailyReview.js')];
    const { readTodayReview } = require('../out/dailyReview.js');
    const review = readTodayReview(fixture.globalRoot, [
      { name: 'Alpha', path: fixture.alpha, priority: 'P1' },
      { name: 'Beta', path: fixture.beta, priority: 'P2' },
      { name: 'Gamma', path: path.join(fixture.root, 'gamma'), priority: 'P2' }
    ]);

    assert.equal(review.status, 'completed');
    assert.equal(review.stale, true);
    assert.equal(review.summary, '今日安排正在更新，先显示最近结果。');
    assert.deepEqual(review.todos.map(item => item.projectPath), [fixture.beta, fixture.alpha]);
  } finally {
    Module._load = originalLoad;
    await removeFixture(fixture);
  }
});

test('a database Today snapshot becomes stale when current project priority changes', async () => {
  const fixture = await createFixture();
  try {
    const projects = [
      { name: 'Alpha', path: fixture.alpha, priority: 'P1' },
      { name: 'Beta', path: fixture.beta, priority: 'P2' }
    ];
    await runtime.runShadowDecisionCycleFromDatabase({
      globalDataPath: fixture.globalRoot,
      projects,
      operation: fixture.operations,
      now: new Date()
    });
    assert.ok(runtime.readCurrentShadowDecision(fixture.globalRoot, projects));
    assert.equal(runtime.readCurrentShadowDecision(fixture.globalRoot, [{ ...projects[0], priority: 'P0' }, projects[1]]), null);
    assert.ok(runtime.readCompatibleShadowDecision(fixture.globalRoot, [{ ...projects[0], priority: 'P0' }, projects[1]]));
  } finally {
    await removeFixture(fixture);
  }
});

test('a database Today snapshot becomes stale when only roadmap facts change', async () => {
  const fixture = await createFixture();
  const Module = require('node:module');
  const originalLoad = Module._load;
  try {
    const projects = [
      { name: 'Alpha', path: fixture.alpha, priority: 'P1' },
      { name: 'Beta', path: fixture.beta, priority: 'P2' }
    ];
    await runtime.runShadowDecisionCycleFromDatabase({
      globalDataPath: fixture.globalRoot,
      projects,
      now: new Date(),
      operation: fixture.operations
    });
    const alpha = await fixture.call('read_roadmap', { root: fixture.alpha });
    await fixture.call('update_roadmap', {
      root: fixture.alpha,
      expectedRevision: alpha.revision,
      nodes: alpha.nodes.map(node => ({ ...node, status: 'Failed' })),
      idempotencyKey: 'today-display-alpha-failed'
    });

    Module._load = function(request, parent, isMain) {
      if (request === 'vscode') return { Uri: { joinPath() { return {}; } } };
      return originalLoad.call(this, request, parent, isMain);
    };
    delete require.cache[require.resolve('../out/dailyReview.js')];
    const { readTodayReviewFromDatabase } = require('../out/dailyReview.js');
    const review = await readTodayReviewFromDatabase(fixture.globalRoot, projects, fixture.operations);

    assert.equal(review.stale, true);
    assert.equal(review.summary, '今日安排正在更新，先显示最近结果。');
    assert.equal(review.todos[0].projectPath, fixture.beta);
  } finally {
    Module._load = originalLoad;
    await removeFixture(fixture);
  }
});

test('cognitive shadow engine can reorder opaque candidates without receiving local paths', async () => {
  const fixture = await createFixture();
  try {
    let receivedInput = null;
    const decision = await runtime.runCognitiveShadowDecisionCycle({
      globalDataPath: fixture.globalRoot,
      projectRegistryFileName: 'projects.json',
      now: new Date('2026-09-22T08:00:00.000Z'),
      engine: {
        id: 'test-engine',
        async plan(input) {
          receivedInput = input;
          return {
            candidateId: input.candidates.find(candidate => candidate.name === 'Alpha').id,
            reason: 'Alpha 是今天最适合形成完整闭环的项目。'
          };
        }
      }
    });

    assert.equal(JSON.stringify(receivedInput).includes(fixture.root), false);
    assert.equal(decision.baselineProjectPath, fixture.beta);
    assert.equal(decision.recommendedProjectPath, fixture.alpha);
    assert.equal(decision.recommendations[0].projectPath, fixture.alpha);
    assert.equal(decision.recommendations[0].reason, 'Alpha 是今天最适合形成完整闭环的项目。');
    assert.equal(decision.engineId, 'test-engine');
    assert.equal(decision.engineStatus, 'completed');
  } finally {
    await removeFixture(fixture);
  }
});

test('a cognitive snapshot loses display authority after the intelligence engine config changes', async () => {
  const fixture = await createFixture();
  try {
    const initial = cognitiveConfig.writeCognitiveRuntimeConfig(fixture.globalRoot, {
      mode: 'agent_cli', agentCli: 'codex', model: 'auto'
    });
    await runtime.runCognitiveShadowDecisionCycle({
      globalDataPath: fixture.globalRoot,
      projectRegistryFileName: 'projects.json',
      now: new Date(),
      engineConfigRevision: initial.revision,
      engine: {
        id: `test-engine:${initial.revision}`,
        async plan(input) {
          return { candidateId: input.candidates[0].id, reason: '旧配置生成的结果。' };
        }
      }
    });
    assert.ok(runtime.readCurrentRegisteredShadowDecision(fixture.globalRoot));
    cognitiveConfig.writeCognitiveRuntimeConfig(fixture.globalRoot, {
      mode: 'agent_cli', agentCli: 'claude', model: 'auto'
    });
    assert.equal(runtime.readCurrentRegisteredShadowDecision(fixture.globalRoot), null);
  } finally {
    await removeFixture(fixture);
  }
});

test('cognitive shadow result cannot publish after Runtime loses its lease', async () => {
  const fixture = await createFixture();
  try {
    await assert.rejects(runtime.runCognitiveShadowDecisionCycle({
      globalDataPath: fixture.globalRoot,
      projectRegistryFileName: 'projects.json',
      now: new Date('2026-09-22T08:00:00.000Z'),
      beforeCommit: () => false,
      engine: {
        id: 'test-engine',
        async plan(input) {
          return { candidateId: input.candidates[0].id, reason: '不应发布的旧结果。' };
        }
      }
    }), /lease/i);
    const stored = await fixture.call('read_host_settings', { namespace: 'runtime_shadow', ownerScope: 'global' });
    assert.equal(stored.items.some(item => item.key === 'decision'), false, 'a fenced result must not reach durable state');
  } finally {
    await removeFixture(fixture);
  }
});

test('Copilot shadow engine exposes no tools and parses only a candidate choice', async () => {
  let invocation = null;
  const engine = new cognitiveEngine.CopilotCliShadowEngine({
    async run(command, args, stdin) {
      invocation = { command, args, stdin };
      return '```json\n{"candidateId":"candidate-b","reason":"先完成可在今天验证的闭环。"}\n```';
    }
  });
  const proposal = await engine.plan({
    decisionId: 'decision',
    candidates: [
      { id: 'candidate-a', name: 'Alpha', title: 'Alpha task', reason: 'A', evidence: ['A1'], baselineRank: 1 },
      { id: 'candidate-b', name: 'Beta', title: 'Beta task', reason: 'B', evidence: ['B1'], baselineRank: 2 }
    ]
  });

  assert.equal(proposal.candidateId, 'candidate-b');
  assert.equal(invocation.command, 'copilot');
  assert.ok(invocation.args.includes('--available-tools'));
  assert.equal(invocation.args.includes('--allow-all-tools'), false);
  assert.equal(invocation.args.includes('--allow-all-paths'), false);
  assert.match(invocation.stdin, /candidate-b/);
});
