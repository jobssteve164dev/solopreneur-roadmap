const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { UnifiedDataStore } = require('../out/db/unifiedDataStore.js');
const { createRuntimeDataOperations } = require('./runtime-data-fixture.cjs');

function cleanupCreated(root) {
  const dirs = [root], files = [];
  for (let i = 0; i < dirs.length; i++) for (const name of fs.readdirSync(dirs[i])) {
    const file = path.join(dirs[i], name);
    if (fs.lstatSync(file).isDirectory()) dirs.push(file); else files.push(file);
  }
  for (const file of files) fs.unlinkSync(file);
  for (const dir of dirs.reverse()) fs.rmdirSync(dir);
}
async function fixture(t) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'solomap-data-lifecycle-'));
  const root = path.join(base, 'global'), project = path.join(base, 'project'); fs.mkdirSync(project);
  let store = new UnifiedDataStore(root), ops = createRuntimeDataOperations(store);
  t.after(async () => { await ops.close(); store.close(); cleanupCreated(base); });
  fs.mkdirSync(path.join(project, '.solopreneur'), { recursive: true });
  fs.writeFileSync(path.join(project, '.solopreneur', 'roadmap.csv'), 'id,title,description,stage,dependencies,agentCli,agentPrompt,status,createdAt,completedAt\nstep,执行,完整目标,实施,,codex,执行,Pending,2026-01-01T00:00:00.000Z,');
  await ops({ operation: 'accept_roadmap_csv', input: { root: project } });
  const run = await ops({ operation: 'prepare_run', input: { root: project, executionLogId: 1, nodeId: 'step', runKind: 'step', prompt: '完整输入', command: 'fixture', userMessage: '完整输入', metadata: { interactiveSession: true }, idempotencyKey: 'prepare' } });
  const input = { executionLogId: 1, generation: run.generation, stream: 'stdout', sequence: 0, offset: 0, bytes: Buffer.from('原文🌿\n').toString('base64'), idempotencyKey: 'log-0' };
  return { get store() { return store; }, get ops() { return ops; }, root, project, base, run, input, async reopen() {
    await ops.close(); store.close(); store = new UnifiedDataStore(root); ops = createRuntimeDataOperations(store);
  } };
}
test('log receipts keep the exact retry result without a separate content object', async t => {
  const f = await fixture(t);
  const result = await f.store.appendRunLog(f.run.projectId, f.input);
  const row = f.store.rows("SELECT * FROM requests WHERE idempotency_key='log-0'")[0];
  assert.equal(row.result_content_id, null, 'short receipt must leave the shared content pool');
  assert.deepEqual(JSON.parse(row.result_inline_json), result);
  await f.reopen();
  assert.deepEqual(await f.store.appendRunLog(f.run.projectId, f.input), result);
  await assert.rejects(f.store.appendRunLog(f.run.projectId, { ...f.input, bytes: Buffer.from('different').toString('base64') }), /idempotency_conflict/);
  const reader = UnifiedDataStore.openReadOnly(f.root);
  try { assert.deepEqual(reader.readRunLog(f.run.projectId, { executionLogId: 1, stream: 'output' }).bytes, f.input.bytes); }
  finally { reader.close(); }
});
test('historical receipt conversion preserves replay and routes released content to unified GC without bridge holds', async t => {
  const f = await fixture(t), result = await f.store.appendRunLog(f.run.projectId, f.input);
  const original = f.store.putContent(JSON.stringify(result), 'application/json');
  f.store.db.run('UPDATE requests SET result_inline_json=NULL,result_content_id=? WHERE id=?', [original, result.requestId]);
  for (let i = 0; i < 100; i++) { const plan = f.store.prepareStorageColdBatch(8); if (!plan.pending) break; f.store.commitStorageColdBatch(plan); }
  assert.deepEqual(await f.store.appendRunLog(f.run.projectId, f.input), result);
  assert.equal(f.store.rows('SELECT result_content_id FROM requests WHERE id=?', [result.requestId])[0].result_content_id, null);
  assert.equal(f.store.rows('SELECT content_id FROM content_lifecycle_release_holds WHERE content_id=?', [original]).length, 0);
  f.store.queueStorageCleanupContents([original]); f.store.prepareDatabaseStorageCleanup();
  assert.equal(f.store.rows('SELECT content_id FROM database_storage_cleanup_candidates WHERE content_id=?', [original]).length, 0);
  assert.equal(f.store.rows('SELECT content_id FROM content_lifecycle_gc_pending WHERE content_id=?', [original]).length, 1);
  assert.equal(f.store.usesStorageContentLifecycle(), false);
  const legacy = f.store.finalizeDatabaseStorageCleanupBatch(8);
  assert.equal(legacy.deletedContents, 0); assert.equal(legacy.reclaimedStoredBytes, 0);
  assert.equal(f.store.rows('SELECT content_id FROM content_lifecycle_gc_pending WHERE content_id=?', [original]).length, 1);
  assert.deepEqual(JSON.parse(f.store.content(original).toString()), result);
});
test('cold receipt catch-up drives indexed lookups from its queue with production-sized history', async t => {
  const f = await fixture(t);
  const result = await f.store.appendRunLog(f.run.projectId, f.input);
  const original = f.store.putContent(JSON.stringify(result), 'application/json');
  f.store.db.run('UPDATE requests SET result_inline_json=NULL,result_content_id=? WHERE id=?', [original, result.requestId]);
  f.store.db.run('UPDATE content_lifecycle_progress SET receipt_cursor=(SELECT MAX(sequence) FROM events) WHERE id=1');
  // Reproduce production's planner estimates while the new queue has no statistics.
  f.store.db.run('ANALYZE sqlite_schema');
  const stats = [
    ['events', 'events_request', '1278327 1'],
    ['events', 'sqlite_autoindex_events_2', '1278327 1'],
    ['events', 'sqlite_autoindex_events_1', '1278327 1'],
    ['requests', 'sqlite_autoindex_requests_1', '1278331 1'],
    ['requests', 'sqlite_autoindex_requests_2', '1278331 159792 1'],
  ];
  for (const row of stats) f.store.db.run('INSERT INTO sqlite_stat1 VALUES(?,?,?)', row);
  f.store.db.run('ANALYZE sqlite_schema');

  const plans = [];
  const rows = f.store.rows;
  f.store.rows = function (sql, parameters) {
    if (sql.includes('FROM content_lifecycle_receipt_pending pending')) {
      plans.push(rows.call(this, 'EXPLAIN QUERY PLAN ' + sql, parameters).map(row => row.detail));
    }
    return rows.call(this, sql, parameters);
  };
  const batch = f.store.prepareStorageColdBatch(64);
  assert.equal(batch.nextReceiptCursor, batch.receiptCursor);
  assert.equal(batch.receipts.length, 1);
  assert.equal(batch.receipts[0].id, result.requestId);
  assert.equal(f.store.commitStorageColdBatch(batch).inlinedReceipts, 1);
  assert.deepEqual(await f.store.appendRunLog(f.run.projectId, f.input), result);
  const drained = f.store.prepareStorageColdBatch(64);
  assert.equal(drained.receipts.length, 0);
  assert.equal(drained.dirtyReceipts.length, 0);
  assert.equal(plans.length, 2);
  for (const plan of plans) {
    assert.match(plan[0], /^SCAN pending\b/);
    assert.ok(plan.some(step => /^SEARCH requests .*\(id=\?\)/.test(step)));
    assert.ok(plan.some(step => /^SEARCH events USING INDEX events_request \(request_id=\?\)/.test(step)));
  }
});
test('cold JSON conversion retains identity and exact bytes and reaches zero work after restart', async t => {
  const f = await fixture(t);
  // Emulate an old, uncompressed body. Existing write behavior intentionally skips compression below 16KiB.
  const bytes = Buffer.from(JSON.stringify({ text: '完整历史与关系🌿'.repeat(240) }));
  const id = crypto.randomUUID(), hash = crypto.createHash('sha256').update(bytes).digest('hex');
  f.store.db.run('INSERT INTO contents VALUES(?,?,?,?,?,?,?,NULL)', [id, hash, 'application/json', 'utf8', bytes.length, bytes.length, bytes]);
  for (let i = 0; i < 100; i++) { const plan = f.store.prepareStorageColdBatch(8); if (!plan.pending) break; f.store.commitStorageColdBatch(plan); }
  const row = f.store.rows('SELECT * FROM contents WHERE id=?', [id])[0];
  assert.equal(row.encoding, 'gzip:utf8'); assert.equal(row.sha256, hash); assert.equal(row.byte_length, bytes.length);
  assert.ok(row.stored_byte_length < bytes.length * .9); assert.deepEqual(f.store.content(id), bytes);
  const before = f.store.rows('SELECT * FROM content_lifecycle_progress');
  const plan = f.store.prepareStorageColdBatch(8); assert.equal(plan.pending, false);
  f.store.commitStorageColdBatch(plan);
  assert.deepEqual(f.store.rows('SELECT * FROM content_lifecycle_progress'), before);
});

