import { StorageArchives,type ArchivePage,type ArchiveStore } from './storageArchives.js';
import { prepareBlocks,commitBlocks } from './storageBlocks.js';
import { prepareTerminal,commitTerminal,type TerminalPage } from './storagePacking.js';
import type { SqlValue } from './diskDatabase.js';

type Row = Record<string, SqlValue>;
const day = 86_400_000;
export const retentionDays = { operation: 7, error: 30, terminal: 30, recovery: 30, duplicateOutput: 7, migrationFileList: 30, toolExecution: 30 } as const;
export interface RetentionPage {
  more: boolean;
  tools?: {operationId:string; invocationId:string; updated:number}[];
  migration?: { id: string; updated: number; status: string; summary: string };
  archive?: ArchivePage;
  blocks?: ReturnType<typeof prepareBlocks>;
  terminal?: TerminalPage;
  expire?: string;
  purge?: boolean;
  output?: { runId: string; first: number; count: number };
}

const terminalToolOperation = `o.status IN ('settled','discarded','failed','aborted','declined','missing_final_assistant')
  AND o.updated_at>0 AND o.updated_at<?`;
const runSelection = `SELECT r.id,r.started_at,r.finished_at,c.process_pid,c.process_birth,c.child_pid,c.child_birth,
  (r.status IN ('Processed','Session Closed','In Progress','Completed','Failed','Stopped')
    AND (r.finished_at>0 AND r.finished_at<? OR
      r.finished_at IS NULL AND r.status<>'In Progress' AND r.started_at>0 AND r.started_at<?)
    AND c.delivery_pending=0 AND c.recovery_needed=0) AS eligible
  FROM runs r LEFT JOIN run_control c ON c.run_id=r.id`;

// In-memory read cursors only. Reopening may repeat a bounded check, never a
// removal based on an old proof. Each successful trim advances the data itself.
export class StorageRetention {
  private migrationCursor = 0;
  private runCursor = '';
  private nextMigration = 0;
  private nextRun = 0;
  private revisitMirrors = false;
  private toolCursor = 0;
  private nextTool = 0;
  private archives:StorageArchives;
  constructor(private readonly store: ArchiveStore) { this.archives=new StorageArchives(store); }

  prepare(limit: number): RetentionPage {
    const page: RetentionPage = { more: false };
    const now = Date.now();
    if (now >= this.nextMigration) {
      const rows = this.store.rows(`SELECT rowid AS position,id,status,updated_at FROM migration_jobs
        WHERE rowid>? ORDER BY rowid LIMIT 16`, [this.migrationCursor]);
      for (const row of rows) {
        this.migrationCursor = Number(row.position);
        if (!['completed','completed_with_conflicts'].includes(String(row.status)) ||
            !(Number(row.updated_at)>0 && Number(row.updated_at)<now-retentionDays.migrationFileList*day)) continue;
        // Large lists are parsed in Maintenance Compute. Keep all conflict
        // records and counters. Never touch the source files or migration_items.
        const result = this.store.rows(`SELECT CASE WHEN json_valid(progress_json) THEN
          CASE WHEN json_type(progress_json,'$.retainedFiles')='array'
            THEN json_set(json_remove(progress_json,'$.retainedFiles'),'$.retainedFileCount',
              json_array_length(progress_json,'$.retainedFiles')) END END AS summary
          FROM migration_jobs WHERE id=?`,[row.id])[0];
        if (result?.summary) {
          page.migration = {id:String(row.id),status:String(row.status),updated:Number(row.updated_at),summary:String(result.summary)};
          break;
        }
      }
      if (rows.length === 16 || page.migration) page.more = true;
      else { this.migrationCursor = 0; this.nextMigration = now + 3_600_000; }
    }
    const archives=this.archives.prepare(now,now-retentionDays.recovery*day);
    page.archive=archives.page;
    if (archives.more) page.more=true;
    page.blocks = prepareBlocks(this.store,limit);
    page.terminal = prepareTerminal(this.store,limit);
    if (page.terminal) page.more = true;
    page.purge = Boolean(this.pending());
    if (page.purge) page.more = true;
    if (now >= this.nextRun) {
      const cutoff = now - retentionDays.duplicateOutput*day;
      const rows = this.store.rows(`${runSelection}
        WHERE r.id>? ORDER BY r.id LIMIT 16`, [cutoff,cutoff,this.runCursor]);
      for (const row of rows) {
        if (row.eligible && !this.store.hasLiveRunProcess(row)) {
          const runId = String(row.id);
          if (this.expirable(row,now)) {
            page.expire = this.runCursor = runId;
            break;
          }
          if (this.marker(runId,'output')) { this.runCursor = runId; continue; }
          const prefix = this.prefix(runId,cutoff,limit);
          if (prefix) { page.output = prefix; this.runCursor = runId; this.revisitMirrors = true; break; }
        }
        this.runCursor = String(row.id);
      }
      if (rows.length === 16 || page.expire || page.output) page.more = true;
      else {
        this.runCursor = '';
        if (this.revisitMirrors) { page.more = true; this.revisitMirrors = false; }
        else this.nextRun = now + 3_600_000;
      }
    }
    if (now >= this.nextTool) {
      const cutoff = now - retentionDays.toolExecution*day;
      const rows = this.store.rows(`SELECT t.rowid AS position,t.operation_id,t.invocation_id,t.updated_at,
        (${terminalToolOperation}) AS eligible FROM pi_tool_invocations t
        CROSS JOIN pi_conversation_operations o ON o.operation_id=t.operation_id
        WHERE t.rowid>? ORDER BY t.rowid LIMIT ?`, [cutoff,this.toolCursor,limit]);
      page.tools = rows.filter(row=>row.eligible && Number(row.updated_at)>0 && Number(row.updated_at)<cutoff)
        .map(row=>({operationId:String(row.operation_id),invocationId:String(row.invocation_id),updated:Number(row.updated_at)}));
      if (rows.length === limit) { this.toolCursor = Number(rows.at(-1)!.position); page.more = true; }
      else { this.toolCursor = 0; this.nextTool = now + 3_600_000; }
    }
    return page;
  }

