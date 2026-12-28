import { isSoloMapPackage } from '../runArtifactPolicy.js';
import { canonicalJson } from '../contentReferences.js';
import type { PackingStore } from './storagePacking.js';
import type { SqlValue } from './diskDatabase.js';

type Row=Record<string,SqlValue>;
export interface ArchiveStore extends PackingStore {
  summary(value:unknown):string;
  hasLiveRunProcess(row:Row):boolean;
}
export interface ArchivePage {table:'migration_recycling'|'project_run_artifacts';position:number;proof:string}
const safeRecovery=`r.status='trashed' AND r.updated_at>0 AND r.updated_at<? AND r.error IS NULL AND r.restore_path IS NULL
 AND NOT EXISTS(SELECT 1 FROM recycling_restore_stages WHERE item_id=r.id)
 AND NOT EXISTS(SELECT 1 FROM recycling_restore_intents WHERE item_id=r.id)
 AND NOT EXISTS(SELECT 1 FROM maintenance_recycling_restore_cleanup WHERE item_id=r.id)`;
export const storageArchivesSql=`
CREATE INDEX migration_job_storage_scope ON migration_jobs(json_extract(args_json,'$.collection'),
 json_extract(args_json,'$.projectRoot'),job_sequence DESC) WHERE json_valid(args_json);
`;
const database=`SELECT r.id,r.source_identity,r.source_key,r.source_hash,r.source_content_id,
 i.source_capture_revision,i.source_capture_request_id,l.project_id,r.updated_at
 FROM migration_recycling r JOIN migration_items i USING(source_identity,source_key)
 JOIN contents c ON c.id=r.source_content_id
 JOIN project_locations l ON l.root_path=substr(r.source_identity,instr(r.source_identity,':')+1) AND l.status='active'
 WHERE r.rowid=? AND ${safeRecovery} AND i.stage='imported' AND i.error IS NULL AND i.object_id IS NULL
 AND i.source_content_id=r.source_content_id AND i.source_hash=r.source_hash AND c.sha256=r.source_hash
 AND c.byte_length=r.byte_count AND c.mime_type='application/x-sqlite3'
 AND ((r.source_identity LIKE 'project-growth:%' AND r.source_key='project_growth.db'
   AND EXISTS(SELECT 1 FROM database_meta WHERE key='migration_growth_snapshots_imported:'||l.project_id||':'||r.source_hash)
   AND EXISTS(SELECT 1 FROM growth_snapshots WHERE project_id=l.project_id AND COALESCE(error,'')=''))
 OR (r.source_identity LIKE 'project-journal:%' AND r.source_key='project_journal.db'
   AND EXISTS(SELECT 1 FROM project_journal_entries WHERE project_id=l.project_id AND length(output)>0)))`;