for (const { label, pinnedBeforeRead, initiallyQueued } of [
  { label: 'before the historical scan', pinnedBeforeRead: true, initiallyQueued: false },
  { label: 'after the historical scan', pinnedBeforeRead: false, initiallyQueued: false },
  { label: 'after reading the pending queue', pinnedBeforeRead: false, initiallyQueued: true },
]) {
  test(`cold conversion preserves a pin acquired ${label}`, async t => {
    const f = await fixture(t);
    const bytes = Buffer.from(JSON.stringify({ text: '完整准备内容🌿'.repeat(180) }));
    const id = f.store.putContent(bytes, 'application/json');
    const encoding = () => f.store.rows('SELECT encoding FROM contents WHERE id=?', [id])[0].encoding;
    const queued = () => Boolean(f.store.rows('SELECT 1 FROM content_lifecycle_cold_pending WHERE content_id=?', [id])[0]);
    const prepare = () => {
      const reader = UnifiedDataStore.openReadOnly(f.root);
      try { return reader.prepareStorageColdBatch(64); }
      finally { reader.close(); }
    };
    if (initiallyQueued) {
      f.store.db.run('UPDATE content_lifecycle_progress SET content_cursor=(SELECT rowid FROM contents WHERE id=?) WHERE id=1', [id]);
    } else f.store.db.run('DELETE FROM content_lifecycle_cold_pending WHERE content_id=?', [id]);
    const initial = pinnedBeforeRead ? undefined : prepare();
    if (initial) assert.ok(initial.contents.some(item => item.id === id));

    await f.store.withPreparedContentOwnership(async () => {
      f.store.pinPreparedContent(f.store.requireContentPreparationOwner(), id);
      let batch = initial || prepare();
      if (pinnedBeforeRead) assert.ok(!batch.contents.some(item => item.id === id));
      for (let index = 0; index < 20 && batch.pending; index++) {
        f.store.commitStorageColdBatch(batch);
        assert.equal(encoding(), 'utf8');
        batch = prepare();
      }
      assert.equal(batch.pending, false);
      assert.ok(queued(), 'the deferred content must survive advancing the historical cursor');
      assert.deepEqual(f.store.content(id), bytes);
    });

    const deferred = prepare();
    assert.ok(deferred.contents.some(item => item.id === id));
    assert.equal(f.store.commitStorageColdBatch(deferred).compressedContents, 1);
    assert.equal(encoding(), 'gzip:utf8');
    assert.equal(queued(), false);
    assert.deepEqual(f.store.content(id), bytes);
  });
}

test('storage cursors cannot skip new JSON when SQLite reuses the highest rowid', async t => {
  const f = await fixture(t);
  const make = suffix => Buffer.from(JSON.stringify({ retained: suffix + '历史🌿'.repeat(180) }));
  const oldId = f.store.putContent(make('old'), 'application/json');
  for (let i = 0; i < 100; i++) { const plan = f.store.prepareStorageColdBatch(8); if (!plan.pending) break; f.store.commitStorageColdBatch(plan); }
  const oldRowid = f.store.rows('SELECT rowid AS n FROM contents WHERE id=?', [oldId])[0].n;
  f.store.db.run('DELETE FROM contents WHERE id=?', [oldId]);
  const id = f.store.putContent(make('new'), 'application/json');
  assert.equal(f.store.rows('SELECT rowid AS n FROM contents WHERE id=?', [id])[0].n, oldRowid);
  for (let i = 0; i < 100; i++) { const plan = f.store.prepareStorageColdBatch(8); if (!plan.pending) break; f.store.commitStorageColdBatch(plan); }
  assert.equal(f.store.rows('SELECT encoding FROM contents WHERE id=?', [id])[0].encoding, 'gzip:utf8');
});
test('result representations are exclusive and stale cold batches cannot advance or count twice', async t => {
  const f = await fixture(t), result = await f.store.appendRunLog(f.run.projectId, f.input);
  const id = f.store.putContent('{}', 'application/json');
  assert.throws(() => f.store.db.run('UPDATE requests SET result_content_id=? WHERE id=?', [id, result.requestId]), /request_result_invalid/);
  const first = f.store.prepareStorageColdBatch(8), second = f.store.prepareStorageColdBatch(8);
  assert.equal(f.store.commitStorageColdBatch(first).applied, true);
  const before = f.store.rows('SELECT * FROM content_lifecycle_progress');
  assert.equal(f.store.commitStorageColdBatch(second).applied, false);
  assert.deepEqual(f.store.rows('SELECT * FROM content_lifecycle_progress'), before);
});