  marker(runId: string, stream: string): Row | undefined {
    return this.store.rows('SELECT next_sequence,byte_offset,source_hash FROM run_terminal_retention WHERE run_id=? AND stream=?',[runId,stream])[0];
  }

  private tail(runId: string, stream: string): Row | undefined {
    return this.store.rows(`SELECT sequence,byte_offset,byte_length,recorded_at,sha256 FROM log_chunks
      CROSS JOIN contents ON contents.id=log_chunks.content_id WHERE run_id=? AND stream=? ORDER BY sequence DESC LIMIT 1`,[runId,stream])[0];
  }

  head(runId: string, stream: string) {
    const marker = this.marker(runId,stream);
    const last = this.tail(runId,stream) || (!marker && stream==='output' ? this.tail(runId,'stdout') : undefined);
    return {
      nextSequence: Math.max(Number(marker?.next_sequence || 0),last ? Number(last.sequence)+1 : 0),
      totalBytes: Math.max(Number(marker?.byte_offset || 0),last ? Number(last.byte_offset)+Number(last.byte_length) : 0),
      ...(marker ? {retainedFrom:Number(marker.byte_offset)} : {})
    };
  }

  private expirable(row: Row, now: number): boolean {
    const cutoff = now - retentionDays.terminal*day;
    if (!(Number(row.finished_at ?? row.started_at)<cutoff)) return false;
    const id = String(row.id);
    // Legacy imports may omit finished_at. Never age them from the start
    // alone: the last run revision and all stream tails must also be old.
    if (row.finished_at === null && !this.store.rows(
      'SELECT 1 FROM objects WHERE id=? AND updated_at>0 AND updated_at<?',[id,cutoff])[0]) return false;
    let found = false;
    for (const stream of ['output','stdout','stderr']) {
      const tail = this.tail(id,stream);
      if (!tail || Number(tail.sequence)<Number(this.marker(id,stream)?.next_sequence || 0)) continue;
      if (!(Number(tail.recorded_at)>0 && Number(tail.recorded_at)<cutoff)) return false;
      found = true;
    }
    return found && Boolean(this.store.rows(`SELECT 1 FROM run_control c
      JOIN run_turn_journals j ON j.run_id=c.run_id AND j.turn_id=c.current_turn_id AND j.project_id=c.project_id
      JOIN project_journal_entries p ON p.project_id=j.project_id AND p.execution_log_id=j.execution_log_id
      WHERE c.run_id=? AND p.status NOT IN ('Running','Preparing','Turn Started','Waiting') AND trim(p.output)<>'' AND NOT EXISTS(
        SELECT 1 FROM run_consumer_leases WHERE run_id=c.run_id AND state='claimed')
      AND NOT EXISTS(SELECT 1 FROM run_consumer_sources WHERE run_id=c.run_id AND state='queued')
      AND NOT EXISTS(SELECT 1 FROM run_effects WHERE run_id=c.run_id AND state<>'done')`,[id])[0]);
  }

  private pending() {
    return this.store.rows('SELECT run_id,stream,next_sequence FROM run_terminal_retention WHERE pending=1 ORDER BY run_id,stream LIMIT 1')[0];
  }

