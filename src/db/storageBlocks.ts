import { createHash } from 'crypto';
import { deflateRawSync, inflateRawSync, gunzipSync, gzipSync } from 'zlib';
import type { PackingStore } from './storagePacking.js';
import type { SqlValue } from './diskDatabase.js';

type Row=Record<string,SqlValue>;
const hash=(data:Uint8Array)=>createHash('sha256').update(data).digest('hex');
const sources=['content_chunks','run_control_revisions','object_revisions'] as const;
const live='(SELECT replaying FROM content_lifecycle_replication_guard WHERE id=1)=0';

// TEXT in a BLOB-affinity chunk column is an internal pool key. Portable
// archives always receive the original bytes, never a database-local key.
export const storageBlocksSql=`
CREATE TABLE content_lifecycle_pool(hash TEXT PRIMARY KEY,data BLOB NOT NULL,refs INTEGER NOT NULL CHECK(refs>=0));
CREATE TABLE content_lifecycle_pack_progress(source TEXT PRIMARY KEY,cursor INTEGER NOT NULL);
CREATE VIEW content_lifecycle_chunk_bytes AS SELECT content_id,ordinal,
 CASE WHEN typeof(data)='text' THEN (SELECT p.data FROM content_lifecycle_pool p WHERE p.hash=c.data)
 ELSE data END AS data FROM content_chunks c;
${sources.map(source=>`
INSERT INTO content_lifecycle_pack_progress VALUES('${source}',0);
CREATE TRIGGER pack_reuse_${source} AFTER INSERT ON ${source}
 WHEN ${live} AND NEW.rowid<=(SELECT cursor FROM content_lifecycle_pack_progress WHERE source='${source}') BEGIN
 UPDATE content_lifecycle_pack_progress SET cursor=NEW.rowid-1 WHERE source='${source}';
END;`).join('\n')}
${['UPDATE OF data,encoding','DELETE'].map(action=>`
CREATE TRIGGER pack_chunk_${action.split(' ')[0]} AFTER ${action.replace(',encoding','')} ON content_chunks
 WHEN typeof(OLD.data)='text' AND ${live} ${action==='DELETE'?'':'AND NEW.data IS NOT OLD.data'} BEGIN
 UPDATE content_lifecycle_pool SET refs=refs-1 WHERE hash=OLD.data;
 DELETE FROM content_lifecycle_pool WHERE hash=OLD.data AND refs=0;
END;
CREATE TRIGGER pack_dictionary_${action.split(' ')[0]} AFTER ${action} ON contents
 WHEN OLD.encoding LIKE 'delta:%' AND ${live} ${action==='DELETE'?'':"AND (NEW.encoding NOT LIKE 'delta:%' OR NEW.data IS NOT OLD.data)"} BEGIN
 UPDATE content_lifecycle_pool SET refs=refs-1 WHERE hash=lower(hex(substr(OLD.data,1,32)));
 DELETE FROM content_lifecycle_pool WHERE hash=lower(hex(substr(OLD.data,1,32))) AND refs=0;
END;`).join('\n')}
`;

export function decodeInline(store:Pick<PackingStore,'rows'>,encoding:string,data:Buffer,length:number):Buffer {
  if (encoding.startsWith('gzip:')) return gunzipSync(data,{maxOutputLength:length});
  if (!encoding.startsWith('delta:')) return data;
  const key=data.subarray(0,32).toString('hex');
  const base=store.rows('SELECT data FROM content_lifecycle_pool WHERE hash=?',[key])[0];
  if (!base || hash(base.data as Uint8Array)!==key) throw new Error('content_integrity_error');
  const dictionary=gunzipSync(base.data as Uint8Array,{maxOutputLength:32768});
  return inflateRawSync(data.subarray(32),{dictionary,maxOutputLength:length});
}