test('an existing gzip representation never forces identity merging during cold conversion', async t => {
  const f = await fixture(t), bytes = Buffer.from(JSON.stringify({ retained: '共享历史'.repeat(600) }));
  const hash = crypto.createHash('sha256').update(bytes).digest('hex'), compressed = require('node:zlib').gzipSync(bytes);
  const ids = [crypto.randomUUID(), crypto.randomUUID()];
  f.store.db.run('INSERT INTO contents VALUES(?,?,?,?,?,?,?,NULL)', [ids[0], hash, 'application/json', 'utf8', bytes.length, bytes.length, bytes]);
  f.store.db.run('INSERT INTO contents VALUES(?,?,?,?,?,?,?,NULL)', [ids[1], hash, 'application/json', 'gzip:utf8', bytes.length, compressed.length, compressed]);
  for (let i = 0; i < 100; i++) { const plan = f.store.prepareStorageColdBatch(8); if (!plan.pending) break; f.store.commitStorageColdBatch(plan); }
  await f.reopen();
  for (const id of ids) assert.deepEqual(f.store.content(id), bytes);
  assert.equal(f.store.rows('SELECT encoding FROM contents WHERE id=?', [ids[0]])[0].encoding, 'utf8');
  assert.equal(f.store.prepareStorageColdBatch(8).pending, false);
});
test('cold preparation runs on the real read-only Maintenance Worker and remains restartable', async t => {
  const f = await fixture(t);
  const { Worker } = require('node:worker_threads');
  const { once } = require('node:events');
  const worker = new Worker(path.resolve(__dirname, '../out/maintenanceComputeWorker.js'), { workerData: { root: f.root, databaseId: f.store.databaseId } });
  t.after(() => worker.terminate());
  const [ready] = await once(worker, 'message'); assert.equal(ready.ready, true);
  assert.ok(ready.threadId > 0);
  const original = JSON.stringify({ text: '保留逐字节历史🌿'.repeat(200) });
  const id = f.store.putContent(original, 'application/json');
  f.store.setMaintenanceCompute({ prepareStorageColdBatch: async limit => {
    const response = once(worker, 'message'); worker.postMessage({ id: 1, operation: 'prepare_storage_cold_batch', limit });
    const [message] = await response; assert.equal(message.error, undefined); return message.result;
  } });
  for (let i = 0; i < 100; i++) if (!(await f.store.maintainStorageColdQuantum(8)).pending) break;
  assert.equal(f.store.rows('SELECT encoding FROM contents WHERE id=?', [id])[0].encoding, 'gzip:utf8');
  assert.equal(f.store.content(id).toString(), original);
  await f.reopen(); assert.equal(f.store.prepareStorageColdBatch(8).pending, false);
});
test('one lifecycle entry advances readonly reference, cold and GC quanta through restart and idle', async t => {
  const f=await fixture(t),{Worker}=require('node:worker_threads'),{once}=require('node:events');
  assert.equal(typeof f.store.maintainStorageLifecycleQuantum,'function');
  const worker=new Worker(path.resolve(__dirname,'../out/maintenanceComputeWorker.js'),{workerData:{root:f.root,databaseId:f.store.databaseId}});
  t.after(()=>worker.terminate());await once(worker,'message');let sequence=0;
  const rpc=async(operation,input={})=>{const response=once(worker,'message');worker.postMessage({id:++sequence,operation,...input});const[message]=await response;assert.equal(message.error,undefined);return message.result;};
  const compute={prepareStorageRunOutputBatch:limit=>rpc('prepare_storage_run_output_batch',{limit}),prepareStorageRepairBatch:excludedIds=>rpc('prepare_storage_repair_batch',{searchObjectIds:excludedIds}),prepareStorageReferenceBatch:limit=>rpc('prepare_storage_reference_batch',{limit}),prepareStorageColdBatch:limit=>rpc('prepare_storage_cold_batch',{limit}),prepareStorageGcBatch:limit=>rpc('prepare_storage_gc_batch',{limit})};
  f.store.setMaintenanceCompute(compute);f.store.beginContentPreparationRecovery();
  const ids=Array.from({length:12},(_,i)=>f.store.putContent(`lifecycle orphan ${i}`));
  const held=f.store.write({kind:'memory',action:'create',scope:null,idempotencyKey:'lifecycle-held',data:{category:'inbox',title:'retained full history',status:'captured',content:{contentId:ids[0]}}});
  f.store.queueStorageCleanupContents(ids);f.store.activateStorageContentLifecycle();
  const phases=new Set();
  for(let i=0;i<2000;i++){const result=await f.store.maintainStorageLifecycleQuantum(8);phases.add(result.phase);if(!result.pending)break;assert.notEqual(i,1999);}
  assert.deepEqual([...phases].sort(),['byproducts','cold','gc','reference']);
  assert.equal(f.store.rows('SELECT 1 FROM database_storage_cleanup_candidates').length,0);
  assert.equal(f.store.rows('SELECT 1 FROM contents WHERE id=?',[ids[0]]).length,1);
  for(const id of ids.slice(1))assert.equal(f.store.rows('SELECT 1 FROM contents WHERE id=?',[id]).length,0);
  assert.equal(f.store.read(held.objectId,1).data.content,JSON.stringify({contentId:ids[0]}));
  const privateBytes=Buffer.from(JSON.stringify({sourceContents:Object.fromEntries(Array.from({length:301},(_,i)=>[i,`future-${i}`]))}));
  const privateId=f.store.putContent(privateBytes,'text/plain');
  let resume,owned;const originalImmediate=global.setImmediate;
  global.setImmediate=callback=>{resume=callback;return {};};
  try{owned=f.store.withPreparedContentOwnership(()=>f.store.prepareContentReferencePublication(privateId,require('../out/contentReferences.js').summarizeContentBytes(privateBytes)));}
  finally{global.setImmediate=originalImmediate;}
  try{
    assert.equal(typeof resume,'function');let last;
    for(let i=0;i<18;i++)last=await f.store.maintainStorageLifecycleQuantum(8);
    assert.equal(last.pending,true,'a live manifest must retain its debt');
    assert.equal(last.runnable??last.pending,false,'blocked private publication must not busy-loop the Actor and Compute');
  }finally{resume();await owned;}
  for(let i=0;i<2000;i++){const result=await f.store.maintainStorageLifecycleQuantum(8);if(!result.pending)break;assert.notEqual(i,1999);}
  const prepareReference=compute.prepareStorageReferenceBatch;
  let release,started,entered=false;const gate=new Promise(resolve=>{release=resolve;}),preparing=new Promise(resolve=>{started=resolve;});
  compute.prepareStorageReferenceBatch=async limit=>{const batch=await prepareReference(limit);entered=true;started();await gate;return batch;};
  let inFlight,outcome;
  for(let i=0;i<4;i++){
    inFlight=f.store.maintainStorageLifecycleQuantum(8);outcome=inFlight.then(()=>null,error=>error);
    await Promise.race([preparing,outcome]);if(entered)break;assert.equal(await outcome,null);
  }
  assert.equal(entered,true);assert.equal(f.store.maintainStorageLifecycleQuantum(8),inFlight,'overlapping ticks share the same quantum');
  let reopened=false;const reopening=f.reopen().then(()=>{reopened=true;});
  await new Promise(resolve=>setImmediate(resolve));const waited=!reopened;release();
  const error=await outcome;await reopening;
  assert.equal(waited,true,'closing must wait for the already admitted readonly/Writer quantum');assert.equal(error,null);
  f.store.setMaintenanceCompute(compute);f.store.beginContentPreparationRecovery();
  const restartedOrphan=f.store.putContent('orphan created by the replacement Writer');
  for(let i=0;i<2000;i++){const result=await f.store.maintainStorageLifecycleQuantum(8);if(!result.pending)break;assert.notEqual(i,1999);}
  assert.equal(f.store.rows('SELECT 1 FROM contents WHERE id=?',[restartedOrphan]).length,0);
  const changes=f.store.rows('SELECT total_changes() AS n')[0].n;
  for(let i=0;i<9;i++)assert.equal((await f.store.maintainStorageLifecycleQuantum(8)).pending,false);
  assert.equal(f.store.rows('SELECT total_changes() AS n')[0].n,changes);
});
test('the real Runtime Writer wires lifecycle computation while retaining a foreground write', async t => {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'solomap-lifecycle-actor-'));
  const bootstrap=new UnifiedDataStore(root),databaseId=bootstrap.databaseId;
  const ids=Array.from({length:5},(_,i)=>bootstrap.putContent(`Actor orphan ${i}`));
  bootstrap.queueStorageCleanupContents(ids);bootstrap.beginContentPreparationRecovery();bootstrap.activateStorageContentLifecycle();bootstrap.close();
  const {RuntimeDataExecutionDomains}=require('../out/runtimeDataExecutionDomains.js');
  const domains=await RuntimeDataExecutionDomains.start({root,databaseId});
  t.after(async()=>{await domains.close();cleanupCreated(root);});
  const reader=UnifiedDataStore.openReadOnly(root);t.after(()=>reader.close());
  let retained;
  for(let i=0;i<1000;i++){
    const maintenance=domains.dispatch({operation:'maintain_database_storage',input:{phase:'lifecycle',automatic:true,limit:8}});
    if(i===0)retained=await domains.dispatch({operation:'write',input:{kind:'memory',action:'create',scope:null,idempotencyKey:'lifecycle-foreground-write',data:{category:'inbox',title:'foreground result',status:'captured',content:'完整前台结果🌿'}}});
    const result=await maintenance;if(!result.pending)break;assert.notEqual(i,999);
  }
  for(const id of ids)assert.equal(reader.rows('SELECT 1 FROM contents WHERE id=?',[id]).length,0);
  assert.equal(reader.rows('SELECT 1 FROM database_storage_cleanup_candidates').length,0);
  assert.equal(reader.read(retained.objectId,1).data.content,'完整前台结果🌿');
});
function canonicalJson(value) {
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, child]) => JSON.stringify(key) + ':' + canonicalJson(child)).join(',') + '}';
  return JSON.stringify(value);
}
test('new archives retain inline receipts and schema 74 archives normalize only the added nullable column', async t => {
  const f = await fixture(t), result = await f.store.appendRunLog(f.run.projectId, f.input);
  const archive = path.join(f.base, 'new-archive.json');
  await f.store.exportProject({ root: f.project, destination: archive, idempotencyKey: 'export' });
  const envelope = JSON.parse(fs.readFileSync(archive, 'utf8'));
  assert.ok(!envelope.archive.tables.some(table => table.name.startsWith('content_lifecycle_')));
  const exported = envelope.archive.tables.find(table => table.name === 'requests').rows.find(row => row.idempotency_key === 'log-0');
  assert.deepEqual(JSON.parse(exported.result_inline_json), result);
  const target = new UnifiedDataStore(path.join(f.base, 'target'));
  t.after(() => target.close());
  await target.importProject({ source: archive, root: path.join(f.base, 'imported'), idempotencyKey: 'import' });
  assert.deepEqual(JSON.parse(target.rows("SELECT result_inline_json FROM requests WHERE idempotency_key='log-0'")[0].result_inline_json), result);
  // A genuinely old archive has external results, not inline values with the new column hidden.
  const externalId = f.store.putContent(JSON.stringify(result), 'application/json');
  f.store.db.run('UPDATE requests SET result_inline_json=NULL,result_content_id=? WHERE id=?', [externalId, result.requestId]);
  const externalArchive = path.join(f.base, 'external-archive.json');
  await f.store.exportProject({ root: f.project, destination: externalArchive, idempotencyKey: 'export-external' });
  const old = JSON.parse(fs.readFileSync(externalArchive, 'utf8')); old.archive.sourceSchemaVersion = 74;
  old.archive.tables.find(table => table.name === 'requests').rows.forEach(row => { delete row.result_inline_json; });
  old.sha256 = crypto.createHash('sha256').update(canonicalJson(old.archive)).digest('hex');
  const oldArchive = path.join(f.base, 'old-archive.json'); fs.writeFileSync(oldArchive, canonicalJson(old));
  const oldTarget = new UnifiedDataStore(path.join(f.base, 'old-target')); t.after(() => oldTarget.close());
  oldTarget.write({ action: 'create', kind: 'memory', scope: null, idempotencyKey: 'existing-event', data: { title: 'before import', category: 'inbox', status: 'captured', content: 'existing' } });
  await oldTarget.importProject({ source: oldArchive, root: path.join(f.base, 'old-imported'), idempotencyKey: 'old-import' });
  const request = oldTarget.rows("SELECT * FROM requests WHERE idempotency_key='log-0'")[0];
  assert.equal(request.result_inline_json, null); assert.deepEqual(JSON.parse(oldTarget.content(request.result_content_id).toString()), result);
  assert.notEqual(request.committed_sequence, result.committedSequence);
  for (let i = 0; i < 200; i++) { const plan = oldTarget.prepareStorageColdBatch(8); if (!plan.pending) break; oldTarget.commitStorageColdBatch(plan); }
  const migrated = oldTarget.rows("SELECT * FROM requests WHERE idempotency_key='log-0'")[0];
  assert.equal(migrated.result_content_id, null); assert.deepEqual(JSON.parse(migrated.result_inline_json), result);
});

