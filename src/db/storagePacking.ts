import { createHash } from 'crypto';
import { canonicalJson } from '../contentReferences.js';
import type { DiskDatabase, SqlValue } from './diskDatabase.js';

type Row = Record<string,SqlValue>;
export interface PackingStore {
  db: DiskDatabase;
  rows(sql:string, values?:SqlValue[]):Row[];
  content(id:string):Buffer;
}
export const storagePackingSql = `
CREATE INDEX IF NOT EXISTS generation_fk_migration_items_source_capture_request_id ON migration_items(source_capture_request_id);
CREATE INDEX IF NOT EXISTS generation_fk_migration_source_json_versions_request_id ON migration_source_json_versions(request_id);
CREATE TABLE terminal_receipts(
 sequence INTEGER PRIMARY KEY,receipt_sequence INTEGER NOT NULL,run_id TEXT NOT NULL REFERENCES runs(id),actor_id TEXT NOT NULL REFERENCES actors(id),
 idempotency_key TEXT NOT NULL,input_hash BLOB NOT NULL CHECK(length(input_hash)=32),
 request_id TEXT NOT NULL UNIQUE,id TEXT NOT NULL UNIQUE,created_at INTEGER NOT NULL,descriptor_id TEXT NOT NULL,
 stream TEXT NOT NULL CHECK(stream IN ('stdout','stderr')),frame INTEGER NOT NULL CHECK(frame>=0),
 total_bytes INTEGER NOT NULL,byte_length INTEGER NOT NULL CHECK(byte_length>0 AND byte_length<=total_bytes),
 body_hash BLOB NOT NULL CHECK(length(body_hash)=32),UNIQUE(actor_id,idempotency_key));
CREATE INDEX terminal_receipts_run ON terminal_receipts(run_id);
CREATE TRIGGER terminal_reserved_request BEFORE INSERT ON requests
 WHEN EXISTS(SELECT 1 FROM terminal_receipts WHERE actor_id=NEW.actor_id AND idempotency_key=NEW.idempotency_key)
 BEGIN SELECT RAISE(ABORT,'idempotency_conflict'); END;
CREATE TABLE content_lifecycle_terminal_queue(run_id TEXT PRIMARY KEY,cursor INTEGER NOT NULL);
INSERT INTO content_lifecycle_terminal_queue SELECT DISTINCT run_id,0 FROM run_terminal_retention;
${['INSERT','UPDATE OF next_sequence'].map(action=>`
CREATE TRIGGER terminal_pack_${action.split(' ')[0]} AFTER ${action} ON run_terminal_retention
 WHEN (SELECT replaying FROM content_lifecycle_replication_guard WHERE id=1)=0 BEGIN
 INSERT INTO content_lifecycle_terminal_queue VALUES(NEW.run_id,0)
 ON CONFLICT(run_id) DO UPDATE SET cursor=0;
END;`).join('\n')}
`;

export function packedHeader(store:Pick<PackingStore,'rows'>, actor:string, key:string):Row|null {
  const row=store.rows('SELECT * FROM terminal_receipts WHERE actor_id=? AND idempotency_key=?',[actor,key])[0];
  if (!row) return null;
  return {id:row.request_id,input_hash:Buffer.from(row.input_hash as Uint8Array).toString('hex'),
    committed_sequence:row.sequence,status:'committed',result_content_id:null,
    result_inline_json:canonicalJson({requestId:row.request_id,committedSequence:row.receipt_sequence,nextSequence:Number(row.frame)+1,totalBytes:row.total_bytes})};
}

const digest=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');
export interface TerminalPage {run:string;cursor:number;next:number;finished:boolean;rows:Row[]}
const eligible = `e.kind='run.log_appended' AND r.status='committed' AND r.committed_sequence=e.sequence
 AND r.actor_id=e.actor_id AND r.result_content_id IS NULL AND r.result_inline_json IS NOT NULL
 AND e.sequence<(SELECT MAX(sequence) FROM events)
 AND NOT EXISTS(SELECT 1 FROM outbox WHERE event_id=e.id)
 AND NOT EXISTS(SELECT 1 FROM migration_items WHERE source_capture_request_id=r.id)
 AND NOT EXISTS(SELECT 1 FROM migration_source_json_versions WHERE request_id=r.id)
 AND NOT EXISTS(SELECT 1 FROM events other WHERE other.request_id=r.id AND other.sequence<>e.sequence)`;