const artifact=`SELECT a.project_id,a.execution_log_id,a.relative_path AS source_key,a.sha256 AS source_hash,
 a.content_id AS source_content_id,a.updated_at,a.artifact_kind,'agent-runs:'||l.root_path AS source_identity,
 i.source_capture_revision,i.source_capture_request_id,i.source_content_id AS linked,i.stage,
 c.process_pid,c.process_birth,c.child_pid,c.child_birth
 FROM project_run_artifacts a JOIN contents b ON b.id=a.content_id
 JOIN project_locations l ON l.project_id=a.project_id AND l.status='active'
 JOIN run_control c ON c.project_id=a.project_id AND c.execution_log_id=a.execution_log_id
 JOIN runs u ON u.id=c.run_id
 JOIN project_journal_entries j ON j.project_id=a.project_id AND j.execution_log_id=a.execution_log_id
 LEFT JOIN migration_items i ON i.source_identity='agent-runs:'||l.root_path AND i.source_key=a.relative_path
 WHERE a.rowid=? AND a.updated_at>0 AND a.updated_at<? AND b.sha256=a.sha256
 AND c.delivery_pending=0 AND c.recovery_needed=0 AND u.status IN ('Processed','Completed','Session Closed','Failed','Stopped')
 AND COALESCE(u.finished_at,u.started_at)>0 AND COALESCE(u.finished_at,u.started_at)<?
 AND j.status NOT IN ('Running','Preparing','Turn Started','Waiting') AND trim(j.output)<>''
 AND i.error IS NULL AND i.object_id IS NULL AND (i.source_identity IS NULL OR
   (i.stage='imported' AND i.source_content_id=a.content_id))
 AND NOT EXISTS(SELECT 1 FROM run_consumer_leases WHERE run_id=c.run_id AND state='claimed')
 AND NOT EXISTS(SELECT 1 FROM run_consumer_sources WHERE run_id=c.run_id AND state='queued')
 AND NOT EXISTS(SELECT 1 FROM run_effects WHERE run_id=c.run_id AND state<>'done')
 AND ((a.artifact_kind='output' AND a.relative_path LIKE '%/output.log'
   AND EXISTS(SELECT 1 FROM run_terminal_retention t WHERE t.run_id=c.run_id AND t.stream='output'
     AND t.pending=0 AND t.source_hash=b.sha256 AND t.byte_offset=b.byte_length))
 OR (a.artifact_kind='retained' AND i.source_kind IN ('byproduct','retained') AND i.stage='imported'
   AND EXISTS(SELECT 1 FROM migration_recycling r WHERE r.source_identity=i.source_identity AND r.source_key=i.source_key
     AND r.source_content_id=a.content_id AND r.source_hash=a.sha256 AND r.status='trashed')
   AND (lower(a.relative_path) LIKE '%/solomap-%.vsix' OR lower(a.relative_path) LIKE '%/solopreneur-roadmap-%.vsix')
   AND b.byte_length BETWEEN 1 AND 67108864
   AND NOT EXISTS(SELECT 1 FROM project_run_indexes x WHERE x.project_id=a.project_id AND x.execution_log_id=a.execution_log_id
     AND (instr(lower(x.files_json),'.vsix') OR instr(lower(x.record_json),'.vsix') OR instr(lower(x.signals_json),'.vsix')))
   AND lower(a.relative_path) LIKE '%.vsix' AND instr(lower(j.output),'.vsix')=0
   AND NOT EXISTS(SELECT 1 FROM content_lifecycle_run_outputs WHERE project_id=a.project_id
     AND execution_log_id=a.execution_log_id AND (error IS NOT NULL OR output_path=a.relative_path))))`;