test('pooled receipts appearing behind the event cursor are still converted', async t => {
  const f = await fixture(t), result = await f.store.appendRunLog(f.run.projectId, f.input);
  for (let i = 0; i < 100; i++) { const plan = f.store.prepareStorageColdBatch(8); if (!plan.pending) break; f.store.commitStorageColdBatch(plan); }
  const externalId = f.store.putContent(JSON.stringify(result), 'application/json');
  // Old imports/recovered records can appear below a persisted high sequence cursor.
  f.store.db.run('UPDATE requests SET result_inline_json=NULL,result_content_id=? WHERE id=?', [externalId, result.requestId]);
  for (let i = 0; i < 100; i++) { const plan = f.store.prepareStorageColdBatch(8); if (!plan.pending) break; f.store.commitStorageColdBatch(plan); }
  assert.equal(f.store.rows('SELECT result_content_id FROM requests WHERE id=?', [result.requestId])[0].result_content_id, null);
  assert.deepEqual(await f.store.appendRunLog(f.run.projectId, f.input), result);
});
test('a reader crossing cold conversion never combines old encoding with new payload', async t => {
  const f = await fixture(t), original = Buffer.from(JSON.stringify({ text: '并发分页🌿'.repeat(300) }));
  const id = f.store.putContent(original, 'application/json');
  const reader = UnifiedDataStore.openReadOnly(f.root); t.after(() => reader.close());
  const metadata = reader.rows('SELECT sha256,byte_length,stored_byte_length,encoding,chunk_index_json FROM contents WHERE id=?', [id])[0];
  assert.equal(metadata.encoding, 'utf8');
  for (let i = 0; i < 100; i++) { const plan = f.store.prepareStorageColdBatch(8); if (!plan.pending) break; f.store.commitStorageColdBatch(plan); }
  assert.equal(f.store.rows('SELECT encoding FROM contents WHERE id=?', [id])[0].encoding, 'gzip:utf8');
  assert.deepEqual(reader.contentRange(id, metadata, 7, original.length - 7), original.subarray(7, original.length - 7));
  assert.deepEqual(reader.readTransaction(() => reader.content(id)), original, 'nested content reads must reuse the caller snapshot');
});
test('the public paged reader keeps its snapshot when the Writer recodes the body mid-read', async t => {
  const f = await fixture(t);
  const asset = f.store.write({ kind: 'asset', action: 'create', scope: f.run.projectId, idempotencyKey: 'paged-asset', data: { name: 'history.json', origin: 'fixture', content: { text: '分页原文🌿'.repeat(300) } } });
  const id = f.store.readMetadata(asset.objectId).data.content_id, original = f.store.content(id);
  let plan;
  for (let i = 0; i < 100; i++) { plan = f.store.prepareStorageColdBatch(64); if (plan.contents.some(row => row.id === id)) break; assert.ok(plan.pending); f.store.commitStorageColdBatch(plan); }
  assert.ok(plan.contents.some(row => row.id === id));
  const reader = UnifiedDataStore.openReadOnly(f.root); t.after(() => reader.close());
  const readRows = reader.rows.bind(reader); let crossed = false;
  // Deterministic scheduling boundary; both connections still execute real SQLite reads/writes.
  reader.rows = (sql, values) => {
    const rows = readRows(sql, values);
    if (!crossed && values?.[0] === id && rows[0]?.encoding === 'utf8') { crossed = true; f.store.commitStorageColdBatch(plan); }
    return rows;
  };
  const page = reader.readPage({ ref: asset.objectId, field: 'content', limit: 256 });
  assert.equal(crossed, true); assert.deepEqual(Buffer.from(page.data, 'base64'), original.subarray(0, 256));
  assert.equal(f.store.rows('SELECT encoding FROM contents WHERE id=?', [id])[0].encoding, 'gzip:utf8');
});
test('one damaged retained body is preserved and does not block other cold work or grow on idle retries', async t => {
  const f = await fixture(t);
  const original = Buffer.from(JSON.stringify({ text: '保留损坏证据🌿'.repeat(300) }));
  const bad = f.store.putContent(original, 'application/json');
  const corrupt = Buffer.alloc(original.length, 120);
  f.store.db.run('UPDATE contents SET data=? WHERE id=?', [corrupt, bad]);
  const goodBytes = Buffer.from(JSON.stringify({ text: '其他历史正常退出🌿'.repeat(300) }));
  const good = f.store.putContent(goodBytes, 'application/json');
  assert.doesNotThrow(() => {
    for (let i = 0; i < 200; i++) { const plan = f.store.prepareStorageColdBatch(8); if (!plan.pending) break; f.store.commitStorageColdBatch(plan); }
  });
  assert.equal(f.store.rows('SELECT encoding FROM contents WHERE id=?', [good])[0].encoding, 'gzip:utf8');
  assert.equal(f.store.rows('SELECT error FROM content_lifecycle_faults WHERE content_id=?', [bad])[0].error, 'content_integrity_error');
  assert.deepEqual(Buffer.from(f.store.rows('SELECT data FROM contents WHERE id=?', [bad])[0].data), corrupt);
  const before = f.store.rows('SELECT total_changes() AS n')[0].n;
  for (let i = 0; i < 25; i++) { const plan = f.store.prepareStorageColdBatch(8); assert.equal(plan.pending, false); f.store.commitStorageColdBatch(plan); }
  assert.equal(f.store.rows('SELECT total_changes() AS n')[0].n, before);
  assert.equal(f.store.putContent(original, 'application/json'), bad);
  for (let i = 0; i < 200; i++) { const plan = f.store.prepareStorageColdBatch(8); if (!plan.pending) break; f.store.commitStorageColdBatch(plan); }
  assert.deepEqual(f.store.content(bad), original);
  assert.equal(f.store.rows('SELECT content_id FROM content_lifecycle_faults WHERE content_id=?', [bad]).length, 0);
});
test('a late fault observation cannot quarantine a body repaired before its commit', async t => {
  const f = await fixture(t), original = Buffer.from(JSON.stringify({ text: '迟到修复🌿'.repeat(350) }));
  const id = f.store.putContent(original, 'application/json'); f.store.db.run('UPDATE contents SET data=? WHERE id=?', [Buffer.alloc(original.length, 120), id]);
  let stale;
  for (let i = 0; i < 200; i++) { const plan = f.store.prepareStorageColdBatch(8); if (plan.faults.some(fault => fault.id === id)) { stale = plan; break; } assert.ok(plan.pending); f.store.commitStorageColdBatch(plan); }
  assert.ok(stale); assert.equal(f.store.putContent(original, 'application/json'), id);
  f.store.commitStorageColdBatch(stale);
  assert.equal(f.store.rows('SELECT content_id FROM content_lifecycle_faults WHERE content_id=?', [id]).length, 0);
  for (let i = 0; i < 200; i++) { const plan = f.store.prepareStorageColdBatch(8); if (!plan.pending) break; f.store.commitStorageColdBatch(plan); }
  assert.deepEqual(f.store.content(id), original);
  assert.equal(f.store.rows('SELECT encoding FROM contents WHERE id=?', [id])[0].encoding, 'gzip:utf8');
});

test('cold maintenance compresses retained small terminal logs without changing reconnect offsets', async t => {
  const f=await fixture(t), bytes=Buffer.from('消息 abcdefg\n'.repeat(220));
  const input={...f.input,bytes:bytes.toString('base64')};
  const result=await f.store.appendRunLog(f.run.projectId,input);
  const id=f.store.rows("SELECT content_id FROM log_chunks WHERE run_id=? AND stream='stdout'",[f.run.runId])[0].content_id;
  f.store.db.run("UPDATE contents SET encoding='binary',data=?,stored_byte_length=? WHERE id=?",[bytes,bytes.length,id]);
  f.store.db.run('UPDATE content_lifecycle_progress SET content_cursor=(SELECT MAX(rowid) FROM contents)');
  for(let i=0;i<100;i++){
    const batch=f.store.prepareStorageColdBatch(32);
    if(!batch.pending) break;
    f.store.commitStorageColdBatch(batch);
  }
  assert.ok(f.store.rows('SELECT stored_byte_length FROM contents WHERE id=?',[id])[0].stored_byte_length < bytes.length/2);
  await f.reopen();
  assert.deepEqual(await f.store.appendRunLog(f.run.projectId,input),result);
  const tail=f.store.readRunLog(f.run.projectId,{executionLogId:1,stream:'output',offset:37});
  assert.deepEqual(Buffer.from(tail.bytes,'base64'),bytes.subarray(37));
});

test('cold maintenance expires only dated diagnostics outside each retention window', async t => {
  const {store}=await fixture(t);
  const day=86400000;
  for(const [scope,kind,age] of [['recent','operation',2],['expired','operation',8],['investigate','error',20],['old','error',31],['unknown','operation',null]]) {
    store.appendDiagnosticEvent({kind,scope,occurredAt:age===null?'unknown':new Date(Date.now()-age*day).toISOString(),payload:{},idempotencyKey:scope});
  }
  for(let i=0;i<100;i++){
    const batch=store.prepareStorageColdBatch(32);
    if(!batch.pending) break;
    store.commitStorageColdBatch(batch);
  }
  assert.deepEqual(store.readDiagnosticEvents().items.map(item=>item.scope).sort(),['investigate','recent','unknown']);
});

test('a window of recent diagnostics cannot strand an older late import', async t => {
  const {store}=await fixture(t);
  const now = new Date().toISOString();
  for(let i=0;i<40;i++) store.appendDiagnosticEvent({kind:'operation',occurredAt:now,scope:'live',payload:{i},idempotencyKey:'live-'+i});
  store.appendDiagnosticEvent({kind:'operation',occurredAt:'2020-01-01T00:00:00.000Z',scope:'imported',payload:{},idempotencyKey:'late-import'});
  for(let i=0;i<5;i++) store.commitStorageColdBatch(store.prepareStorageColdBatch());
  assert.equal(store.readDiagnosticEvents().items.length,40);
  assert.ok(store.readDiagnosticEvents().items.every(item=>item.scope==='live'));
});

test('repeated log references do not multiply cold scan work across restarts',async t=>{
  const f=await fixture(t);
  const bytes=Buffer.from('repeatable terminal output\n'.repeat(70));
  await f.store.appendRunLog(f.run.projectId,{...f.input,bytes:bytes.toString('base64')});
  const id=f.store.rows("SELECT content_id FROM log_chunks WHERE run_id=? AND stream='stdout'",[f.run.runId])[0].content_id;
  f.store.db.run("UPDATE contents SET encoding='binary',data=?,stored_byte_length=? WHERE id=?",[bytes,bytes.length,id]);
  f.store.db.run(`WITH RECURSIVE n(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM n WHERE x<20000)
    INSERT INTO log_chunks SELECT ?, 'repeated', x, ?, 1, (x-1)*? FROM n`,[f.run.runId,id,bytes.length]);
  f.store.db.run('UPDATE content_lifecycle_progress SET content_cursor=(SELECT MAX(rowid) FROM contents),receipt_cursor=(SELECT MAX(sequence) FROM events)');
  for(let n=0;n<6;n++){
    const plan=f.store.prepareStorageColdBatch(64);
    if(!plan.pending)break;
    f.store.commitStorageColdBatch(plan);
    if(!n)await f.reopen();
  }
  assert.equal(f.store.prepareStorageColdBatch(64).pending,false);
  assert.deepEqual(f.store.content(id),bytes);
  assert.equal(f.store.rows('SELECT encoding FROM contents WHERE id=?',[id])[0].encoding,'gzip:binary');
});