interface Page {source:typeof sources[number];cursor:number;next:number;items:Row[]}
export function prepareBlocks(store:PackingStore,limit:number):Page[] {
  const pages:Page[]=[];
  const bases=new Map<string,Buffer>();
  for (const source of sources) {
    const cursor=Number(store.rows('SELECT cursor FROM content_lifecycle_pack_progress WHERE source=?',[source])[0].cursor);
    const chunk=source==='content_chunks',run=source==='run_control_revisions';
    const owner=run?'run_id':'object_id', field=run?'metadata_content_id':'content_id';
    const rows=store.rows(`SELECT rowid AS pos,${chunk?'content_id,ordinal,data':owner+' AS owner,revision,'+field+' AS id'}
      FROM ${source} WHERE rowid>? ORDER BY rowid LIMIT ?`,[cursor,Math.min(limit,chunk?8:32)]);
    if (!rows.length) continue;
    const page:Page={source,cursor,next:cursor,items:[]};
    pages.push(page);
    for (const row of rows) {
      page.next=Number(row.pos);
      if (chunk) {
        if (row.data instanceof Uint8Array && row.data.length>=1024 &&
            store.rows("SELECT 1 FROM contents WHERE id=? AND encoding LIKE 'chunked:%'",[row.content_id])[0])
          page.items.push({...row,key:hash(row.data),pool:row.data});
        continue;
      }
      if (!run && !store.rows('SELECT 1 FROM settings WHERE id=?',[row.owner])[0]) continue;
      const meta=store.rows(`SELECT data,sha256,byte_length,encoding FROM contents WHERE id=? AND mime_type='application/json'
        AND encoding IN ('utf8','gzip:utf8') AND byte_length BETWEEN 512 AND 65536`,[row.id])[0];
      if (!meta) continue;
      // One self-contained dictionary per revision window, never a chain of dependent deltas.
      const start=Math.floor((Number(row.revision)-1)/32)*32+1;
      const anchor=store.rows(`SELECT v.${field} AS id FROM ${source} v CROSS JOIN contents c ON c.id=v.${field}
        WHERE v.${owner}=? AND v.revision BETWEEN ? AND ? AND c.byte_length BETWEEN ? AND 65536
        AND c.encoding IN ('utf8','gzip:utf8') ORDER BY v.revision LIMIT 1`,[row.owner,start,row.revision,Math.max(512,Number(meta.byte_length)/2)])[0];
      if (!anchor || anchor.id===row.id) continue;
      let dictionary=bases.get(String(anchor.id));
      if (!dictionary) {
        if (!store.rows("SELECT 1 FROM contents WHERE id=? AND byte_length BETWEEN 512 AND 65536 AND encoding IN ('utf8','gzip:utf8')",[anchor.id])[0]) continue;
        try { dictionary=store.content(String(anchor.id)).subarray(-32768); }
        catch (error) {
          if (error instanceof Error && ['content_integrity_error','content_retired','content_unfinished'].includes(error.message)) continue;
          throw error;
        }
        bases.set(String(anchor.id),dictionary);
      }
      let bytes:Buffer;
      try { bytes=decodeInline(store,String(meta.encoding),Buffer.from(meta.data as Uint8Array),Number(meta.byte_length)); } catch { continue; }
      if (bytes.length!==meta.byte_length || hash(bytes)!==meta.sha256) continue;
      const pool=gzipSync(dictionary),key=hash(pool);
      const delta=Buffer.concat([Buffer.from(key,'hex'),deflateRawSync(bytes,{dictionary})]);
      const alternative=meta.encoding==='utf8'?gzipSync(bytes).length:(meta.data as Uint8Array).length;
      if (delta.length+128>=alternative) continue;
      page.items.push({...row,...meta,key,pool,delta,saved:alternative-delta.length});
    }
    if (!chunk) {
      // Charge a new dictionary to the distinct snapshots it actually serves.
      // Sparse histories must never pay a whole base for one small difference.
      const savings=new Map<SqlValue,number>(),seen=new Set<SqlValue>();
      for (const item of page.items) {
        if (seen.has(item.id)) continue;
        seen.add(item.id);
        savings.set(item.key,(savings.get(item.key) || 0)+Number(item.saved));
      }
      page.items=page.items.filter(item=>(savings.get(item.key) || 0)>(item.pool as Uint8Array).length+192 ||
        store.rows('SELECT 1 FROM content_lifecycle_pool WHERE hash=?',[item.key])[0]);
    }
  }
  return pages;
}

export function commitBlocks(store:PackingStore,pages:Page[]):void {
  for (const {source,cursor,next,items} of pages) {
    store.db.run('UPDATE content_lifecycle_pack_progress SET cursor=? WHERE source=? AND cursor=?',[next,source,cursor]);
    if (!store.db.getRowsModified()) continue;
    for (const item of items) {
      const prior=store.rows('SELECT data=? AS same FROM content_lifecycle_pool WHERE hash=?',[item.pool,item.key])[0];
      if (prior && !prior.same) throw new Error('storage_pool_integrity_error');
      if (source==='content_chunks') {
        store.db.run(`UPDATE content_chunks SET data=? WHERE content_id=? AND ordinal=? AND data=?
          AND EXISTS(SELECT 1 FROM contents WHERE id=? AND encoding LIKE 'chunked:%')
          AND NOT EXISTS(SELECT 1 FROM content_lifecycle_gc_members WHERE content_id=?)`,
          [item.key,item.content_id,item.ordinal,item.data,item.content_id,item.content_id]);
      } else {
        store.db.run(`UPDATE contents SET data=?,stored_byte_length=?,encoding='delta:utf8'
          WHERE id=? AND sha256=? AND data=? AND encoding=?
          AND NOT EXISTS(SELECT 1 FROM contents WHERE sha256=? AND mime_type='application/json' AND encoding='delta:utf8')
          AND NOT EXISTS(SELECT 1 FROM content_lifecycle_gc_members WHERE content_id=?)
          AND NOT EXISTS(SELECT 1 FROM content_lifecycle_prepare_pins WHERE content_id=?)`,
          [item.delta,(item.delta as Uint8Array).length,item.id,item.sha256,item.data,item.encoding,item.sha256,item.id,item.id]);
      }
      if (store.db.getRowsModified()) store.db.run(`INSERT INTO content_lifecycle_pool VALUES(?,?,1)
        ON CONFLICT(hash) DO UPDATE SET refs=refs+1`,[item.key,item.pool]);
    }
  }
}