// Walk only the runs with an expiry boundary. No global event scan or startup backfill.
export function prepareTerminal(store:PackingStore,limit:number):TerminalPage|undefined {
  const head=store.rows('SELECT run_id,cursor FROM content_lifecycle_terminal_queue ORDER BY run_id LIMIT 1')[0];
  if (!head) return;
  const run=String(head.run_id),cursor=Number(head.cursor);
  const events=store.rows(`SELECT sequence FROM events INDEXED BY events_subject_sequence
    WHERE subject_id=? AND sequence>? ORDER BY sequence LIMIT ?`,[run,cursor,limit]);
  const next=Number(events.at(-1)?.sequence ?? cursor);
  const page:TerminalPage={run,cursor,next,finished:events.length<limit,rows:[]};
  const boundaries=new Map(store.rows('SELECT stream,next_sequence FROM run_terminal_retention WHERE run_id=?',[run])
    .map(row=>[row.stream,Number(row.next_sequence)]));
  for (const row of store.rows(`SELECT e.id,e.sequence,e.created_at,e.content_id,e.request_id,r.actor_id,r.idempotency_key,
      r.input_hash,r.result_inline_json,c.data,c.sha256 FROM events e INDEXED BY events_subject_sequence
      CROSS JOIN requests r ON r.id=e.request_id CROSS JOIN contents c ON c.id=e.content_id
      WHERE e.subject_id=? AND e.sequence>? AND e.sequence<=? AND ${eligible}
      AND c.encoding='utf8' AND c.mime_type='application/json' AND c.byte_length<=512`,[run,cursor,next])) {
    const data=Buffer.from(row.data as Uint8Array);
    if (digest(data)!==row.sha256 || !/^[a-f0-9]{64}$/.test(String(row.input_hash))) continue;
    let d;
    try { d=JSON.parse(data.toString()); } catch { continue; }
    if (!d || !['stdout','stderr'].includes(d.stream) || !Number.isSafeInteger(d.sequence) || d.sequence<0 ||
        d.sequence>=(boundaries.get(d.stream)??0) || !Number.isSafeInteger(d.offset) || d.offset<0 ||
        !Number.isSafeInteger(d.byteLength) || d.byteLength<1 || !Number.isSafeInteger(d.offset+d.byteLength) ||
        !/^[a-f0-9]{64}$/.test(d.sha256) || data.toString()!==canonicalJson({stream:d.stream,sequence:d.sequence,
          offset:d.offset,byteLength:d.byteLength,sha256:d.sha256})) continue;
    const total=d.offset+d.byteLength;
    if (row.result_inline_json!==canonicalJson({committedSequence:row.sequence,requestId:row.request_id,
      nextSequence:d.sequence+1,totalBytes:total})) continue;
    page.rows.push({...row,stream:d.stream,frame:d.sequence,total,length:d.byteLength,body:d.sha256});
  }
  return page;
}

export function commitTerminal(store:PackingStore,page:TerminalPage):void {
  const {run,cursor,next,finished}=page;
  if (!store.rows('SELECT 1 FROM content_lifecycle_terminal_queue WHERE run_id=? AND cursor=?',[run,cursor])[0]) return;
  for (const row of page.rows) {
    // Recheck the exact source in the writer transaction. The last global event
    // is the sequence high-water mark, even on a completely idle database.
    store.db.run(`INSERT INTO terminal_receipts
      SELECT e.sequence,e.sequence,e.subject_id,e.actor_id,r.idempotency_key,unhex(r.input_hash),r.id,e.id,e.created_at,e.content_id,?,?,?,?,unhex(?)
      FROM events e JOIN requests r ON r.id=e.request_id JOIN contents c ON c.id=e.content_id
      WHERE e.sequence=? AND e.id=? AND e.subject_id=? AND r.id=? AND r.input_hash=? AND r.result_inline_json=?
      AND r.actor_id=? AND r.idempotency_key=? AND c.id=? AND c.sha256=? AND c.data=? AND c.encoding='utf8' AND ${eligible}
      AND EXISTS(SELECT 1 FROM run_terminal_retention WHERE run_id=? AND stream=? AND next_sequence>?)`,
      [row.stream,row.frame,row.total,row.length,row.body,row.sequence,row.id,run,row.request_id,row.input_hash,
        row.result_inline_json,row.actor_id,row.idempotency_key,row.content_id,row.sha256,row.data,run,row.stream,row.frame]);
    if (!store.db.getRowsModified()) continue;
    store.db.run('DELETE FROM events WHERE sequence=?',[row.sequence]);
    store.db.run('DELETE FROM requests WHERE id=?',[row.request_id]);
  }
  if (finished) store.db.run('DELETE FROM content_lifecycle_terminal_queue WHERE run_id=?',[run]);
  else store.db.run('UPDATE content_lifecycle_terminal_queue SET cursor=? WHERE run_id=?',[next,run]);
}