test('upgrade scan crosses empty physical windows once and leaves new logs on the normal path',async t=>{
  const f=await fixture(t), old=Buffer.alloc(1200,65), fresh=crypto.randomBytes(1200);
  await f.store.appendRunLog(f.run.projectId,{...f.input,bytes:old.toString('base64')});
  const id=f.store.rows("SELECT content_id FROM log_chunks WHERE stream='stdout'")[0].content_id;
  f.store.db.run("UPDATE contents SET rowid=10001,encoding='binary',data=?,stored_byte_length=? WHERE id=?",[old,old.length,id]);
  f.store.db.run('UPDATE content_lifecycle_progress SET content_cursor=10001');
  const first=f.store.prepareStorageColdBatch(64);
  assert.equal(first.logCursor,4096);
  f.store.commitStorageColdBatch(first);
  await f.reopen();
  await f.store.appendRunLog(f.run.projectId,{...f.input,idempotencyKey:'next',offset:old.length,sequence:1,bytes:fresh.toString('base64')});
  const freshId=f.store.rows("SELECT content_id FROM log_chunks WHERE stream='stdout' AND sequence=1")[0].content_id;
  let visits=0,done=false;
  const read=f.store.content.bind(f.store);
  f.store.content=key=>{if(key===freshId)visits++;return read(key);};
  for(let i=0;i<12;i++){
    const plan=f.store.prepareStorageColdBatch(64);
    if(!plan.pending){done=true;break;}
    f.store.commitStorageColdBatch(plan);
  }
  assert.ok(done);
  assert.equal(visits,1);
  assert.equal(f.store.rows('SELECT encoding FROM contents WHERE id=?',[id])[0].encoding,'gzip:binary');
  assert.deepEqual(read(freshId),fresh);
});

test('new log references to previously visited binary content are picked up after restart',async t=>{
  const f=await fixture(t),bytes=Buffer.alloc(1800,42);
  const id=f.store.putContent(bytes,'application/octet-stream','binary');
  f.store.db.run('UPDATE content_lifecycle_progress SET content_cursor=(SELECT MAX(rowid) FROM contents)');
  const drain=()=>{
    for(let i=0;i<20;i++){
      const plan=f.store.prepareStorageColdBatch(64);
      if(!plan.pending)return;
      f.store.commitStorageColdBatch(plan);
    }
    assert.fail('cold scan did not settle');
  };
  drain();
  assert.equal(f.store.rows('SELECT encoding FROM contents WHERE id=?',[id])[0].encoding,'binary');
  await f.reopen();
  f.store.db.run("INSERT INTO log_chunks VALUES(?, 'late', 0, ?, 1, 0)",[f.run.runId,id]);
  drain();
  assert.equal(f.store.rows('SELECT encoding FROM contents WHERE id=?',[id])[0].encoding,'gzip:binary');
  assert.deepEqual(f.store.content(id),bytes);
});

test('lossless compression does not create reference debt or erase outstanding checks',async t=>{
  const f=await fixture(t),store=f.store;
  const ids=Array.from({length:40},(_,i)=>store.putContent(Buffer.from(JSON.stringify({i,text:'test'.repeat(400)})),'application/octet-stream','binary')).sort();
  for(const [index,id] of ids.entries()){
    store.db.run("INSERT INTO log_chunks VALUES(?, 'old', ?, ?, 1, ?)",[f.run.runId,index,id,index*2000]);
    store.db.run('DELETE FROM content_lifecycle_reference_pending WHERE content_id=?',[id]);
    store.db.run('DELETE FROM content_lifecycle_reference_unpublished WHERE content_id=?',[id]);
  }
  store.db.run("UPDATE content_lifecycle_reference_progress SET cursor=?,upper_id=?",[ids[19],ids.at(-1)]);
  store.db.run('UPDATE contents SET data=data WHERE id=?',[ids[12]]);
  const before=store.rows('SELECT count(*) n FROM content_lifecycle_reference_pending')[0].n;
  for(let i=0;i<12;i++){
    const batch=store.prepareStorageColdBatch(64);
    if(!batch.pending)break;
    store.commitStorageColdBatch(batch);
  }
  assert.equal(ids.filter(id=>store.rows('SELECT encoding FROM contents WHERE id=?',[id])[0].encoding==='gzip:binary').length,40);
  assert.equal(store.rows('SELECT count(*) n FROM content_lifecycle_reference_pending')[0].n,before);
  assert.equal(store.rows('SELECT ready FROM content_lifecycle_reference_pending WHERE content_id=?',[ids[12]])[0].ready,0);
  assert.equal(store.rows('SELECT cursor FROM content_lifecycle_reference_progress')[0].cursor,ids[19]);
});

test('interactive stdout shares one physical prefix with output across restart, stderr and retries',async t=>{
  const f=await fixture(t), id=f.run.projectId;
  const append=(stream,sequence,offset,value)=>f.store.appendRunLog(id,{...f.input,compactOutput:true,stream,sequence,offset,bytes:Buffer.from(value).toString('base64'),idempotencyKey:stream+sequence});
  const read=(stream,offset=0,limit=1024)=>Buffer.from(f.store.readRunLog(id,{executionLogId:1,stream,offset,limit}).bytes,'base64').toString();
  const receipt=await append('stdout',0,0,'abc');
  await append('stdout',1,3,'def');
  assert.equal(read('output'),'abcdef');
  assert.equal(f.store.rows('SELECT count(*) n FROM log_chunks')[0].n,2);
  await f.reopen();
  assert.deepEqual(await append('stdout',0,0,'abc'),receipt);
  assert.deepEqual(f.store.readRunLogHead(id,1,'output'),{nextSequence:2,totalBytes:6});
  await append('stderr',0,0,'!!');
  await append('stdout',2,6,'xyz');
  assert.equal(read('output'),'abcdef!!xyz');
  assert.equal(read('output',4,5),'ef!!x');
  assert.equal(read('stdout'),'abcdefxyz');
  assert.equal(read('stderr'),'!!');
  assert.deepEqual(f.store.readRunLogHead(id,1,'output'),{nextSequence:4,totalBytes:11});
});

test('short retained PTY frames compress even after the previous cold pass',async t=>{
  const f=await fixture(t),bytes=Buffer.from('\x1b[?25l\x1b[0m'.repeat(25));
  await f.store.appendRunLog(f.run.projectId,{...f.input,bytes:bytes.toString('base64')});
  const id=f.store.rows("SELECT content_id FROM log_chunks WHERE stream='stdout'")[0].content_id;
  f.store.db.run("UPDATE contents SET encoding='binary',data=?,stored_byte_length=? WHERE id=?",[bytes,bytes.length,id]);
  f.store.db.run('UPDATE content_lifecycle_progress SET content_cursor=(SELECT MAX(rowid) FROM contents)');
  for(let i=0;i<50;i++){
    const batch=f.store.prepareStorageColdBatch(64);
    if(!batch.pending)break;
    f.store.commitStorageColdBatch(batch);
  }
  assert.ok(f.store.rows('SELECT stored_byte_length n FROM contents WHERE id=?',[id])[0].n<100);
  assert.deepEqual(f.store.content(id),bytes);
});

test('GC batches duplicate inline receipts and rechecks references inside the commit',async t=>{
  const f=await fixture(t),s=f.store,ids=[],receipts=[];
  s.beginContentPreparationRecovery();
  for(let i=0;i<10;i++){
    const result=await s.appendRunLog(f.run.projectId,{...f.input,sequence:i,offset:i,bytes:'YQ==',idempotencyKey:'gc-'+i});
    receipts.push(result);
    ids.push(s.putContent(s.rows('SELECT result_inline_json FROM requests WHERE id=?',[result.requestId])[0].result_inline_json,'application/json'));
  }
  s.queueStorageCleanupContents(ids);
  for(let i=0;i<100;i++){const batch=s.prepareStorageReferenceBatch(128);if(!batch.pending)break;s.commitStorageReferenceBatch(batch);}
  s.activateStorageContentLifecycle();
  let peak=0,protectedId;
  for(let i=0;i<120;i++){
    const batch=s.prepareStorageGcBatch(64);
    if(!batch.pending)break;
    if(!protectedId && batch.candidates?.filter(x=>ids.includes(x.id)).length>=3){
      protectedId=batch.candidates.find(x=>ids.includes(x.id)).id;
      s.db.run("INSERT INTO log_chunks VALUES(?, 'retained', 0, ?, 1, 0)",[f.run.runId,protectedId]);
    }
    peak=Math.max(peak,s.commitStorageGcBatch(batch).deletedContents);
  }
  assert.ok(peak>1,'max receipts per commit '+peak);
  assert.deepEqual(ids.filter(id=>s.rows('SELECT 1 FROM contents WHERE id=?',[id]).length),[protectedId]);
  assert.deepEqual(await s.appendRunLog(f.run.projectId,{...f.input,bytes:'YQ==',idempotencyKey:'gc-0'}),receipts[0]);
});