// A capture receipt is permanent. The copy it refers to can leave only after
// a second check of the active project, the current hash and every restore lease.
export class StorageArchives {
  private cursor=0;
  private table:ArchivePage['table']='migration_recycling';
  private next=0;
  constructor(private store:ArchiveStore) {}
  private proof(table:ArchivePage['table'],pos:number,cutoff:number) {
    const db=table==='migration_recycling';
    const rows=this.store.rows(db?database:artifact,db?[pos,cutoff]:[pos,cutoff,cutoff]);
    if (rows.length!==1) return;
    const row=rows[0];
    if (!db && this.store.hasLiveRunProcess(row)) return;
    const identity=String(row.source_identity),split=identity.indexOf(':');
    const scope=[identity.slice(0,split),identity.slice(split+1)];
    const jobs=this.store.rows(`SELECT status FROM migration_jobs LEFT JOIN database_meta attempt
      ON attempt.key='migration_reconciliation_attempt:'||migration_jobs.id WHERE json_valid(args_json)
      AND json_extract(args_json,'$.collection')=? AND json_extract(args_json,'$.projectRoot')=?
      AND COALESCE(json_extract(args_json,'$.mode'),'')<>'unified' ORDER BY COALESCE(CAST(attempt.value AS INTEGER),job_sequence,migration_jobs.rowid) DESC`,scope);
    if (jobs.some(job=>['queued','running','interrupted'].includes(String(job.status))) ||
        (db && jobs[0]?.status!=='completed') || (!db && jobs[0]?.status==='failed')) return;
    if (this.store.rows(`SELECT 1 FROM migration_recycling r WHERE source_identity=? AND source_key=?
      AND NOT (${safeRecovery}) LIMIT 1`,[row.source_identity,row.source_key,cutoff])[0]) return;
    return row;
  }
  prepare(now:number,cutoff:number):{page?:ArchivePage;more:boolean} {
    if (now<this.next) return {more:false};
    const table=this.table;
    const filter=table==='migration_recycling'
      ? "status='trashed' AND source_key IN ('project_growth.db','project_journal.db')"
      : "(artifact_kind='output' OR (artifact_kind='retained' AND lower(relative_path) LIKE '%.vsix'))";
    const window=this.store.rows(`SELECT rowid AS pos,(${filter}) AS candidate FROM ${table}
      WHERE rowid>? ORDER BY rowid LIMIT 64`,[this.cursor]);
    for (const row of window) {
      this.cursor=Number(row.pos);
      if (!row.candidate) continue;
      const proof=this.proof(table,this.cursor,cutoff);
      if (proof?.artifact_kind==='retained') {
        // The read worker verifies the package. Recheck its exact content id
        // and SHA-256 with the rest of the proof in the writer transaction.
        try { if (!isSoloMapPackage(this.store.content(String(proof.source_content_id)))) continue; }
        catch (error) {
          if (error instanceof Error && error.message==='content_integrity_error') continue;
          throw error;
        }
      }
      if (proof) return {page:{table,position:this.cursor,proof:canonicalJson(proof)},more:true};
    }
    if (window.length===64) return {more:true};
    this.cursor=0;
    if (table==='migration_recycling') {this.table='project_run_artifacts';return {more:true};}
    this.table='migration_recycling';this.next=now+86_400_000;
    return {more:false};
  }
  commit(page:ArchivePage,cutoff:number) {
    if (!['project_run_artifacts','migration_recycling'].includes(page.table)) return;
    const row=this.proof(page.table,page.position,cutoff);
    if (!row || canonicalJson(row)!==page.proof) return;
    const args=[row.source_identity,row.source_key];
    // source_hash may describe the first import. Bind later captures to the
    // current content id and verify the hash inside its own capture receipt.
    if (row.source_capture_revision && !row.source_capture_request_id) return;
    if (row.source_capture_request_id) {
      const prefix='migration-capture:'+canonicalJson(args)+':';
      const captures=this.store.rows(`SELECT e.id,e.content_id,e.request_id,e.created_at,c.byte_length
        FROM requests r INDEXED BY requests_migration_capture_key JOIN events e ON e.sequence=r.committed_sequence
        JOIN contents c ON c.id=e.content_id WHERE r.idempotency_key>='migration-capture:' AND r.idempotency_key<'migration-capture;'
        AND r.idempotency_key>=? AND r.idempotency_key<? AND e.request_id=r.id AND e.kind='migration.source_captured'
        AND r.status='committed'`,[prefix,prefix.slice(0,-1)+';']);
      if (!captures.some(c=>c.request_id===row.source_capture_request_id)) return;
      const expired=[];
      for (const c of captures) {
        if (Number(c.byte_length)>8192 || !(Number(c.created_at)>0 && Number(c.created_at)<cutoff)) return;
        let d;
        try { d=JSON.parse(this.store.content(String(c.content_id)).toString()); }
        catch (error) {
          if (error instanceof SyntaxError || error instanceof Error && error.message==='content_integrity_error') return;
          throw error;
        }
        if (d?.source?.identity!==row.source_identity || d.source.key!==row.source_key || d.error || d.stage!=='captured') return;
        if (c.request_id===row.source_capture_request_id && (d.contentId!==row.source_content_id || d.source.hash!==row.source_hash)) return;
        if (d.contentId) expired.push({c,d});
      }
      for (const {c,d} of expired) {
        const id=this.store.summary({source:d.source,revision:d.revision,stage:d.stage,error:null,expired:true});
        this.store.db.run('UPDATE events SET content_id=? WHERE id=? AND content_id=?',[id,c.id,c.content_id]);
      }
      this.store.db.run(`UPDATE migration_items SET source_content_id=NULL
        WHERE source_identity=? AND source_key=? AND source_content_id=?`,[...args,row.source_content_id]);
    }
    this.store.db.run(`DELETE FROM migration_recycling WHERE source_identity=? AND source_key=?
      AND source_content_id=? AND status='trashed'`,[...args,row.source_content_id]);
    if (page.table==='project_run_artifacts') this.store.db.run(`DELETE FROM project_run_artifacts
      WHERE project_id=? AND execution_log_id=? AND relative_path=? AND content_id=?`,
      [row.project_id,row.execution_log_id,row.source_key,row.source_content_id]);
  }
}