  private retire(page: RetentionPage, now: number): void {
    const cutoff = now - retentionDays.terminal*day;
    if (page.expire) {
      const row = this.store.rows(`${runSelection} WHERE r.id=?`,[cutoff,cutoff,page.expire])[0];
      if (row?.eligible && !this.store.hasLiveRunProcess(row) && this.expirable(row,now)) {
        for (const stream of ['output','stdout','stderr']) {
          const head = this.head(page.expire,stream);
          // Projected historical journals use the original single output digest
          // to distinguish a changed projection from a different source.
          const hash = stream==='output' && head.nextSequence===1
            ? this.tail(page.expire,stream)?.sha256 ?? null : null;
          this.store.db.run(`INSERT INTO run_terminal_retention VALUES(?,?,?,?,1,?)
            ON CONFLICT(run_id,stream) DO UPDATE SET next_sequence=excluded.next_sequence,
            byte_offset=excluded.byte_offset,pending=1,source_hash=excluded.source_hash`,[page.expire,stream,head.nextSequence,head.totalBytes,hash]);
        }
      }
    }
    const item = this.pending();
    if (!item) return;
    const args = [item.run_id,item.stream,item.next_sequence];
    this.store.db.run(`DELETE FROM log_chunks WHERE rowid IN (SELECT rowid FROM log_chunks
      WHERE run_id=? AND stream=? AND sequence<? ORDER BY sequence LIMIT 64)`,args);
    if (!this.store.rows('SELECT 1 FROM log_chunks WHERE run_id=? AND stream=? AND sequence<? LIMIT 1',args)[0]) {
      this.store.db.run('UPDATE run_terminal_retention SET pending=0 WHERE run_id=? AND stream=?',args.slice(0,2));
    }
    this.clampTail();
  }

  private prefix(runId: string, cutoff: number, limit: number): RetentionPage['output'] {
    const rows = this.store.rows(`SELECT o.sequence,o.recorded_at,
      (s.content_id=o.content_id AND s.byte_offset=o.byte_offset AND s.recorded_at=o.recorded_at) AS same
      FROM log_chunks o LEFT JOIN log_chunks s ON s.run_id=o.run_id AND s.stream='stdout' AND s.sequence=o.sequence
      WHERE o.run_id=? AND o.stream='output' ORDER BY o.sequence LIMIT ?`,[runId,limit]);
    if (!rows.length) return;
    const first = Number(rows[0].sequence);
    let count = 0;
    for (const row of rows) {
      if (!row.same || row.sequence !== first+count || !(Number(row.recorded_at)>0 && Number(row.recorded_at)<cutoff)) break;
      count++;
    }
    return count ? {runId,first,count} : undefined;
  }

  commit(page: RetentionPage): void {
    const now = Date.now();
    const toolCutoff = now - retentionDays.toolExecution*day;
    for (const tool of page.tools || []) {
      if (tool.updated>0 && tool.updated<toolCutoff) this.store.db.run(`DELETE FROM pi_tool_invocations
        WHERE operation_id=? AND invocation_id=? AND updated_at=? AND EXISTS(
          SELECT 1 FROM pi_conversation_operations o WHERE o.operation_id=pi_tool_invocations.operation_id
          AND ${terminalToolOperation})`,[tool.operationId,tool.invocationId,tool.updated,toolCutoff]);
    }
    const job = page.migration;
    if (job && ['completed','completed_with_conflicts'].includes(job.status) &&
        job.updated>0 && job.updated<now-retentionDays.migrationFileList*day) {
      this.store.db.run('UPDATE migration_jobs SET progress_json=? WHERE id=? AND status=? AND updated_at=?',
        [job.summary,job.id,job.status,job.updated]);
    }
    if (page.archive) this.archives.commit(page.archive,now-retentionDays.recovery*day);
    if (page.blocks) commitBlocks(this.store,page.blocks);
    if (page.terminal) commitTerminal(this.store,page.terminal);
    if (page.expire || page.purge) this.retire(page,now);
    const output = page.output;
    const cutoff = now - retentionDays.duplicateOutput*day;
    if (!output || this.marker(output.runId,'output') || output.count<1 || output.count>64) return;
    const run = this.store.rows(`${runSelection} WHERE r.id=?`,[cutoff,cutoff,output.runId])[0];
    if (!run?.eligible || this.store.hasLiveRunProcess(run)) return;
    const current = this.prefix(output.runId,cutoff,output.count);
    if (!current || current.first!==output.first || current.count!==output.count) return;
    this.store.db.run(`DELETE FROM log_chunks WHERE run_id=? AND stream='output' AND sequence>=? AND sequence<?`,
      [output.runId,current.first,current.first+current.count]);
    this.clampTail();
  }

  private clampTail(): void {
    // SQLite may reuse the last deleted rowid for the next log reference.
    const tail = Number(this.store.rows('SELECT COALESCE(MAX(rowid),0) AS tail FROM log_chunks')[0].tail);
    this.store.db.run("UPDATE database_meta SET value=? WHERE key='storage_log_tail' AND CAST(value AS INTEGER)>?",[String(tail),tail]);
  }
}