test('retire only expired technical detail, retaining conflict evidence, active work and exact mixed replay',async t=>{
  const f=await fixture(t), s=f.store, id=f.run.projectId,day=86400000;
  const jobs=[];
  for(const [status,age] of [['completed_with_conflicts',31],['running',45],['completed',2],['completed',40]]){
    const job=s.enqueueMemoryMigration({sourceRoot:f.project+age},'old-job-'+age);
    s.updateMigrationJob(job.jobId,status,{retainedFiles:['a','b'],conflicts:[{source:'a',error:'changed'}],imported:7});
    s.db.run('UPDATE migration_jobs SET updated_at=? WHERE id=?',[Date.now()-age*day,job.jobId]);
    jobs.push(job.jobId);
  }
  const append=(stream,sequence,value)=>s.appendRunLog(id,{...f.input,stream,sequence,offset:sequence,bytes:Buffer.from(value).toString('base64'),idempotencyKey:stream+sequence});
  await append('stdout',0,'a');await append('stdout',1,'b');await append('stderr',0,'!');await append('stdout',2,'c');
  const count=()=>s.rows("SELECT count(*) n FROM log_chunks WHERE stream='output'")[0].n;
  const signature=s.checkpointLogSignature(f.run.runId,'output',3);
  s.db.run("UPDATE runs SET status='Processed',finished_at=? WHERE id=?",[Date.now()-8*day,f.run.runId]);
  s.db.run('UPDATE log_chunks SET recorded_at=?',[Date.now()-8*day]);
  s.db.run('UPDATE run_control SET recovery_needed=0,delivery_pending=0,process_pid=NULL,child_pid=NULL');
  for(let i=0;i<100;i++){
    const batch=s.prepareStorageColdBatch(32);
    if(!batch.pending)break;
    s.commitStorageColdBatch(batch);
  }
  assert.equal(count(),2);
  const select=s.rows.bind(s),plans=[];
  s.rows=(sql,args)=>{
    if(sql.includes('l.byte_offset') && sql.includes('ORDER BY l.sequence'))plans.push(select('EXPLAIN QUERY PLAN '+sql,args).map(row=>row.detail).join(' '));
    return select(sql,args);
  };
  assert.equal(s.checkpointLogSignature(f.run.runId,'output',3),signature);
  assert.ok(plans.length);
  for(const plan of plans)assert.doesNotMatch(plan,/TEMP B-TREE/);
  assert.equal(Buffer.from(s.readRunLog(id,{executionLogId:1,stream:'output'}).bytes,'base64').toString(),'ab!c');
  const progress=jobs.map(j=>s.readMigrationJob(j).progress);
  assert.deepEqual(progress[0],{retainedFileCount:2,conflicts:[{source:'a',error:'changed'}],imported:7});
  assert.deepEqual(progress[1].retainedFiles,['a','b']);
  assert.deepEqual(progress[2].retainedFiles,['a','b']);
  assert.equal(progress[3].retainedFileCount,2);
  assert.equal(s.migrationJobSummaries().find(j=>j.jobId===jobs[0]).progress.retainedFileCount,2);
  assert.deepEqual(s.rows('PRAGMA foreign_key_check'),[]);
});

test('a resumed run and a retried migration veto expiry even after preparation',async t=>{
  const f=await fixture(t),s=f.store;
  const old=Date.now()-40*86400000;
  const job=s.enqueueMemoryMigration({sourceRoot:f.project},'retry-expiry');
  s.updateMigrationJob(job.jobId,'completed',{retainedFiles:['before']});
  s.db.run('UPDATE migration_jobs SET updated_at=? WHERE id=?',[old,job.jobId]);
  await s.appendRunLog(f.run.projectId,f.input);
  s.db.run("UPDATE runs SET status='Processed',finished_at=? WHERE id=?",[old,f.run.runId]);
  s.db.run('UPDATE log_chunks SET recorded_at=?',[old]);
  s.db.run('UPDATE run_control SET recovery_needed=0,delivery_pending=0,process_pid=NULL,child_pid=NULL');
  s.db.run("UPDATE project_journal_entries SET status='Completed',output='完整结果'");
  const plan=s.prepareStorageColdBatch(8);
  assert.ok(plan.retention.expire && plan.retention.migration);
  s.db.run('UPDATE run_control SET recovery_needed=1');
  s.updateMigrationJob(job.jobId,'running',{retainedFiles:['current']});
  s.commitStorageColdBatch(plan);
  assert.equal(s.rows("SELECT count(*) n FROM log_chunks WHERE stream='output'")[0].n,1);
  assert.deepEqual(s.readMigrationJob(job.jobId).progress.retainedFiles,['current']);
});

test('tail reconnect uses an ordered seek on the shared prefix, without sorting older frames',async t=>{
  const f=await fixture(t),s=f.store,id=f.run.projectId;
  await s.appendRunLog(id,{...f.input,compactOutput:true,bytes:'YQ=='});
  const content=s.rows("SELECT content_id FROM log_chunks WHERE stream='stdout'")[0].content_id;
  s.db.run(`WITH RECURSIVE n(i) AS(VALUES(1) UNION ALL SELECT i+1 FROM n WHERE i<10000)
    INSERT INTO log_chunks SELECT ?, 'stdout', i, ?, 1, i FROM n`,[f.run.runId,content]);
  const rows=s.rows.bind(s),plans=[];
  s.rows=(sql,args)=>{
    if(/byte_offset\s*<=\s*\?/.test(sql))plans.push(rows('EXPLAIN QUERY PLAN '+sql,args).map(r=>r.detail).join(' '));
    return rows(sql,args);
  };
  const tail=s.readRunLog(id,{executionLogId:1,stream:'output',offset:9998,limit:3});
  assert.equal(tail.bytes,'YWFh');
  assert.equal(tail.totalBytes,10001);
  assert.ok(plans.length);
  for(const plan of plans){assert.match(plan,/log_chunks_order/);assert.doesNotMatch(plan,/TEMP B-TREE/);}
});

test('project export and restore preserve compact output bytes as well as log receipts',async t=>{
  const f=await fixture(t),source=path.join(f.base,'compact-archive.json');
  const input={...f.input,compactOutput:true};
  const first=await f.store.appendRunLog(f.run.projectId,input);
  await f.store.appendRunLog(f.run.projectId,{...input,stream:'stderr',bytes:'IQ==',idempotencyKey:'err'});
  await f.store.exportProject({root:f.project,destination:source,idempotencyKey:'export-prefix'});
  const target=new UnifiedDataStore(path.join(f.base,'restored'));
  try{
    await target.importProject({source,root:path.join(f.base,'imported'),idempotencyKey:'restore-prefix'});
    const run=target.rows('SELECT project_id,execution_log_id FROM run_control')[0];
    const read=stream=>Buffer.from(target.readRunLog(run.project_id,{executionLogId:run.execution_log_id,stream}).bytes,'base64').toString();
    assert.equal(read('stdout'),'原文🌿\n');
    assert.equal(read('output'),'原文🌿\n!');
    assert.deepEqual(JSON.parse(target.rows("SELECT result_inline_json FROM requests WHERE idempotency_key='log-0'")[0].result_inline_json),first);
    assert.deepEqual(target.rows('PRAGMA foreign_key_check'),[]);
  } finally { target.close(); }
});

test('session-close allows old mirrors with dead PID markers to retire without creating GC work',async t=>{
  const f=await fixture(t),s=f.store,{run}=f;
  const base={executionLogId:1,generation:run.generation,proof:run.proof};
  await s.appendRunLog(run.projectId,f.input);
  const completed=await s.checkpointRun(run.projectId,{...base,action:'complete',outcome:'partial',summary:'已保存',expectedRevision:run.revision,expectedTurnId:run.turnId,idempotencyKey:'end'});
  await s.checkpointRun(run.projectId,{...base,action:'session-close',exitCode:0,expectedRevision:completed.revision,expectedTurnId:completed.turnId,idempotencyKey:'closed'});
  const old=Date.now()-8*86400000;
  s.db.run('UPDATE runs SET finished_at=?',[old]);
  s.db.run("UPDATE run_control SET process_pid=2147483646,process_birth='proc:101',child_pid=2147483645,child_birth='proc:102'");
  s.db.run('UPDATE log_chunks SET recorded_at=?',[old]);
  s.beginContentPreparationRecovery();
  s.activateStorageContentLifecycle();
  const body=s.rows("SELECT content_id FROM log_chunks WHERE stream='stdout'")[0].content_id;
  const pending=()=>s.rows("SELECT 1 FROM content_lifecycle_gc_pending WHERE content_id=?",[body]).length;
  assert.equal(pending(),0);
  const batch=s.prepareStorageColdBatch(8);
  s.commitStorageColdBatch(batch);
  assert.equal(s.rows("SELECT 1 FROM log_chunks WHERE stream='output'").length,0);
  assert.equal(pending(),0);
  assert.equal(s.readRunLog(run.projectId,{executionLogId:1,stream:'output'}).bytes,f.input.bytes);
});

test('removing the mirror at the physical tail leaves no GC debt and permits rowid reuse',async t=>{
  const f=await fixture(t),s=f.store,old=Date.now()-8*86400000;
  const id=s.putContent(Buffer.alloc(2000,65),'application/octet-stream','binary');
  await s.appendRunLog(f.run.projectId,f.input);
  const body=s.rows("SELECT content_id FROM log_chunks WHERE stream='stdout'")[0].content_id;
  s.db.run("UPDATE runs SET status='Processed',finished_at=?",[old]);
  s.db.run('UPDATE run_control SET recovery_needed=0,delivery_pending=0,process_pid=NULL,child_pid=NULL');
  s.db.run('UPDATE log_chunks SET recorded_at=?',[old]);
  s.db.run('UPDATE content_lifecycle_progress SET content_cursor=(SELECT MAX(rowid) FROM contents)');
  s.beginContentPreparationRecovery();s.activateStorageContentLifecycle();
  const drain=()=>{
    for(let i=0;i<50;i++){
      const batch=s.prepareStorageColdBatch(64);
      if(!batch.pending)return;
      s.commitStorageColdBatch(batch);
    }
    assert.fail('retention did not settle');
  };
  drain();
  assert.equal(s.rows("SELECT 1 FROM log_chunks WHERE stream='output'").length,0);
  const queued=s.rows('SELECT 1 FROM content_lifecycle_gc_pending WHERE content_id=?',[body]).length;
  s.db.run("INSERT INTO log_chunks VALUES(?, 'late', 0, ?, 1, 0)",[f.run.runId,id]);
  drain();
  assert.deepEqual([queued,s.rows('SELECT encoding FROM contents WHERE id=?',[id])[0].encoding],[0,'gzip:binary']);
  s.db.run("DELETE FROM log_chunks WHERE stream='stdout'");
  assert.equal(s.rows('SELECT 1 FROM content_lifecycle_gc_pending WHERE content_id=?',[body]).length,1);
});

for(const status of ['Processed','Failed','Stopped','Session Closed'])test('terminal replay expires after 30 days with durable results and resume offsets: '+status,async t=>{
  const f=await fixture(t),s=f.store,id=f.run.projectId;
  const {RunLifecycleClient,runStatusReference}=require('../out/runLifecycleClient.js');
  const ops=f.ops;
  const client=new RunLifecycleClient((operation,input)=>ops({operation,input}));
  const ref=runStatusReference(f.project,1);
  const input={...f.input,compactOutput:true,bytes:Buffer.from('raw PTY').toString('base64')};
  const receipt=await s.appendRunLog(id,input);
  await s.appendRunLog(id,{...input,stream:'stderr',bytes:'IQ==',idempotencyKey:'warning'});
  await s.appendRunLog(id,{...input,stream:'native:codex',bytes:'e30=',idempotencyKey:'native'});
  const old=Date.now()-31*86400000;
  s.db.run('UPDATE runs SET status=?,finished_at=?',[status,old]);
  s.db.run('UPDATE run_control SET recovery_needed=0,delivery_pending=0,process_pid=NULL,child_pid=NULL');
  s.db.run('UPDATE log_chunks SET recorded_at=?',[old]);
  s.db.run("UPDATE project_journal_entries SET status='Completed',output='任务成果'");
  const snap=await client.readStatus(ref);
  const before=s.readRunLogHead(id,1,'output');
  assert.equal(before.totalBytes,8);
  for(let n=0;n<32;n++){
    const page=s.prepareStorageColdBatch(1);
    if(!page.pending)break;
    s.commitStorageColdBatch(page);
    if(n===0)assert.equal(s.readRunLog(id,{executionLogId:1,stream:'output'}).bytes,'');
  }
  assert.equal(s.rows("SELECT 1 FROM log_chunks WHERE stream IN ('output','stdout','stderr')").length,0);
  assert.equal(s.readRunLog(id,{executionLogId:1,stream:'native:codex'}).bytes,'e30=');
  assert.equal((await client.readLog(ref,'output',snap)).toString(),'任务成果');
  assert.equal((await client.readLogTail(ref,'output',6,snap)).toString(),'成果');
  assert.equal((await client.readLog(ref,'stderr',snap)).length,0);
  assert.equal(s.rows("SELECT COUNT(*) n FROM terminal_receipts WHERE run_id=?",[f.run.runId])[0].n,2);
  assert.equal(s.rows("SELECT 1 FROM requests WHERE id=?",[receipt.requestId]).length,0);
  assert.deepEqual(await s.appendRunLog(id,input),receipt);
  await assert.rejects(s.appendRunLog(id,{...input,bytes:'WA=='}),/idempotency_conflict/);
  const next={...input,sequence:1,offset:7,bytes:'Wg==',idempotencyKey:'continue'};
  await s.appendRunLog(id,next);
  assert.equal(s.readRunLog(id,{executionLogId:1,stream:'output',offset:8}).bytes,'Wg==');
  assert.equal(s.readRunLogHead(id,1,'output').totalBytes,9);
  assert.equal((await client.readLog(ref,'output')).toString(),'Z');
  assert.deepEqual(await client.readLogTailInfo(ref,'output',100),{bytes:Buffer.from('Z'),totalBytes:9});
  if(status==='Processed'){
    const source=path.join(f.base,'expired.json');
    await s.exportProject({root:f.project,destination:source,idempotencyKey:'expired-export'});
    const target=new UnifiedDataStore(path.join(f.base,'expired-restore'));
    try{
      await target.importProject({source,root:path.join(f.base,'imported'),idempotencyKey:'expired-import'});
      const run=target.rows('SELECT project_id,execution_log_id FROM run_control')[0];
      assert.equal(target.readRunLogHead(run.project_id,run.execution_log_id,'output').retainedFrom,8);
      assert.equal(target.rows('SELECT COUNT(*) n FROM terminal_receipts')[0].n,2);
      assert.deepEqual(target.rows('PRAGMA foreign_key_check'),[]);
      assert.equal(target.readRunLog(run.project_id,{executionLogId:run.execution_log_id,stream:'output',offset:8}).bytes,'Wg==');
    } finally { target.close(); }
  }
  assert.deepEqual(s.rows('PRAGMA foreign_key_check'),[]);
});

test('terminal expiry requires an independent result and a full 30 days since completion',async t=>{
  const f=await fixture(t),s=f.store,old=Date.now()-31*86400000;
  await s.appendRunLog(f.run.projectId,f.input);
  s.db.run("UPDATE runs SET status='Processed',finished_at=?",[old]);
  s.db.run('UPDATE log_chunks SET recorded_at=?',[old]);
  s.db.run('UPDATE run_control SET recovery_needed=0,delivery_pending=0,process_pid=NULL,child_pid=NULL');
  assert.equal(s.prepareStorageColdBatch(64).retention.expire,undefined);
  s.db.run("UPDATE project_journal_entries SET status='Completed',output='任务结果'");
  s.db.run('UPDATE runs SET finished_at=?',[Date.now()-29*86400000]);
  await f.reopen();
  assert.equal(f.store.prepareStorageColdBatch(64).retention.expire,undefined);
});

test('expired terminal bodies reclaim in batches without retiring a reused result',async t=>{
  const f=await fixture(t),s=f.store,old=Date.now()-32*86400000;
  s.beginContentPreparationRecovery();
  for(let i=0;i<12;i++){
    await s.appendRunLog(f.run.projectId,{...f.input,compactOutput:true,sequence:i,offset:i,bytes:Buffer.from([65+i]).toString('base64'),idempotencyKey:'raw-'+i});
  }
  const ids=s.rows("SELECT content_id FROM log_chunks WHERE stream='stdout'").map(r=>r.content_id);
  s.db.run("UPDATE runs SET status='Processed',finished_at=?",[old]);
  s.db.run("UPDATE project_journal_entries SET status='Completed',output='已保存结果'");
  s.db.run('UPDATE log_chunks SET recorded_at=?',[old]);
  s.db.run('UPDATE run_control SET recovery_needed=0,delivery_pending=0,process_pid=NULL,child_pid=NULL');
  for(let i=0;i<100;i++){const batch=s.prepareStorageReferenceBatch(128);if(!batch.pending)break;s.commitStorageReferenceBatch(batch);}
  s.activateStorageContentLifecycle();
  for(let i=0;i<32;i++){
    const batch=s.prepareStorageColdBatch(64);
    if(!batch.pending)break;
    s.commitStorageColdBatch(batch);
  }
  assert.equal(s.rows("SELECT count(*) n FROM log_chunks WHERE stream='stdout'")[0].n,0);
  let peak=0,protectedId;
  for(let i=0;i<180;i++){
    const batch=s.prepareStorageGcBatch(64);
    if(!batch.pending)break;
    if(!protectedId && batch.candidates?.filter(x=>ids.includes(x.id)).length>=3){
      protectedId=batch.candidates.find(x=>ids.includes(x.id)).id;
      s.db.run("INSERT INTO log_chunks VALUES(?, 'retained', 0, ?, 1, 0)",[f.run.runId,protectedId]);
    }
    peak=Math.max(peak,s.commitStorageGcBatch(batch).deletedContents);
  }
  assert.ok(peak>1,'max bodies per commit '+peak);
  assert.deepEqual(ids.filter(id=>s.rows('SELECT 1 FROM contents WHERE id=?',[id]).length),[protectedId]);
  assert.deepEqual(s.rows('PRAGMA foreign_key_check'),[]);
});

function drainPacking(store) {
  for(let i=0;i<200;i++) {
    const batch=store.prepareStorageColdBatch(64);
    if(batch.pending)store.commitStorageColdBatch(batch);
    else if(!batch.retention?.more)return;
  }
  assert.fail('storage did not settle');
}

test('shared blocks survive reopen, portable export, edits and release of the last reference',async t=>{
  const f=await fixture(t);
  const block=crypto.randomBytes(65536);
  const a=Buffer.concat([block,Buffer.from('first')]),b=Buffer.concat([block,Buffer.from('second')]);
  const save=(store,bytes,key)=>store.writeRunArtifact(f.run.projectId,{executionLogId:1,relativePath:'step/'+key,
    bytes,hash:crypto.createHash('sha256').update(bytes).digest('hex')});
  save(f.store,a,'changes.txt');save(f.store,b,'prompt.txt');
  drainPacking(f.store);
  await f.reopen();
  const s=f.store;
  const hash=crypto.createHash('sha256').update(block).digest('hex');
  assert.equal(s.rows('SELECT refs FROM content_lifecycle_pool WHERE hash=?',[hash])[0].refs,2);
  const items=s.rows("SELECT content_id FROM project_run_artifacts WHERE relative_path IN ('step/changes.txt','step/prompt.txt') ORDER BY relative_path");
  assert.deepEqual(s.content(items[0].content_id),a);
  assert.deepEqual(s.content(items[1].content_id),b);
  const source=path.join(f.base,'blocks.json');
  await s.exportProject({root:f.project,destination:source,idempotencyKey:'blocks-export'});
  const target=new UnifiedDataStore(path.join(f.base,'blocks-restore'));
  try {
    await target.importProject({source,root:path.join(f.base,'blocks-imported'),idempotencyKey:'blocks-import'});
    assert.deepEqual(target.content(items[0].content_id),a);
    assert.deepEqual(target.content(items[1].content_id),b);
  } finally {target.close();}
  for(const [index,item] of items.entries()){
    s.db.run('UPDATE content_chunks SET data=? WHERE content_id=? AND ordinal=0',[block,item.content_id]);
    assert.equal(s.rows('SELECT refs FROM content_lifecycle_pool WHERE hash=?',[hash])[0]?.refs||0,1-index);
    assert.deepEqual(s.content(items[1].content_id),b);
  }
});

test('revision dictionaries preserve old state, content identity and portable bytes',async t=>{
  const f=await fixture(t),s=f.store,run=f.run.runId;
  const common=crypto.randomBytes(4096).toString('hex');
  const versions=[];
  for(let n=0;n<5;n++){
    const bytes=Buffer.from(JSON.stringify({common,n}));
    const id=s.putContent(bytes,'application/json','utf8');
    s.db.run('UPDATE run_control SET metadata_content_id=? WHERE run_id=?',[id,run]);
    const current=s.rows('SELECT revision FROM objects WHERE id=?',[run])[0].revision;
    s.db.run('INSERT INTO object_revisions SELECT object_id,revision+1,content_id,actor_id,reason,created_at FROM object_revisions WHERE object_id=? AND revision=?',[run,current]);
    s.db.run('UPDATE objects SET revision=revision+1 WHERE id=?',[run]);
    s.saveRunControlRevision(run);
    versions.push({id,bytes});
  }
  drainPacking(s);
  assert.ok(s.rows("SELECT 1 FROM contents WHERE encoding='delta:utf8'").length>0);
  await f.reopen();
  for(const {id,bytes} of versions){
    assert.deepEqual(f.store.content(id),bytes);
    assert.equal(f.store.putContent(bytes,'application/json','utf8'),id);
  }
  const source=path.join(f.base,'deltas.json');
  await f.store.exportProject({root:f.project,destination:source,idempotencyKey:'deltas-export'});
  const target=new UnifiedDataStore(path.join(f.base,'deltas-restore'));
  try {
    await target.importProject({source,root:path.join(f.base,'deltas-imported'),idempotencyKey:'deltas-import'});
    for(const {id,bytes} of versions)assert.deepEqual(target.content(id),bytes);
  } finally {target.close();}
});

test('archived recovery expires only after successful migration and never races a restore',async t=>{
  const f=await fixture(t),s=f.store,old=Date.now()-32*86400000;
  const root=fs.realpathSync(f.project),identity='project-journal:'+root,key='project_journal.db';
  const bytes=Buffer.from('SQLite format 3\0fixture'),hash=crypto.createHash('sha256').update(bytes).digest('hex');
  const {requestId}=s.captureMigrationSource({identity,key,hash},bytes,{mimeType:'application/x-sqlite3'});
  s.markMigrationSourceImported(identity,key);
  s.db.run("UPDATE project_journal_entries SET output='kept',status='Completed'");
  s.db.run('UPDATE events SET created_at=? WHERE request_id=?',[old,requestId]);
  s.db.run(`INSERT INTO migration_jobs(id,actor_id,idempotency_key,input_hash,args_json,status,progress_json,created_at,updated_at)
    VALUES('job',?,'job','hash',?,'completed','{}',?,?)`,[s.actorId,JSON.stringify({projectRoot:root,collection:'project-journal'}),old,old]);
  s.db.run(`INSERT INTO migration_recycling(id,plan_id,source_identity,source_key,source_hash,source_content_id,original_path,byte_count,status,created_at,updated_at)
    SELECT 'old','plan',source_identity,source_key,source_hash,source_content_id,'fixture',?,'trashed',?,? FROM migration_items WHERE source_identity=?`,[bytes.length,old,old,identity]);
  const {StorageArchives}=require('../out/db/storageArchives.js');
  const archive=new StorageArchives({rows:s.rows.bind(s),db:s.db,content:s.content.bind(s),summary:s.putStructuredContent.bind(s)});
  const cutoff=Date.now()-30*86400000;
  const page=archive.prepare(Date.now(),cutoff).page;
  assert.ok(page);
  s.db.run("UPDATE migration_recycling SET status='restoring' WHERE id='old'");
  s.transaction(()=>archive.commit(page,cutoff));
  assert.deepEqual(s.recyclingSnapshot('old').bytes,bytes);
  s.db.run("UPDATE migration_recycling SET status='trashed' WHERE id='old'");
  s.transaction(()=>archive.commit(page,cutoff));
  assert.equal(s.rows("SELECT 1 FROM migration_recycling WHERE id='old'").length,0);
  assert.equal(s.rows('SELECT source_content_id FROM migration_items WHERE source_identity=?',[identity])[0].source_content_id,null);
  assert.equal(JSON.parse(s.content(s.rows('SELECT content_id FROM events WHERE request_id=?',[requestId])[0].content_id)).expired,true);
  assert.equal(s.rows("SELECT output FROM project_journal_entries")[0].output,'kept');
  assert.deepEqual(s.rows('PRAGMA foreign_key_check'),[]);
});

test('same-source output and older capture versions leave together, while different output stays readable',async t=>{
  const f=await fixture(t),s=f.store,old=Date.now()-32*86400000;
  const identity='agent-runs:'+fs.realpathSync(f.project),key='step/output.log',bytes=Buffer.from('raw PTY');
  const hash=crypto.createHash('sha256').update(bytes).digest('hex');
  const requests=[];
  for(const body of [bytes.subarray(0,2),bytes]){
    requests.push(s.captureMigrationSource({identity,key,hash:crypto.createHash('sha256').update(body).digest('hex')},
      body,{sourceKind:'output'}).requestId);
  }
  s.markMigrationSourceImported(identity,key);
  s.writeRunArtifact(f.run.projectId,{executionLogId:1,relativePath:key,hash,bytes});
  s.writeRunArtifact(f.run.projectId,{executionLogId:1,relativePath:'other/output.log',bytes:Buffer.from('other'),hash:crypto.createHash('sha256').update('other').digest('hex')});
  s.db.run("UPDATE events SET created_at=? WHERE kind='migration.source_captured'",[old]);
  s.db.run("UPDATE runs SET status='Processed',finished_at=?",[old]);
  s.db.run("UPDATE project_journal_entries SET status='Completed',output='kept'");
  s.db.run('UPDATE project_run_artifacts SET updated_at=?',[old]);
  s.db.run('UPDATE run_control SET delivery_pending=0,recovery_needed=0,process_pid=NULL,child_pid=NULL');
  s.db.run("INSERT INTO run_terminal_retention VALUES(?,'output',1,?,0,?)",[f.run.runId,bytes.length,hash]);
  s.beginContentPreparationRecovery();s.activateStorageContentLifecycle();
  drainPacking(s);
  assert.deepEqual(s.rows('SELECT relative_path FROM project_run_artifacts').map(r=>r.relative_path),['other/output.log']);
  for(const id of requests)assert.equal(JSON.parse(s.content(s.rows('SELECT content_id FROM events WHERE request_id=?',[id])[0].content_id)).expired,true);
  assert.equal(s.rows('SELECT output FROM project_journal_entries')[0].output,'kept');
});

test('installer retirement checks the embedded publisher, age, delivery and migration state',async t=>{
  const f=await fixture(t),s=f.store,old=Date.now()-32*86400000;
  const identity='agent-runs:'+fs.realpathSync(f.project);
  function packageBytes(publisher,version){
    const name=Buffer.from('extension/package.json');
    const json=Buffer.from(JSON.stringify({publisher,name:'solopreneur-roadmap',version}));
    const local=Buffer.alloc(30),directory=Buffer.alloc(46),end=Buffer.alloc(22);
    local.writeUInt32LE(0x04034b50);local.writeUInt16LE(name.length,26);
    directory.writeUInt32LE(0x02014b50);directory.writeUInt16LE(name.length,28);
    for(const [header,offset] of [[local,14],[directory,16]]){
      header.writeUInt32LE(require('node:zlib').crc32(json),offset);
      header.writeUInt32LE(json.length,offset+4);header.writeUInt32LE(json.length,offset+8);
    }
    end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);
    end.writeUInt32LE(directory.length+name.length,12);end.writeUInt32LE(local.length+name.length+json.length,16);
    return Buffer.concat([local,name,json,directory,name,end]);
  }
  for(const which of ['eligible','foreign','recent','unconfirmed']){
    const key='step/solomap-'+which+'.vsix',bytes=packageBytes(which==='foreign'?'another':'SZLK',which);
    const hash=crypto.createHash('sha256').update(bytes).digest('hex');
    s.captureMigrationSource({identity,key,hash},bytes);
    if(which!=='unconfirmed')s.markMigrationSourceImported(identity,key);
    s.db.run(`INSERT INTO project_run_artifacts(project_id,execution_log_id,relative_path,content_id,sha256,mime_type,updated_at,artifact_kind)
      SELECT ?,1,source_key,source_content_id,source_hash,'application/octet-stream',?,'retained' FROM migration_items WHERE source_key=?`,[f.run.projectId,old,key]);
    s.db.run(`INSERT INTO migration_recycling(id,plan_id,source_identity,source_key,source_hash,source_content_id,original_path,byte_count,status,created_at,updated_at)
      SELECT ?, 'plan',source_identity,source_key,source_hash,source_content_id,source_key,?,'trashed',?,? FROM migration_items WHERE source_key=?`,
      [which,bytes.length,old,which==='recent'?Date.now():old,key]);
  }
  s.db.run("UPDATE events SET created_at=? WHERE kind='migration.source_captured'",[old]);
  s.db.run("UPDATE runs SET status='Processed',finished_at=?",[old]);
  s.db.run("UPDATE project_journal_entries SET status='Completed',output='installer.vsix'");
  s.db.run('UPDATE run_control SET delivery_pending=0,recovery_needed=0,process_pid=NULL,child_pid=NULL');
  drainPacking(s);
  assert.equal(s.rows('SELECT id FROM migration_recycling').length,4);
  s.db.run("UPDATE project_journal_entries SET output='kept'");
  await f.reopen();
  drainPacking(f.store);
  assert.deepEqual(f.store.rows('SELECT id FROM migration_recycling ORDER BY id').map(r=>r.id),['foreign','recent','unconfirmed']);
});
