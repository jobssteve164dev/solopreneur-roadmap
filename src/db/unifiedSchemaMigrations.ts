import { storageArchivesSql } from './storageArchives.js';
import { storageBlocksSql } from './storageBlocks.js';
import { storagePackingSql } from './storagePacking.js';
/** Published migration SQL is immutable; new versions append rather than rewrite V1. */
import { entityDefinitions } from './unifiedSchema';
import { sharedOutputReleaseSql, contentLifecycleGcSchemaSql, contentLifecycleGcRootTriggers, contentLifecycleGcRoots } from './contentLifecycleGcSchema.js';
import { contentLifecycleRepairSchemaSql } from './contentLifecycleRepair.js';
import { storageRunOutputsSchemaSql } from './storageRunOutputs.js';
import { generationProjectionTriggersSchemaSql } from './generationProjectionTriggersSchema.js';
import { contentLifecycleColdAliasesSchemaSql } from './contentLifecycleColdAliasesSchema.js';

export const runtimeEntityDefinitions: typeof entityDefinitions = {
  ...entityDefinitions,
  project: { ...entityDefinitions.project, columns: entityDefinitions.project.columns + ', notes_content_id TEXT REFERENCES contents(id)' },
  turn: { ...entityDefinitions.turn, columns: entityDefinitions.turn.columns.replace('request_content_id TEXT NOT NULL', 'request_content_id TEXT').replace('started_at INTEGER NOT NULL', 'started_at INTEGER') },
  conversation: { ...entityDefinitions.conversation, project: false },
  message: { ...entityDefinitions.message, project: false },
  evidence: { ...entityDefinitions.evidence, project: false },
  runtime_instance: { ...entityDefinitions.runtime_instance, columns: entityDefinitions.runtime_instance.columns.replace('process_started_at INTEGER NOT NULL', "process_started_at INTEGER NOT NULL, process_birth TEXT NOT NULL DEFAULT ''") },
  growth_snapshot: { ...entityDefinitions.growth_snapshot, columns: entityDefinitions.growth_snapshot.columns + ", summary_json TEXT NOT NULL DEFAULT '{}', semantic_hash TEXT NOT NULL DEFAULT ''" }
};

function nullableConversationTable(kind: 'conversation' | 'message' | 'evidence'): string {
  const definition = entityDefinitions[kind];
  const table = definition.table;
  const columns = [...definition.columns.matchAll(/(?:^|,)\s*([a-z_]+)\s/g)].map(match => match[1]);
  const scopedReferences = [...definition.columns.matchAll(/([a-z_]+) TEXT(?: NOT NULL)? REFERENCES ([a-z_]+)\(id\)/g)]
    .filter(match => (kind === 'evidence' ? ['runs', 'file_bindings'] : ['conversations', 'roadmap_nodes', 'turns']).includes(match[2]));
  return `CREATE TABLE ${table}_nullable(id TEXT PRIMARY KEY,object_kind TEXT NOT NULL DEFAULT '${kind}' CHECK(object_kind='${kind}'),project_id TEXT,${definition.columns},UNIQUE(id,project_id),FOREIGN KEY(id,object_kind) REFERENCES objects(id,kind),FOREIGN KEY(id,project_id) REFERENCES objects(id,project_id)${scopedReferences.map(match => `,FOREIGN KEY(${match[1]},project_id) REFERENCES ${match[2]}(id,project_id)`).join('')}${definition.constraints ? ',' + definition.constraints : ''});
INSERT INTO ${table}_nullable SELECT id,object_kind,project_id,${columns.join(',')} FROM ${table};
DROP TABLE ${table};
ALTER TABLE ${table}_nullable RENAME TO ${table};
CREATE TRIGGER ${table}_scope_insert BEFORE INSERT ON ${table} WHEN NOT EXISTS(SELECT 1 FROM objects WHERE id=NEW.id AND project_id IS NEW.project_id) BEGIN SELECT RAISE(ABORT,'scope_mismatch'); END;
CREATE TRIGGER ${table}_scope_update BEFORE UPDATE OF project_id ON ${table} WHEN NEW.project_id IS NOT OLD.project_id BEGIN SELECT RAISE(ABORT,'immutable_scope'); END;
CREATE INDEX ${table}_scope ON ${table}(project_id);
${scopedReferences.map(match => `CREATE TRIGGER ${table}_${match[1]}_scope_insert BEFORE INSERT ON ${table} WHEN EXISTS(SELECT 1 FROM ${match[2]} WHERE id=NEW.${match[1]} AND project_id IS NOT NEW.project_id) BEGIN SELECT RAISE(ABORT,'scope_mismatch'); END;
CREATE TRIGGER ${table}_${match[1]}_scope_update BEFORE UPDATE OF ${match[1]} ON ${table} WHEN EXISTS(SELECT 1 FROM ${match[2]} WHERE id=NEW.${match[1]} AND project_id IS NOT NEW.project_id) BEGIN SELECT RAISE(ABORT,'scope_mismatch'); END;`).join('\n')}`;
}
const structuredMemoryColumns = 'legacy_entry_id TEXT, external_scope TEXT, layer TEXT, tags_json TEXT, provenance_json TEXT, validity_json TEXT, supersedes_json TEXT, metadata_json TEXT, external_entry_revision INTEGER';
const lessonSourceColumns = 'lesson_type TEXT, source_type TEXT, promotion_target TEXT, evidence_refs_json TEXT, source_event_ids_json TEXT, legacy_lesson_id TEXT, external_created_at INTEGER, external_updated_at INTEGER, external_confidence TEXT, semantic_review_json TEXT';
const learningEventSourceColumns = 'source_type TEXT, verification_signal INTEGER CHECK(verification_signal IN (0,1))';
const lessonDecisionSourceColumns = 'legacy_decision_id TEXT, external_source TEXT, external_created_at INTEGER, external_updated_at INTEGER, event_revision INTEGER, lesson_revision INTEGER, source_object_id TEXT REFERENCES evidence(id), source_revision INTEGER';
export const additionalEntityColumns: Record<string, string> = { memory: structuredMemoryColumns + ', valid_from INTEGER', lesson: lessonSourceColumns, learning_event: learningEventSourceColumns, lesson_decision: lessonDecisionSourceColumns };

function analysisTimestamp(value: string): string {
  return `COALESCE(CAST(ROUND((julianday(${value})-2440587.5)*86400000) AS INTEGER),0)`;
}
function analysisRunTimestamp(record = 'record_json'): string {
  return `MAX(${analysisTimestamp(`json_extract(${record},'$.finishedAt')`)},${analysisTimestamp(`json_extract(${record},'$.startedAt')`)})`;
}
function latestRunTimestamp(projectId: string): string {
  return `(SELECT COALESCE(MAX(${analysisRunTimestamp()}),0) FROM project_run_indexes WHERE project_id=${projectId})`;
}
function latestJournalTimestamp(projectId: string): string {
  return `(SELECT COALESCE(MAX(${analysisTimestamp('timestamp')}),0) FROM project_journal_entries WHERE project_id=${projectId})`;
}
function refreshRunAnalysisSource(projectId: string, oldTimestamp: string, newTimestamp: string): string {
  const latestRun = latestRunTimestamp(projectId);
  const recent = `MAX(${latestRun},${latestJournalTimestamp(projectId)})`;
  return `UPDATE project_analysis_sources SET revision=revision+1,
latest_run_at=CASE WHEN ${newTimestamp}>=latest_run_at THEN ${newTimestamp} WHEN ${oldTimestamp}=latest_run_at THEN ${latestRun} ELSE latest_run_at END,
recent_activity_at=CASE WHEN ${newTimestamp}>=recent_activity_at THEN ${newTimestamp} WHEN ${oldTimestamp}=latest_run_at THEN ${recent} ELSE recent_activity_at END
WHERE project_id=${projectId};`;
}
function refreshJournalAnalysisSource(projectId: string, oldTimestamp: string, newTimestamp: string): string {
  const recent = `MAX(${latestRunTimestamp(projectId)},${latestJournalTimestamp(projectId)})`;
  return `UPDATE project_analysis_sources SET revision=revision+1,
recent_activity_at=CASE WHEN ${newTimestamp}>=recent_activity_at THEN ${newTimestamp} WHEN ${oldTimestamp}=recent_activity_at THEN ${recent} ELSE recent_activity_at END
WHERE project_id=${projectId};`;
}
function touchProjectAnalysisSource(projectId: string): string {
  return `INSERT INTO project_analysis_sources(project_id,revision,run_count,latest_run_at,recent_activity_at) VALUES(${projectId},1,0,0,0)
ON CONFLICT(project_id) DO UPDATE SET revision=project_analysis_sources.revision+1;`;
}

export const unifiedSchemaMigrations = [{ version: 2, sql: `
CREATE TABLE migration_jobs(
 id TEXT PRIMARY KEY,actor_id TEXT NOT NULL REFERENCES actors(id),idempotency_key TEXT NOT NULL,
 input_hash TEXT NOT NULL,args_json TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('queued','running','interrupted','completed','completed_with_conflicts','failed')),
 progress_json TEXT NOT NULL,error TEXT,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,
 UNIQUE(actor_id,idempotency_key));
CREATE INDEX migration_jobs_pending ON migration_jobs(status,created_at);
` }, { version: 3, sql: structuredMemoryColumns.split(', ').map(column => `ALTER TABLE memories ADD COLUMN ${column};`).join('\n') }, { version: 4, sql: `ALTER TABLE memories ADD COLUMN valid_from INTEGER;
UPDATE memories SET valid_from=CAST(ROUND((julianday(json_extract(validity_json,'$.validFrom'))-2440587.5)*86400000) AS INTEGER) WHERE json_valid(validity_json) AND json_type(validity_json,'$.validFrom')='text';` }, { version: 5, sql: nullableConversationTable('conversation') + '\n' + nullableConversationTable('message') }, { version: 6, sql: `
CREATE TABLE migration_recycling(
 id TEXT PRIMARY KEY,plan_id TEXT NOT NULL,source_identity TEXT NOT NULL,source_key TEXT NOT NULL,
 source_hash TEXT NOT NULL,source_content_id TEXT NOT NULL REFERENCES contents(id),original_path TEXT NOT NULL,byte_count INTEGER NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('prepared','approved','moving','held','trashed','restoring','restored','changed')),
 error TEXT,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
CREATE INDEX migration_recycling_plan ON migration_recycling(plan_id);
` }, { version: 7, sql: `
ALTER TABLE growth_snapshots ADD COLUMN project_path TEXT NOT NULL DEFAULT '';
ALTER TABLE growth_snapshots ADD COLUMN error TEXT NOT NULL DEFAULT '';
ALTER TABLE growth_edges ADD COLUMN evidence TEXT NOT NULL DEFAULT '';
ALTER TABLE growth_signals ADD COLUMN source TEXT NOT NULL DEFAULT '';
ALTER TABLE growth_signals ADD COLUMN source_ref TEXT NOT NULL DEFAULT '';
ALTER TABLE growth_signals ADD COLUMN created_at INTEGER NOT NULL DEFAULT 0;
CREATE TABLE growth_module_labels(
 snapshot_id TEXT NOT NULL REFERENCES growth_snapshots(id),node_id TEXT NOT NULL,label TEXT NOT NULL,
 role TEXT NOT NULL,source TEXT NOT NULL,confidence REAL NOT NULL,updated_at INTEGER NOT NULL,
 PRIMARY KEY(snapshot_id,node_id));
CREATE TABLE growth_report_projection(
 project_id TEXT NOT NULL REFERENCES projects(id),key TEXT NOT NULL,value_json TEXT NOT NULL,updated_at INTEGER NOT NULL,
 PRIMARY KEY(project_id,key));
` }, { version: 8, sql: `
ALTER TABLE growth_snapshots ADD COLUMN payload_hash TEXT NOT NULL DEFAULT '';
` }, { version: 9, sql: `
CREATE TABLE project_journal_entries(
 execution_log_id INTEGER NOT NULL,project_id TEXT NOT NULL REFERENCES projects(id),
 idempotency_key TEXT NOT NULL,node_id TEXT NOT NULL,timestamp TEXT NOT NULL,agent_cli TEXT NOT NULL,
 command TEXT NOT NULL,output TEXT NOT NULL,status TEXT NOT NULL,
 PRIMARY KEY(project_id,execution_log_id),UNIQUE(project_id,idempotency_key));
CREATE INDEX project_journal_project_node ON project_journal_entries(project_id,node_id,execution_log_id DESC);
CREATE TABLE project_run_indexes(
 project_id TEXT NOT NULL REFERENCES projects(id),execution_log_id INTEGER NOT NULL,
 record_json TEXT NOT NULL,files_json TEXT NOT NULL,signals_json TEXT NOT NULL,updated_at INTEGER NOT NULL,
 PRIMARY KEY(project_id,execution_log_id));
CREATE TABLE project_run_artifacts(
 project_id TEXT NOT NULL REFERENCES projects(id),execution_log_id INTEGER NOT NULL,relative_path TEXT NOT NULL,
 content_id TEXT NOT NULL REFERENCES contents(id),sha256 TEXT NOT NULL,mime_type TEXT NOT NULL,updated_at INTEGER NOT NULL,
 PRIMARY KEY(project_id,execution_log_id,relative_path));
` }, { version: 10, sql: `
CREATE TABLE maintenance_tasks(
 id TEXT PRIMARY KEY,
 kind TEXT NOT NULL CHECK(kind IN ('migration_review','recycling_apply')),
 target_id TEXT,
 status TEXT NOT NULL CHECK(status IN ('ready','running','completed','failed','revoked')),
 error TEXT,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 valid_until INTEGER NOT NULL);
CREATE INDEX maintenance_tasks_status ON maintenance_tasks(status,updated_at);
` }, { version: 11, sql: `
CREATE TABLE maintenance_tasks_v11(
 id TEXT PRIMARY KEY,
 kind TEXT NOT NULL CHECK(kind IN ('migration_review','migration_apply','recycling_apply')),
 target_id TEXT,
 status TEXT NOT NULL CHECK(status IN ('ready','running','completed','failed','revoked')),
 error TEXT,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 valid_until INTEGER NOT NULL);
INSERT INTO maintenance_tasks_v11 SELECT * FROM maintenance_tasks;
DROP TABLE maintenance_tasks;
ALTER TABLE maintenance_tasks_v11 RENAME TO maintenance_tasks;
CREATE INDEX maintenance_tasks_status ON maintenance_tasks(status,updated_at);
` }, { version: 12, sql: lessonSourceColumns.split(', ').map(column => `ALTER TABLE lessons ADD COLUMN ${column};`).join('\n') + '\n' + learningEventSourceColumns.split(', ').map(column => `ALTER TABLE learning_events ADD COLUMN ${column};`).join('\n') + '\n' + lessonDecisionSourceColumns.split(', ').map(column => `ALTER TABLE lesson_decisions ADD COLUMN ${column};`).join('\n') + '\n' + nullableConversationTable('evidence') + `
CREATE TABLE lesson_decision_candidates(
 decision_id TEXT NOT NULL REFERENCES lesson_decisions(id),decision_revision INTEGER NOT NULL,ordinal INTEGER NOT NULL,
 project_id TEXT REFERENCES projects(id),lesson_id TEXT NOT NULL REFERENCES lessons(id),lesson_revision INTEGER,
 PRIMARY KEY(decision_id,decision_revision,ordinal),
 FOREIGN KEY(decision_id,project_id) REFERENCES lesson_decisions(id,project_id),
 FOREIGN KEY(decision_id,decision_revision) REFERENCES object_revisions(object_id,revision),
 FOREIGN KEY(lesson_id,lesson_revision) REFERENCES object_revisions(object_id,revision));
CREATE TRIGGER lesson_decision_candidates_scope BEFORE INSERT ON lesson_decision_candidates
 WHEN NOT EXISTS(SELECT 1 FROM lesson_decisions WHERE id=NEW.decision_id AND project_id IS NEW.project_id)
 OR NOT EXISTS(SELECT 1 FROM lessons WHERE id=NEW.lesson_id AND (project_id IS NULL OR project_id IS NEW.project_id))
 BEGIN SELECT RAISE(ABORT,'scope_mismatch'); END;
CREATE TABLE lesson_event_refs(
 lesson_id TEXT NOT NULL REFERENCES lessons(id),lesson_revision INTEGER NOT NULL,ordinal INTEGER NOT NULL,
 project_id TEXT REFERENCES projects(id),source_id TEXT NOT NULL,
 event_id TEXT REFERENCES learning_events(id),event_revision INTEGER,
 PRIMARY KEY(lesson_id,lesson_revision,ordinal),
 FOREIGN KEY(lesson_id,lesson_revision) REFERENCES object_revisions(object_id,revision),
 FOREIGN KEY(event_id,event_revision) REFERENCES object_revisions(object_id,revision),
 CHECK((event_id IS NULL)=(event_revision IS NULL)));
CREATE TRIGGER lesson_event_refs_scope BEFORE INSERT ON lesson_event_refs
 WHEN NOT EXISTS(SELECT 1 FROM lessons WHERE id=NEW.lesson_id AND project_id IS NEW.project_id)
 OR (NEW.event_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM learning_events WHERE id=NEW.event_id AND (project_id IS NULL OR project_id IS NEW.project_id)))
 BEGIN SELECT RAISE(ABORT,'scope_mismatch'); END;
CREATE TABLE legacy_lesson_sources(
 source_identity TEXT NOT NULL,project_id TEXT NOT NULL REFERENCES projects(id),legacy_lesson_id TEXT NOT NULL,
 object_id TEXT NOT NULL UNIQUE REFERENCES lessons(id),imported_revision INTEGER NOT NULL,
 source_updated_at INTEGER NOT NULL,source_key TEXT NOT NULL,
 PRIMARY KEY(source_identity,project_id,legacy_lesson_id),
 FOREIGN KEY(object_id,project_id) REFERENCES lessons(id,project_id));
CREATE TABLE run_digests(
 object_id TEXT PRIMARY KEY REFERENCES evidence(id),project_id TEXT NOT NULL REFERENCES projects(id),
 content_id TEXT NOT NULL REFERENCES contents(id),node_key TEXT NOT NULL,run_kind TEXT NOT NULL,
 run_key TEXT NOT NULL,finished_at TEXT NOT NULL,execution_log_id INTEGER NOT NULL,
 UNIQUE(object_id,project_id));
CREATE INDEX run_digests_project ON run_digests(project_id,finished_at DESC,object_id);
CREATE TABLE run_digest_generations(
 project_id TEXT PRIMARY KEY REFERENCES projects(id),revision INTEGER NOT NULL);
CREATE TABLE run_digest_sources(
 project_id TEXT NOT NULL REFERENCES projects(id),source_key TEXT NOT NULL,object_id TEXT NOT NULL,
 projection_object_id TEXT NOT NULL UNIQUE REFERENCES evidence(id),
 source_hash TEXT NOT NULL,PRIMARY KEY(project_id,source_key),UNIQUE(object_id),
 FOREIGN KEY(object_id,project_id) REFERENCES run_digests(object_id,project_id));
CREATE TABLE run_digest_signals(
 project_id TEXT NOT NULL,object_id TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('file','tag')),ordinal INTEGER NOT NULL,
 value TEXT NOT NULL,PRIMARY KEY(object_id,kind,ordinal),
 FOREIGN KEY(object_id,project_id) REFERENCES run_digests(object_id,project_id));
CREATE INDEX run_digest_signals_lookup ON run_digest_signals(project_id,object_id,kind,ordinal,value);
CREATE TABLE run_digest_index_sources(
 project_id TEXT NOT NULL,execution_log_id INTEGER NOT NULL,object_id TEXT NOT NULL REFERENCES run_digests(object_id),
 PRIMARY KEY(project_id,execution_log_id),
 FOREIGN KEY(project_id,execution_log_id) REFERENCES project_run_indexes(project_id,execution_log_id));
CREATE TABLE project_journal_sources(
 project_id TEXT NOT NULL,execution_log_id INTEGER NOT NULL,object_id TEXT NOT NULL UNIQUE REFERENCES evidence(id),
 PRIMARY KEY(project_id,execution_log_id),
 FOREIGN KEY(project_id,execution_log_id) REFERENCES project_journal_entries(project_id,execution_log_id));
CREATE TABLE notification_deliveries(
 id TEXT PRIMARY KEY,intent_id TEXT NOT NULL UNIQUE,channel TEXT NOT NULL CHECK(channel='telegram'),
 object_id TEXT NOT NULL UNIQUE REFERENCES evidence(id),original_hash TEXT NOT NULL,message_hash TEXT NOT NULL,
 payload_content_id TEXT NOT NULL REFERENCES contents(id),response_content_id TEXT REFERENCES contents(id),
 state TEXT NOT NULL CHECK(state IN ('queued','delivered','cancelled','failed')),
 revision INTEGER NOT NULL DEFAULT 1,error TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
CREATE INDEX notification_deliveries_pending ON notification_deliveries(channel,state,created_at,id);
CREATE TABLE automation_deliveries(
 id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),intent_id TEXT NOT NULL,
 object_id TEXT NOT NULL UNIQUE REFERENCES evidence(id),kind TEXT NOT NULL CHECK(kind IN ('notification','sound')),event_trigger TEXT NOT NULL DEFAULT '',event_action TEXT NOT NULL DEFAULT '',
 payload_content_id TEXT NOT NULL REFERENCES contents(id),state TEXT NOT NULL CHECK(state IN ('queued','claimed','delivered','cancelled')),
 revision INTEGER NOT NULL DEFAULT 1,owner_id TEXT,owner_pid INTEGER,owner_birth TEXT,claim_token TEXT,claimed_at INTEGER,
 error TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,
 UNIQUE(project_id,intent_id));
CREATE INDEX automation_deliveries_pending ON automation_deliveries(state,created_at,id);
CREATE INDEX automation_deliveries_owner ON automation_deliveries(owner_pid,owner_birth,owner_id) WHERE state='claimed';
CREATE TABLE automation_ui_owners(
 pid INTEGER NOT NULL,birth TEXT NOT NULL,owner_id TEXT NOT NULL,active INTEGER NOT NULL CHECK(active IN (0,1)),
 PRIMARY KEY(pid,birth));
CREATE TABLE automation_delivery_receipts(
 delivery_id TEXT NOT NULL REFERENCES automation_deliveries(id),claim_token TEXT NOT NULL,state TEXT NOT NULL,
 content_id TEXT NOT NULL REFERENCES contents(id),PRIMARY KEY(delivery_id,claim_token,state));
CREATE TABLE run_control(
 run_id TEXT PRIMARY KEY REFERENCES runs(id),
 project_id TEXT NOT NULL REFERENCES projects(id),execution_log_id INTEGER NOT NULL CHECK(execution_log_id>0),
 node_key TEXT NOT NULL,generation INTEGER NOT NULL DEFAULT 1 CHECK(generation>0),
 checkpoint_sequence INTEGER NOT NULL DEFAULT 0 CHECK(checkpoint_sequence>=0),
 current_turn_id TEXT NOT NULL REFERENCES turns(id),metadata_content_id TEXT NOT NULL REFERENCES contents(id),
 binding_content_id TEXT REFERENCES contents(id),process_pid INTEGER,process_birth TEXT,child_pid INTEGER,child_birth TEXT,
 delivery_pending INTEGER NOT NULL DEFAULT 0 CHECK(delivery_pending IN (0,1)),delivery_owner_id TEXT,delivery_pid INTEGER,delivery_birth TEXT,
 recovery_needed INTEGER NOT NULL DEFAULT 0 CHECK(recovery_needed IN (0,1)),
 UNIQUE(project_id,execution_log_id),
 FOREIGN KEY(run_id,project_id) REFERENCES runs(id,project_id),
 FOREIGN KEY(current_turn_id,project_id) REFERENCES turns(id,project_id));
CREATE INDEX run_control_project ON run_control(project_id,execution_log_id DESC);
CREATE INDEX run_control_recovery ON run_control(recovery_needed);
CREATE TABLE run_control_revisions(
 run_id TEXT NOT NULL REFERENCES runs(id),revision INTEGER NOT NULL,
 generation INTEGER NOT NULL,checkpoint_sequence INTEGER NOT NULL,current_turn_id TEXT NOT NULL REFERENCES turns(id),
 metadata_content_id TEXT NOT NULL REFERENCES contents(id),binding_content_id TEXT REFERENCES contents(id),process_pid INTEGER,process_birth TEXT,child_pid INTEGER,child_birth TEXT,recovery_needed INTEGER NOT NULL,
 delivery_pending INTEGER NOT NULL,delivery_owner_id TEXT,delivery_pid INTEGER,delivery_birth TEXT,
 PRIMARY KEY(run_id,revision),FOREIGN KEY(run_id,revision) REFERENCES object_revisions(object_id,revision) DEFERRABLE INITIALLY DEFERRED);
CREATE TABLE run_documents(
 run_id TEXT NOT NULL REFERENCES runs(id),purpose TEXT NOT NULL,object_id TEXT NOT NULL UNIQUE REFERENCES evidence(id),
 PRIMARY KEY(run_id,purpose));
CREATE TABLE run_turn_journals(
 project_id TEXT NOT NULL REFERENCES projects(id),run_id TEXT NOT NULL REFERENCES runs(id),
 turn_id TEXT NOT NULL REFERENCES turns(id),execution_log_id INTEGER NOT NULL,
 PRIMARY KEY(project_id,turn_id),UNIQUE(project_id,execution_log_id),
 FOREIGN KEY(run_id,project_id) REFERENCES runs(id,project_id),
 FOREIGN KEY(turn_id,project_id) REFERENCES turns(id,project_id),
 FOREIGN KEY(project_id,execution_log_id) REFERENCES project_journal_entries(project_id,execution_log_id));
CREATE TABLE run_consumer_leases(
 run_id TEXT PRIMARY KEY REFERENCES runs(id),owner_id TEXT NOT NULL,pid INTEGER NOT NULL,birth TEXT NOT NULL,
 token TEXT NOT NULL,generation INTEGER NOT NULL,source_revision INTEGER NOT NULL,
 turn_id TEXT NOT NULL REFERENCES turns(id),checkpoint_sequence INTEGER NOT NULL,head_revision INTEGER NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('claimed','released','committed')));
CREATE TABLE run_consumer_sources(
 run_id TEXT NOT NULL REFERENCES runs(id),project_id TEXT NOT NULL REFERENCES projects(id),
 turn_id TEXT NOT NULL REFERENCES turns(id),checkpoint_sequence INTEGER NOT NULL,source_revision INTEGER NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('queued','committed')),
 PRIMARY KEY(run_id,source_revision),UNIQUE(run_id,turn_id,checkpoint_sequence),
 FOREIGN KEY(run_id,source_revision) REFERENCES object_revisions(object_id,revision) DEFERRABLE INITIALLY DEFERRED,
 FOREIGN KEY(run_id,project_id) REFERENCES runs(id,project_id),FOREIGN KEY(turn_id,project_id) REFERENCES turns(id,project_id));
CREATE INDEX run_consumer_sources_pending ON run_consumer_sources(state,project_id);
CREATE TABLE run_settlements(
 run_id TEXT NOT NULL REFERENCES runs(id),turn_id TEXT NOT NULL REFERENCES turns(id),checkpoint_sequence INTEGER NOT NULL,
 project_id TEXT NOT NULL REFERENCES projects(id),execution_log_id INTEGER NOT NULL,source_revision INTEGER NOT NULL,
 payload_content_id TEXT NOT NULL REFERENCES contents(id),digest_content_id TEXT NOT NULL REFERENCES contents(id),
 handoff_content_id TEXT REFERENCES contents(id),learning_event_id TEXT REFERENCES learning_events(id),committed_at INTEGER NOT NULL,
 PRIMARY KEY(run_id,turn_id,checkpoint_sequence),
 FOREIGN KEY(run_id,project_id) REFERENCES runs(id,project_id),
 FOREIGN KEY(turn_id,project_id) REFERENCES turns(id,project_id));
CREATE INDEX run_settlements_project ON run_settlements(project_id,committed_at DESC,run_id,turn_id,checkpoint_sequence);
CREATE TABLE project_step_memory(
 project_id TEXT NOT NULL REFERENCES projects(id),node_key TEXT NOT NULL,content_id TEXT NOT NULL REFERENCES contents(id),revision INTEGER NOT NULL,
 PRIMARY KEY(project_id,node_key));
CREATE TABLE project_step_memory_state(
 project_id TEXT PRIMARY KEY REFERENCES projects(id),revision INTEGER NOT NULL CHECK(revision>0));
CREATE TABLE project_step_memory_revisions(
 project_id TEXT NOT NULL REFERENCES projects(id),node_key TEXT NOT NULL,revision INTEGER NOT NULL,
 content_id TEXT NOT NULL REFERENCES contents(id),handoff_cursor INTEGER NOT NULL,
 object_id TEXT NOT NULL REFERENCES evidence(id),metadata_object_id TEXT NOT NULL REFERENCES evidence(id),
 source_refs_content_id TEXT NOT NULL REFERENCES contents(id),
 PRIMARY KEY(project_id,node_key,revision));
CREATE TABLE step_memory_sources(
 project_id TEXT NOT NULL REFERENCES projects(id),node_key TEXT NOT NULL,source_key TEXT NOT NULL,
 object_id TEXT NOT NULL REFERENCES evidence(id),source_hash TEXT NOT NULL,entry_count INTEGER NOT NULL CHECK(entry_count>=0),
 format TEXT NOT NULL CHECK(format IN ('json','md')),PRIMARY KEY(project_id,node_key,source_key),
 FOREIGN KEY(object_id,project_id) REFERENCES evidence(id,project_id));
CREATE TABLE step_memory_field_origins(
 project_id TEXT NOT NULL REFERENCES projects(id),node_key TEXT NOT NULL,field TEXT NOT NULL,
 origin TEXT NOT NULL CHECK(origin IN ('default','user','import')),source_key TEXT,source_hash TEXT,
 PRIMARY KEY(project_id,node_key,field));
CREATE TABLE step_handoffs(
 project_id TEXT NOT NULL REFERENCES projects(id),node_key TEXT NOT NULL,run_id TEXT NOT NULL REFERENCES runs(id),
 turn_id TEXT NOT NULL REFERENCES turns(id),checkpoint_sequence INTEGER NOT NULL,content_id TEXT NOT NULL REFERENCES contents(id),
 PRIMARY KEY(project_id,run_id,turn_id),FOREIGN KEY(run_id,project_id) REFERENCES runs(id,project_id),
 FOREIGN KEY(turn_id,project_id) REFERENCES turns(id,project_id));
CREATE INDEX step_handoffs_node ON step_handoffs(project_id,node_key);
CREATE TABLE run_effects(
 id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),run_id TEXT NOT NULL REFERENCES runs(id),
 turn_id TEXT NOT NULL REFERENCES turns(id),checkpoint_sequence INTEGER NOT NULL,execution_log_id INTEGER NOT NULL,source_revision INTEGER NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('roadmap','review','revision','refresh','telegram','automation','flow')),
 payload_content_id TEXT NOT NULL REFERENCES contents(id),state TEXT NOT NULL CHECK(state IN ('queued','claimed','done')),
 owner_id TEXT NOT NULL DEFAULT '',pid INTEGER NOT NULL DEFAULT 0,birth TEXT NOT NULL DEFAULT '',token TEXT NOT NULL DEFAULT '',
 error TEXT NOT NULL DEFAULT '',completed_at INTEGER,
 UNIQUE(run_id,turn_id,checkpoint_sequence,kind),
 FOREIGN KEY(run_id,project_id) REFERENCES runs(id,project_id),FOREIGN KEY(turn_id,project_id) REFERENCES turns(id,project_id),
 FOREIGN KEY(run_id,turn_id,checkpoint_sequence) REFERENCES run_settlements(run_id,turn_id,checkpoint_sequence));
CREATE INDEX run_effects_pending ON run_effects(state,project_id);
CREATE INDEX run_delivery_pending ON run_control(delivery_pending,project_id);
CREATE TABLE run_launch_intents(
 project_id TEXT NOT NULL REFERENCES projects(id),launch_intent_id TEXT NOT NULL,run_id TEXT NOT NULL UNIQUE REFERENCES runs(id),
 PRIMARY KEY(project_id,launch_intent_id),FOREIGN KEY(run_id,project_id) REFERENCES runs(id,project_id));
CREATE TABLE run_input_materializations(
 run_id TEXT NOT NULL REFERENCES runs(id),project_id TEXT NOT NULL REFERENCES projects(id),generation INTEGER NOT NULL,
 path TEXT NOT NULL UNIQUE,sha256 TEXT NOT NULL,size INTEGER NOT NULL,evidence_id TEXT NOT NULL REFERENCES evidence(id),
 input_content_id TEXT NOT NULL REFERENCES contents(id),written INTEGER NOT NULL DEFAULT 0,
 state TEXT NOT NULL CHECK(state IN ('active','released')),PRIMARY KEY(run_id,generation),
 FOREIGN KEY(run_id,project_id) REFERENCES runs(id,project_id));
CREATE INDEX run_input_materializations_active ON run_input_materializations(state,run_id,generation);
CREATE TABLE flow_control(
 project_id TEXT NOT NULL REFERENCES projects(id),flow_id TEXT NOT NULL,task_id TEXT NOT NULL REFERENCES tasks(id),
 object_id TEXT NOT NULL UNIQUE REFERENCES evidence(id),PRIMARY KEY(project_id,flow_id),
 FOREIGN KEY(task_id,project_id) REFERENCES tasks(id,project_id));
CREATE TABLE flow_loop_details(
 project_id TEXT NOT NULL,flow_id TEXT NOT NULL,loop_id TEXT NOT NULL,loop_object_id TEXT NOT NULL UNIQUE REFERENCES workflow_loops(id),
 evidence_object_id TEXT NOT NULL UNIQUE REFERENCES evidence(id),PRIMARY KEY(project_id,flow_id,loop_id),
 FOREIGN KEY(project_id,flow_id) REFERENCES flow_control(project_id,flow_id),
 FOREIGN KEY(loop_object_id,project_id) REFERENCES workflow_loops(id,project_id),FOREIGN KEY(evidence_object_id,project_id) REFERENCES evidence(id,project_id));
CREATE TABLE flow_role_runs(
 project_id TEXT NOT NULL,flow_id TEXT NOT NULL,loop_id TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('planner','builder','verifier')),
 attempt INTEGER NOT NULL CHECK(attempt>=0),run_id TEXT NOT NULL UNIQUE REFERENCES runs(id),
 PRIMARY KEY(project_id,flow_id,loop_id,role,attempt),FOREIGN KEY(project_id,flow_id,loop_id) REFERENCES flow_loop_details(project_id,flow_id,loop_id),
 FOREIGN KEY(run_id,project_id) REFERENCES runs(id,project_id));
CREATE TABLE flow_revisions(
 object_id TEXT NOT NULL REFERENCES evidence(id),revision INTEGER NOT NULL,loop_versions_content_id TEXT NOT NULL REFERENCES contents(id),
 PRIMARY KEY(object_id,revision),FOREIGN KEY(object_id,revision) REFERENCES object_revisions(object_id,revision) DEFERRABLE INITIALLY DEFERRED);
` }, { version: 13, sql: `
CREATE TABLE run_index_import_sources(
 project_id TEXT NOT NULL,execution_log_id INTEGER NOT NULL,source_identity TEXT NOT NULL,
 source_key TEXT NOT NULL,source_hash TEXT NOT NULL,index_hash TEXT NOT NULL,
 priority INTEGER NOT NULL CHECK(priority IN (0,10,20)),
 PRIMARY KEY(project_id,execution_log_id),
 FOREIGN KEY(project_id,execution_log_id) REFERENCES project_run_indexes(project_id,execution_log_id));
` }, { version: 14, sql: `
ALTER TABLE migration_recycling ADD COLUMN authorized_path TEXT;
ALTER TABLE migration_recycling ADD COLUMN restore_path TEXT;
` }, { version: 15, sql: `
CREATE TABLE recycling_restore_stages(
 item_id TEXT PRIMARY KEY REFERENCES migration_recycling(id),directory TEXT NOT NULL UNIQUE,
 device TEXT NOT NULL,inode TEXT NOT NULL);
` }, { version: 16, sql: `
CREATE TABLE recycling_restore_intents(
 id TEXT PRIMARY KEY,item_id TEXT NOT NULL REFERENCES migration_recycling(id),directory TEXT NOT NULL UNIQUE,
 status TEXT NOT NULL CHECK(status IN ('planned','owned','ownership_unknown','cleaned')),
 device TEXT,inode TEXT,created_at INTEGER NOT NULL,
 CHECK((device IS NULL)=(inode IS NULL)));
CREATE INDEX recycling_restore_intents_item ON recycling_restore_intents(item_id,status,created_at);
CREATE INDEX recycling_restore_intents_conflicts ON recycling_restore_intents(created_at,id) WHERE status='ownership_unknown';
` }, { version: 17, sql: `
CREATE TABLE report_versions(
 ordinal INTEGER PRIMARY KEY AUTOINCREMENT,object_id TEXT NOT NULL REFERENCES reports(id),revision INTEGER NOT NULL,
 project_id TEXT NOT NULL REFERENCES projects(id),task_id TEXT NOT NULL REFERENCES tasks(id),turn_id TEXT NOT NULL REFERENCES turns(id),
 run_id TEXT REFERENCES runs(id),content_id TEXT NOT NULL REFERENCES contents(id),sha256 TEXT NOT NULL,
 metadata_json TEXT NOT NULL,recorded_at INTEGER NOT NULL,
 UNIQUE(object_id,revision),FOREIGN KEY(object_id,revision) REFERENCES object_revisions(object_id,revision),
 FOREIGN KEY(object_id,project_id) REFERENCES reports(id,project_id),
 FOREIGN KEY(task_id,project_id) REFERENCES tasks(id,project_id),FOREIGN KEY(turn_id,project_id) REFERENCES turns(id,project_id));
CREATE INDEX report_versions_project_task ON report_versions(project_id,task_id,turn_id,ordinal);
CREATE INDEX events_subject_content ON events(subject_id,content_id);
` }, { version: 18, sql: `
CREATE TABLE turns_historical(id TEXT PRIMARY KEY,object_kind TEXT NOT NULL DEFAULT 'turn' CHECK(object_kind='turn'),project_id TEXT NOT NULL,
 ${entityDefinitions.turn.columns.replace('request_content_id TEXT NOT NULL', 'request_content_id TEXT').replace('started_at INTEGER NOT NULL', 'started_at INTEGER')},
 UNIQUE(id,project_id),FOREIGN KEY(id,object_kind) REFERENCES objects(id,kind),FOREIGN KEY(id,project_id) REFERENCES objects(id,project_id),
 FOREIGN KEY(task_id,project_id) REFERENCES tasks(id,project_id),UNIQUE(task_id,sequence));
INSERT INTO turns_historical SELECT * FROM turns;
DROP TRIGGER messages_turn_id_scope_insert;
DROP TRIGGER messages_turn_id_scope_update;
DROP TABLE turns;
ALTER TABLE turns_historical RENAME TO turns;
CREATE TRIGGER messages_turn_id_scope_insert BEFORE INSERT ON messages WHEN EXISTS(SELECT 1 FROM turns WHERE id=NEW.turn_id AND project_id IS NOT NEW.project_id) BEGIN SELECT RAISE(ABORT,'scope_mismatch'); END;
CREATE TRIGGER messages_turn_id_scope_update BEFORE UPDATE OF turn_id ON messages WHEN EXISTS(SELECT 1 FROM turns WHERE id=NEW.turn_id AND project_id IS NOT NEW.project_id) BEGIN SELECT RAISE(ABORT,'scope_mismatch'); END;
CREATE TRIGGER turns_scope_insert BEFORE INSERT ON turns WHEN NOT EXISTS(SELECT 1 FROM objects WHERE id=NEW.id AND project_id IS NEW.project_id) BEGIN SELECT RAISE(ABORT,'scope_mismatch'); END;
CREATE TRIGGER turns_scope_update BEFORE UPDATE OF project_id ON turns WHEN NEW.project_id IS NOT OLD.project_id BEGIN SELECT RAISE(ABORT,'immutable_scope'); END;
CREATE INDEX turns_scope ON turns(project_id);
CREATE TABLE legacy_report_tasks(
 project_id TEXT NOT NULL REFERENCES projects(id),legacy_task_id TEXT NOT NULL,task_id TEXT NOT NULL UNIQUE REFERENCES tasks(id),
 source_identity TEXT NOT NULL,source_key TEXT NOT NULL,started_at TEXT NOT NULL,title_preview TEXT NOT NULL,executions_json TEXT NOT NULL,
 PRIMARY KEY(project_id,legacy_task_id),UNIQUE(source_identity,source_key),FOREIGN KEY(task_id,project_id) REFERENCES tasks(id,project_id));
CREATE TABLE legacy_report_turns(
 project_id TEXT NOT NULL REFERENCES projects(id),task_id TEXT NOT NULL REFERENCES tasks(id),execution_log_id INTEGER NOT NULL,
 legacy_sequence INTEGER NOT NULL,turn_id TEXT NOT NULL UNIQUE REFERENCES turns(id),
 PRIMARY KEY(project_id,task_id,execution_log_id,legacy_sequence),FOREIGN KEY(turn_id,project_id) REFERENCES turns(id,project_id));
CREATE TABLE report_version_sources(
 object_id TEXT NOT NULL,revision INTEGER NOT NULL,source_identity TEXT NOT NULL,source_key TEXT NOT NULL,source_hash TEXT NOT NULL,
 source_content_id TEXT NOT NULL REFERENCES contents(id),source_capture_revision INTEGER NOT NULL,source_created_at TEXT NOT NULL,
 PRIMARY KEY(object_id,revision),FOREIGN KEY(object_id,revision) REFERENCES report_versions(object_id,revision));
CREATE TABLE report_source_generations(project_id TEXT PRIMARY KEY REFERENCES projects(id),revision INTEGER NOT NULL);
` }, { version: 19, sql: `
ALTER TABLE growth_report_projection ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;
` }, { version: 20, sql: `
CREATE TABLE learning_review_controls(
 batch_id TEXT PRIMARY KEY REFERENCES review_batches(id),request_project_id TEXT NOT NULL REFERENCES projects(id),
 run_key TEXT NOT NULL UNIQUE,input_content_id TEXT NOT NULL REFERENCES contents(id),run_id TEXT UNIQUE REFERENCES runs(id));
` }, { version: 21, sql: `
CREATE TABLE legacy_learning_review_controls(
 batch_id TEXT PRIMARY KEY REFERENCES review_batches(id),input_content_id TEXT NOT NULL REFERENCES contents(id),
 source_identity TEXT NOT NULL,source_key TEXT NOT NULL,UNIQUE(source_identity,source_key));
` }, { version: 22, sql: `
CREATE TABLE legacy_learning_review_cursor_inputs(
 source_identity TEXT NOT NULL,cursor_hash TEXT NOT NULL,run_key TEXT NOT NULL,
 cursor_id TEXT NOT NULL REFERENCES settings(id),cursor_revision INTEGER NOT NULL,
 input_content_id TEXT NOT NULL REFERENCES contents(id),PRIMARY KEY(source_identity,cursor_hash),
 FOREIGN KEY(cursor_id,cursor_revision) REFERENCES object_revisions(object_id,revision));
` }, { version: 23, sql: `
CREATE INDEX requests_migration_capture_key ON requests(idempotency_key)
 WHERE idempotency_key>='migration-capture:' AND idempotency_key<'migration-capture;';
CREATE TABLE migration_source_json_versions(
 source_identity TEXT NOT NULL,source_key TEXT NOT NULL,capture_revision INTEGER NOT NULL,
 content_id TEXT NOT NULL REFERENCES contents(id),transport_hash TEXT NOT NULL,json_hash TEXT,
 request_id TEXT NOT NULL REFERENCES requests(id),PRIMARY KEY(source_identity,source_key,capture_revision));
CREATE INDEX migration_source_json_hash ON migration_source_json_versions(source_identity,source_key,json_hash,capture_revision);
CREATE TABLE migration_source_json_heads(
 source_identity TEXT NOT NULL,source_key TEXT NOT NULL,through_revision INTEGER NOT NULL,
 PRIMARY KEY(source_identity,source_key));
` }, { version: 24, sql: `
ALTER TABLE projects ADD COLUMN notes_content_id TEXT REFERENCES contents(id);
` }, { version: 25, sql: `
CREATE TABLE capability_registry(
 kind TEXT NOT NULL CHECK(kind IN ('skill','mcp','enhancement')),legacy_id TEXT NOT NULL,
 integration_id TEXT NOT NULL UNIQUE REFERENCES integrations(id),
 PRIMARY KEY(kind,legacy_id));
CREATE INDEX capability_registry_kind ON capability_registry(kind,integration_id);
` }, { version: 26, sql: `
CREATE TABLE project_journal_links(
 project_id TEXT NOT NULL,execution_log_id INTEGER NOT NULL,node_id TEXT NOT NULL,linked_at TEXT NOT NULL,
 PRIMARY KEY(project_id,execution_log_id,node_id),
 FOREIGN KEY(project_id,execution_log_id) REFERENCES project_journal_entries(project_id,execution_log_id));
CREATE INDEX project_journal_links_node ON project_journal_links(project_id,node_id,execution_log_id DESC);
` }, { version: 27, sql: `
CREATE TABLE schedule_bindings(
 external_id TEXT PRIMARY KEY,schedule_id TEXT NOT NULL UNIQUE REFERENCES schedules(id));
CREATE TABLE scheduled_occurrences(
 id TEXT PRIMARY KEY,schedule_id TEXT NOT NULL REFERENCES schedules(id),occurrence_key TEXT NOT NULL,
 due_at INTEGER NOT NULL,payload_content_id TEXT NOT NULL REFERENCES contents(id),
 status TEXT NOT NULL CHECK(status IN ('pending','running','completed','failed','cancelled')),
 attempts INTEGER NOT NULL DEFAULT 0,generation INTEGER NOT NULL DEFAULT 0,
 owner_id TEXT,owner_pid INTEGER,owner_birth TEXT,claim_token TEXT,lease_expires_at INTEGER,error TEXT NOT NULL DEFAULT '',
 created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,UNIQUE(schedule_id,occurrence_key));
CREATE INDEX scheduled_occurrences_due ON scheduled_occurrences(status,due_at,id);
ALTER TABLE inbox ADD COLUMN generation INTEGER NOT NULL DEFAULT 0;
ALTER TABLE inbox ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;
ALTER TABLE inbox ADD COLUMN owner_id TEXT;
ALTER TABLE inbox ADD COLUMN owner_pid INTEGER;
ALTER TABLE inbox ADD COLUMN owner_birth TEXT;
ALTER TABLE inbox ADD COLUMN claim_token TEXT;
ALTER TABLE inbox ADD COLUMN claimed_at INTEGER;
` }, { version: 28, sql: `
CREATE TABLE runtime_instance_bindings(
 runtime_id TEXT PRIMARY KEY,instance_id TEXT NOT NULL UNIQUE REFERENCES runtime_instances(id));
` }, { version: 29, sql: `
CREATE TABLE notification_delivery_attempts(
 delivery_id TEXT NOT NULL REFERENCES notification_deliveries(id),attempt_token TEXT NOT NULL UNIQUE,
 delivery_revision INTEGER NOT NULL,state TEXT NOT NULL CHECK(state IN ('started','retryable','confirmed')),
 response_content_id TEXT REFERENCES contents(id),error TEXT NOT NULL DEFAULT '',started_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,
 PRIMARY KEY(delivery_id,delivery_revision));
` }, { version: 30, sql: `
CREATE TABLE inbox_action_attempts(
 channel TEXT NOT NULL,source_id TEXT NOT NULL,action TEXT NOT NULL,claim_token TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state='started'),started_at INTEGER NOT NULL,
 PRIMARY KEY(channel,source_id,action),
 FOREIGN KEY(channel,source_id) REFERENCES inbox(channel,source_id));
` }, { version: 31, sql: `
CREATE TABLE inbox_action_outcomes(
 channel TEXT NOT NULL,source_id TEXT NOT NULL,action TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('confirmed','unknown')),updated_at INTEGER NOT NULL,
 PRIMARY KEY(channel,source_id,action),
 FOREIGN KEY(channel,source_id,action) REFERENCES inbox_action_attempts(channel,source_id,action));
` }, { version: 32, sql: `
CREATE TABLE diagnostic_events(
 sequence INTEGER PRIMARY KEY AUTOINCREMENT,kind TEXT NOT NULL CHECK(kind IN ('error','operation')),
 occurred_at TEXT NOT NULL,scope TEXT NOT NULL,payload_json TEXT NOT NULL);
CREATE INDEX diagnostic_events_recent ON diagnostic_events(kind,sequence DESC);
` }, { version: 33, sql: `
CREATE TABLE native_projection_receipts(
 projection_id TEXT PRIMARY KEY,setting_key TEXT NOT NULL,value_hash TEXT NOT NULL,created_at INTEGER NOT NULL);
CREATE INDEX native_projection_receipts_lookup ON native_projection_receipts(setting_key,value_hash,created_at DESC);
` }, { version: 34, sql: `
CREATE TABLE native_projection_consumptions(
 projection_id TEXT NOT NULL REFERENCES native_projection_receipts(projection_id),host_id TEXT NOT NULL,consumed_at INTEGER NOT NULL,
 PRIMARY KEY(projection_id,host_id));
` }, { version: 35, sql: `
ALTER TABLE runtime_instances ADD COLUMN process_birth TEXT NOT NULL DEFAULT '';
` }, { version: 36, sql: `
CREATE TABLE capability_operations(
 ordinal INTEGER PRIMARY KEY AUTOINCREMENT,id TEXT NOT NULL UNIQUE,
 kind TEXT NOT NULL CHECK(kind IN ('skill','mcp','enhancement')),
 action TEXT NOT NULL CHECK(action IN ('install','upgrade','enable','disable','uninstall')),
 target_id TEXT,request_key TEXT NOT NULL UNIQUE,status TEXT NOT NULL CHECK(status IN ('pending','running','succeeded','failed','stale')),
 result_path TEXT,run_id TEXT,expected_revision INTEGER NOT NULL DEFAULT 0,
 result_integration_id TEXT REFERENCES integrations(id),result_revision INTEGER,
 error TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
CREATE INDEX capability_operations_active ON capability_operations(status,ordinal);
CREATE INDEX capability_operations_target ON capability_operations(kind,target_id,ordinal DESC);
CREATE TABLE capability_operation_heads(
 kind TEXT NOT NULL CHECK(kind IN ('skill','mcp','enhancement')),target_id TEXT NOT NULL,
 operation_id TEXT NOT NULL UNIQUE REFERENCES capability_operations(id),operation_ordinal INTEGER NOT NULL,
 PRIMARY KEY(kind,target_id));
CREATE TABLE capability_evidence_versions(
 integration_id TEXT NOT NULL REFERENCES integrations(id),integration_revision INTEGER NOT NULL,
 purpose TEXT NOT NULL,evidence_id TEXT NOT NULL REFERENCES evidence(id),
 PRIMARY KEY(integration_id,integration_revision,purpose));
CREATE INDEX capability_evidence_purpose ON capability_evidence_versions(integration_id,purpose,integration_revision DESC);
` }, { version: 37, sql: `
CREATE TABLE capability_physical_operation_heads(
 kind TEXT NOT NULL CHECK(kind IN ('skill','mcp','enhancement')),target_id TEXT NOT NULL,
 operation_id TEXT NOT NULL UNIQUE REFERENCES capability_operations(id),operation_ordinal INTEGER NOT NULL,
 PRIMARY KEY(kind,target_id));
INSERT INTO capability_physical_operation_heads(kind,target_id,operation_id,operation_ordinal)
 SELECT kind,target_id,operation_id,operation_ordinal FROM capability_operation_heads;
` }, { version: 38, sql: `
ALTER TABLE capability_operations ADD COLUMN source_intent_json TEXT NOT NULL DEFAULT '{}';
` }, { version: 39, sql: `
CREATE TABLE roadmap_file_states(
 project_id TEXT PRIMARY KEY REFERENCES projects(id),binding_id TEXT NOT NULL UNIQUE REFERENCES file_bindings(id),
 accepted_content_id TEXT NOT NULL REFERENCES contents(id),accepted_hash TEXT NOT NULL,
 generation INTEGER NOT NULL DEFAULT 1,projected_generation INTEGER NOT NULL DEFAULT 1,
 pending_content_id TEXT REFERENCES contents(id),pending_hash TEXT,last_error TEXT NOT NULL DEFAULT '',
 CHECK((pending_content_id IS NULL)=(pending_hash IS NULL)));
CREATE TABLE roadmap_node_fields(
 node_id TEXT PRIMARY KEY REFERENCES roadmap_nodes(id),dependencies_text TEXT NOT NULL DEFAULT '',
 created_at_text TEXT NOT NULL DEFAULT '',completed_at_text TEXT NOT NULL DEFAULT '');
` }, { version: 40, sql: `
ALTER TABLE project_run_artifacts ADD COLUMN artifact_kind TEXT NOT NULL DEFAULT 'unclassified';
ALTER TABLE migration_items ADD COLUMN source_kind TEXT NOT NULL DEFAULT 'unclassified';
CREATE INDEX project_run_artifacts_kind ON project_run_artifacts(artifact_kind,project_id,execution_log_id);
CREATE INDEX project_run_artifacts_content ON project_run_artifacts(content_id);
CREATE INDEX migration_items_source_kind ON migration_items(source_kind,source_identity,source_key);
CREATE INDEX migration_items_content ON migration_items(source_content_id);
CREATE TABLE database_storage_maintenance(
 id TEXT PRIMARY KEY,started_at INTEGER NOT NULL,finished_at INTEGER,status TEXT NOT NULL CHECK(status IN ('running','completed','failed')),error TEXT NOT NULL,
 deleted_artifacts INTEGER NOT NULL,deleted_sources INTEGER NOT NULL,deleted_contents INTEGER NOT NULL,
 reclaimed_stored_bytes INTEGER NOT NULL,compacted INTEGER NOT NULL CHECK(compacted IN (0,1)),
 before_bytes INTEGER NOT NULL,after_bytes INTEGER NOT NULL,integrity TEXT NOT NULL);
CREATE TABLE database_storage_cleanup_candidates(
 content_id TEXT PRIMARY KEY,stored_byte_length INTEGER NOT NULL);
` }, { version: 41, sql: `
CREATE INDEX content_ref_object_revisions_content_id ON object_revisions(content_id);
CREATE INDEX content_ref_session_bindings_provider_context_content_id ON session_bindings(provider_context_content_id);
CREATE INDEX content_ref_log_chunks_content_id ON log_chunks(content_id);
CREATE INDEX content_ref_run_changes_after_content_id ON run_changes(after_content_id);
CREATE INDEX content_ref_run_changes_before_content_id ON run_changes(before_content_id);
CREATE INDEX content_ref_run_summaries_handoff_content_id ON run_summaries(handoff_content_id);
CREATE INDEX content_ref_run_summaries_summary_content_id ON run_summaries(summary_content_id);
CREATE INDEX content_ref_events_content_id ON events(content_id);
CREATE INDEX content_ref_requests_result_content_id ON requests(result_content_id);
CREATE INDEX content_ref_outbox_content_id ON outbox(content_id);
CREATE INDEX content_ref_inbox_content_id ON inbox(content_id);
CREATE INDEX content_ref_projections_content_id ON projections(content_id);
CREATE INDEX content_ref_projects_notes_content_id ON projects(notes_content_id);
CREATE INDEX content_ref_roadmap_nodes_agent_prompt_content_id ON roadmap_nodes(agent_prompt_content_id);
CREATE INDEX content_ref_assets_content_id ON assets(content_id);
CREATE INDEX content_ref_integrations_health_content_id ON integrations(health_content_id);
CREATE INDEX content_ref_integrations_config_content_id ON integrations(config_content_id);
CREATE INDEX content_ref_tasks_criteria_content_id ON tasks(criteria_content_id);
CREATE INDEX content_ref_tasks_original_request_content_id ON tasks(original_request_content_id);
CREATE INDEX content_ref_runs_prompt_content_id ON runs(prompt_content_id);
CREATE INDEX content_ref_runs_command_content_id ON runs(command_content_id);
CREATE INDEX content_ref_reports_content_id ON reports(content_id);
CREATE INDEX content_ref_workflow_loops_scoring_content_id ON workflow_loops(scoring_content_id);
CREATE INDEX content_ref_memories_content_id ON memories(content_id);
CREATE INDEX content_ref_review_batches_review_content_id ON review_batches(review_content_id);
CREATE INDEX content_ref_review_batches_proposal_content_id ON review_batches(proposal_content_id);
CREATE INDEX content_ref_applications_after_content_id ON applications(after_content_id);
CREATE INDEX content_ref_applications_before_content_id ON applications(before_content_id);
CREATE INDEX content_ref_policies_content_id ON policies(content_id);
CREATE INDEX content_ref_settings_content_id ON settings(content_id);
CREATE INDEX content_ref_schedules_task_template_content_id ON schedules(task_template_content_id);
CREATE INDEX content_ref_messages_content_id ON messages(content_id);
CREATE INDEX content_ref_migration_recycling_source_content_id ON migration_recycling(source_content_id);
CREATE INDEX content_ref_evidence_content_id ON evidence(content_id);
CREATE INDEX content_ref_run_digests_content_id ON run_digests(content_id);
CREATE INDEX content_ref_notification_deliveries_response_content_id ON notification_deliveries(response_content_id);
CREATE INDEX content_ref_notification_deliveries_payload_content_id ON notification_deliveries(payload_content_id);
CREATE INDEX content_ref_automation_deliveries_payload_content_id ON automation_deliveries(payload_content_id);
CREATE INDEX content_ref_automation_delivery_receipts_content_id ON automation_delivery_receipts(content_id);
CREATE INDEX content_ref_run_control_binding_content_id ON run_control(binding_content_id);
CREATE INDEX content_ref_run_control_metadata_content_id ON run_control(metadata_content_id);
CREATE INDEX content_ref_run_control_revisions_binding_content_id ON run_control_revisions(binding_content_id);
CREATE INDEX content_ref_run_control_revisions_metadata_content_id ON run_control_revisions(metadata_content_id);
CREATE INDEX content_ref_run_settlements_handoff_content_id ON run_settlements(handoff_content_id);
CREATE INDEX content_ref_run_settlements_digest_content_id ON run_settlements(digest_content_id);
CREATE INDEX content_ref_run_settlements_payload_content_id ON run_settlements(payload_content_id);
CREATE INDEX content_ref_project_step_memory_content_id ON project_step_memory(content_id);
CREATE INDEX content_ref_project_step_memory_revisions_source_refs_content_id ON project_step_memory_revisions(source_refs_content_id);
CREATE INDEX content_ref_project_step_memory_revisions_content_id ON project_step_memory_revisions(content_id);
CREATE INDEX content_ref_step_handoffs_content_id ON step_handoffs(content_id);
CREATE INDEX content_ref_run_effects_payload_content_id ON run_effects(payload_content_id);
CREATE INDEX content_ref_run_input_materializations_input_content_id ON run_input_materializations(input_content_id);
CREATE INDEX content_ref_flow_revisions_loop_versions_content_id ON flow_revisions(loop_versions_content_id);
CREATE INDEX content_ref_report_versions_content_id ON report_versions(content_id);
CREATE INDEX content_ref_turns_summary_content_id ON turns(summary_content_id);
CREATE INDEX content_ref_turns_request_content_id ON turns(request_content_id);
CREATE INDEX content_ref_report_version_sources_source_content_id ON report_version_sources(source_content_id);
CREATE INDEX content_ref_learning_review_controls_input_content_id ON learning_review_controls(input_content_id);
CREATE INDEX content_ref_legacy_learning_review_controls_input_content_id ON legacy_learning_review_controls(input_content_id);
CREATE INDEX content_ref_legacy_learning_review_cursor_inputs_input_content_id ON legacy_learning_review_cursor_inputs(input_content_id);
CREATE INDEX content_ref_migration_source_json_versions_content_id ON migration_source_json_versions(content_id);
CREATE INDEX content_ref_scheduled_occurrences_payload_content_id ON scheduled_occurrences(payload_content_id);
CREATE INDEX content_ref_notification_delivery_attempts_response_content_id ON notification_delivery_attempts(response_content_id);
CREATE INDEX content_ref_roadmap_file_states_pending_content_id ON roadmap_file_states(pending_content_id);
CREATE INDEX content_ref_roadmap_file_states_accepted_content_id ON roadmap_file_states(accepted_content_id);
` }, { version: 42, sql: `
CREATE INDEX events_request ON events(request_id);
` }, { version: 43, sql: `
CREATE INDEX migration_items_stage_source ON migration_items(stage,source_identity,source_key);
CREATE INDEX migration_recycling_source_receipt ON migration_recycling(source_identity,source_key,source_hash,status);
` }, { version: 44, sql: `
CREATE TABLE project_analysis_sources(
 project_id TEXT PRIMARY KEY REFERENCES projects(id),revision INTEGER NOT NULL,
 run_count INTEGER NOT NULL,latest_run_at INTEGER NOT NULL,recent_activity_at INTEGER NOT NULL);
INSERT INTO project_analysis_sources(project_id,revision,run_count,latest_run_at,recent_activity_at)
SELECT p.id,COALESCE(g.revision,0),
 (SELECT COUNT(*) FROM project_run_indexes i WHERE i.project_id=p.id),
 ${latestRunTimestamp('p.id')},
 MAX(
  ${latestRunTimestamp('p.id')},
  ${latestJournalTimestamp('p.id')}
 )
FROM projects p LEFT JOIN report_source_generations g ON g.project_id=p.id;
CREATE INDEX settings_namespace_owner_key ON settings(namespace,owner_scope,key,id);
CREATE TRIGGER project_analysis_run_insert AFTER INSERT ON project_run_indexes BEGIN
 INSERT INTO project_analysis_sources(project_id,revision,run_count,latest_run_at,recent_activity_at)
 VALUES(NEW.project_id,1,1,${analysisRunTimestamp('NEW.record_json')},${analysisRunTimestamp('NEW.record_json')})
 ON CONFLICT(project_id) DO UPDATE SET revision=project_analysis_sources.revision+1,run_count=project_analysis_sources.run_count+1,
 latest_run_at=MAX(project_analysis_sources.latest_run_at,excluded.latest_run_at),recent_activity_at=MAX(project_analysis_sources.recent_activity_at,excluded.recent_activity_at);
END;
CREATE TRIGGER project_analysis_run_update AFTER UPDATE ON project_run_indexes BEGIN
 ${refreshRunAnalysisSource('NEW.project_id', analysisRunTimestamp('OLD.record_json'), analysisRunTimestamp('NEW.record_json'))}
END;
CREATE TRIGGER project_analysis_run_delete AFTER DELETE ON project_run_indexes BEGIN
 UPDATE project_analysis_sources SET revision=revision+1,run_count=MAX(0,run_count-1),
 latest_run_at=CASE WHEN ${analysisRunTimestamp('OLD.record_json')}=latest_run_at THEN ${latestRunTimestamp('OLD.project_id')} ELSE latest_run_at END,
 recent_activity_at=CASE WHEN ${analysisRunTimestamp('OLD.record_json')}=latest_run_at THEN MAX(${latestRunTimestamp('OLD.project_id')},${latestJournalTimestamp('OLD.project_id')}) ELSE recent_activity_at END
 WHERE project_id=OLD.project_id;
END;
CREATE TRIGGER project_analysis_journal_insert AFTER INSERT ON project_journal_entries BEGIN
 INSERT INTO project_analysis_sources(project_id,revision,run_count,latest_run_at,recent_activity_at)
 VALUES(NEW.project_id,1,0,0,${analysisTimestamp('NEW.timestamp')})
 ON CONFLICT(project_id) DO UPDATE SET revision=project_analysis_sources.revision+1,recent_activity_at=MAX(project_analysis_sources.recent_activity_at,excluded.recent_activity_at);
END;
CREATE TRIGGER project_analysis_journal_update AFTER UPDATE ON project_journal_entries BEGIN
 ${refreshJournalAnalysisSource('NEW.project_id', analysisTimestamp('OLD.timestamp'), analysisTimestamp('NEW.timestamp'))}
END;
CREATE TRIGGER project_analysis_journal_delete AFTER DELETE ON project_journal_entries BEGIN
 UPDATE project_analysis_sources SET revision=revision+1,
 recent_activity_at=CASE WHEN ${analysisTimestamp('OLD.timestamp')}=recent_activity_at THEN MAX(${latestRunTimestamp('OLD.project_id')},${latestJournalTimestamp('OLD.project_id')}) ELSE recent_activity_at END
 WHERE project_id=OLD.project_id;
END;
CREATE TRIGGER project_analysis_link_insert AFTER INSERT ON project_journal_links BEGIN ${touchProjectAnalysisSource('NEW.project_id')} END;
CREATE TRIGGER project_analysis_link_update AFTER UPDATE ON project_journal_links BEGIN ${touchProjectAnalysisSource('NEW.project_id')} END;
CREATE TRIGGER project_analysis_link_delete AFTER DELETE ON project_journal_links BEGIN ${touchProjectAnalysisSource('OLD.project_id')} END;
CREATE TRIGGER project_analysis_control_insert AFTER INSERT ON run_control BEGIN ${touchProjectAnalysisSource('NEW.project_id')} END;
CREATE TRIGGER project_analysis_control_update AFTER UPDATE ON run_control BEGIN ${touchProjectAnalysisSource('NEW.project_id')} END;
CREATE TRIGGER project_analysis_control_delete AFTER DELETE ON run_control BEGIN ${touchProjectAnalysisSource('OLD.project_id')} END;
` }, { version: 45, sql: `
CREATE TABLE growth_snapshot_cleanup_plans(
 plan_id TEXT PRIMARY KEY REFERENCES evidence(id),database_id TEXT NOT NULL,snapshot_upper_bound INTEGER NOT NULL,
 snapshot_count INTEGER NOT NULL,latest_snapshot_id TEXT,manifest_hash TEXT NOT NULL,
 manifest_content_id TEXT NOT NULL REFERENCES contents(id),
 status TEXT NOT NULL CHECK(status IN ('prepared','applying','applied','invalidated')),
 invalidation_reason TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL,applied_at INTEGER);
CREATE TABLE growth_snapshot_cleanup_batches(
 plan_id TEXT NOT NULL REFERENCES growth_snapshot_cleanup_plans(plan_id),batch_index INTEGER NOT NULL,
 candidate_ids_content_id TEXT NOT NULL REFERENCES contents(id),receipt_content_id TEXT REFERENCES contents(id),
 status TEXT NOT NULL CHECK(status IN ('prepared','applied')),created_at INTEGER NOT NULL,applied_at INTEGER,
 PRIMARY KEY(plan_id,batch_index));
CREATE INDEX growth_snapshot_cleanup_plan_status ON growth_snapshot_cleanup_plans(status,created_at);
CREATE INDEX content_ref_growth_cleanup_plans_manifest ON growth_snapshot_cleanup_plans(manifest_content_id);
CREATE INDEX content_ref_growth_cleanup_batches_candidates ON growth_snapshot_cleanup_batches(candidate_ids_content_id);
CREATE INDEX content_ref_growth_cleanup_batches_receipt ON growth_snapshot_cleanup_batches(receipt_content_id);
` }, { version: 46, sql: `
CREATE TABLE growth_snapshot_semantic_index(
 snapshot_id TEXT PRIMARY KEY REFERENCES growth_snapshots(id) ON DELETE CASCADE,
 semantic_fingerprint TEXT NOT NULL,format_version INTEGER NOT NULL CHECK(format_version=1),indexed_at INTEGER NOT NULL);
CREATE INDEX growth_snapshot_semantic_fingerprint ON growth_snapshot_semantic_index(semantic_fingerprint,snapshot_id);
CREATE INDEX growth_signals_semantic_order ON growth_signals(snapshot_id,item_id,type,level,value,source,source_ref);
CREATE TRIGGER growth_snapshot_semantic_header_update AFTER UPDATE OF project_id,git_head,status,project_path,error ON growth_snapshots BEGIN
 DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id IN (OLD.id,NEW.id);
END;
CREATE TRIGGER growth_item_semantic_insert AFTER INSERT ON growth_items BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id=NEW.snapshot_id; END;
CREATE TRIGGER growth_item_semantic_update AFTER UPDATE ON growth_items BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id IN (OLD.snapshot_id,NEW.snapshot_id); END;
CREATE TRIGGER growth_item_semantic_delete AFTER DELETE ON growth_items BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id=OLD.snapshot_id; END;
CREATE TRIGGER growth_edge_semantic_insert AFTER INSERT ON growth_edges BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id=NEW.snapshot_id; END;
CREATE TRIGGER growth_edge_semantic_update AFTER UPDATE ON growth_edges BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id IN (OLD.snapshot_id,NEW.snapshot_id); END;
CREATE TRIGGER growth_edge_semantic_delete AFTER DELETE ON growth_edges BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id=OLD.snapshot_id; END;
CREATE TRIGGER growth_signal_semantic_insert AFTER INSERT ON growth_signals BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id=NEW.snapshot_id; END;
CREATE TRIGGER growth_signal_semantic_update AFTER UPDATE ON growth_signals BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id IN (OLD.snapshot_id,NEW.snapshot_id); END;
CREATE TRIGGER growth_signal_semantic_delete AFTER DELETE ON growth_signals BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id=OLD.snapshot_id; END;
CREATE TRIGGER growth_label_semantic_insert AFTER INSERT ON growth_module_labels BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id=NEW.snapshot_id; END;
CREATE TRIGGER growth_label_semantic_update AFTER UPDATE ON growth_module_labels BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id IN (OLD.snapshot_id,NEW.snapshot_id); END;
CREATE TRIGGER growth_label_semantic_delete AFTER DELETE ON growth_module_labels BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id=OLD.snapshot_id; END;
` }, { version: 47, sql: `
CREATE INDEX growth_items_parent ON growth_items(snapshot_id,parent_id);
` }, { version: 48, sql: `
CREATE TABLE pi_sessions(
 session_id TEXT PRIMARY KEY,conversation_id TEXT UNIQUE,created_at INTEGER NOT NULL,storage_version INTEGER NOT NULL DEFAULT 1,
 cwd TEXT,parent_session_id TEXT,legacy_parent_session_path TEXT,next_seq INTEGER NOT NULL DEFAULT 1 CHECK(next_seq>0),
 message_count INTEGER NOT NULL DEFAULT 0 CHECK(message_count>=0),usage_json TEXT NOT NULL,owner_generation INTEGER NOT NULL DEFAULT 1 CHECK(owner_generation>0));
CREATE TABLE pi_storage_ids(
 session_id TEXT NOT NULL REFERENCES pi_sessions(session_id) ON DELETE CASCADE,id TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('entry','usage')),
 PRIMARY KEY(session_id,id));
CREATE TABLE pi_entries(
 session_id TEXT NOT NULL,id TEXT NOT NULL,parent_id TEXT,seq INTEGER NOT NULL,timestamp INTEGER NOT NULL,
 type TEXT NOT NULL CHECK(type IN ('message','compaction','branch_summary','custom')),custom_type TEXT,payload_json TEXT NOT NULL,
 PRIMARY KEY(session_id,id),UNIQUE(session_id,seq),
 FOREIGN KEY(session_id,id) REFERENCES pi_storage_ids(session_id,id) ON DELETE CASCADE,
 FOREIGN KEY(session_id,parent_id) REFERENCES pi_entries(session_id,id));
CREATE INDEX pi_entries_scan ON pi_entries(session_id,seq);
CREATE INDEX pi_entries_parent ON pi_entries(session_id,parent_id,seq);
CREATE TABLE pi_usage(
 session_id TEXT NOT NULL,id TEXT NOT NULL,seq INTEGER NOT NULL,entry_id TEXT,adjustment INTEGER NOT NULL CHECK(adjustment IN (0,1)),
 usage_json TEXT NOT NULL,details_json TEXT,PRIMARY KEY(session_id,id),UNIQUE(session_id,seq),
 FOREIGN KEY(session_id,id) REFERENCES pi_storage_ids(session_id,id) ON DELETE CASCADE,
 FOREIGN KEY(session_id,entry_id) REFERENCES pi_entries(session_id,id));
CREATE INDEX pi_usage_scan ON pi_usage(session_id,seq);
CREATE TABLE pi_values(
 session_id TEXT NOT NULL REFERENCES pi_sessions(session_id) ON DELETE CASCADE,namespace TEXT NOT NULL,key TEXT NOT NULL,
 value_json TEXT NOT NULL,seq INTEGER NOT NULL,PRIMARY KEY(session_id,namespace,key));
CREATE INDEX pi_values_prefix ON pi_values(session_id,namespace,key);
CREATE TABLE pi_list_values(
 session_id TEXT NOT NULL REFERENCES pi_sessions(session_id) ON DELETE CASCADE,namespace TEXT NOT NULL,key TEXT NOT NULL,
 seq INTEGER NOT NULL,value_json TEXT NOT NULL,PRIMARY KEY(session_id,namespace,key,seq));
CREATE INDEX pi_list_values_read ON pi_list_values(session_id,namespace,key,seq);
` }, { version: 49, sql: `
CREATE TABLE pi_execution_owner(
 id INTEGER PRIMARY KEY CHECK(id=1),owner_id TEXT NOT NULL,generation INTEGER NOT NULL CHECK(generation>0),claimed_at INTEGER NOT NULL);
CREATE TABLE pi_conversation_bindings(
 conversation_id TEXT PRIMARY KEY,session_id TEXT NOT NULL UNIQUE REFERENCES pi_sessions(session_id),lane TEXT NOT NULL,
 cutover_generation INTEGER NOT NULL CHECK(cutover_generation>0),engine TEXT NOT NULL CHECK(engine='pi-harness'),
 source_revision INTEGER NOT NULL,source_message_count INTEGER NOT NULL,source_hash TEXT NOT NULL,created_at INTEGER NOT NULL);
CREATE TABLE pi_conversation_operations(
 operation_id TEXT PRIMARY KEY,conversation_id TEXT NOT NULL REFERENCES pi_conversation_bindings(conversation_id),session_id TEXT NOT NULL REFERENCES pi_sessions(session_id),
 request_key TEXT NOT NULL UNIQUE,acceptance_content_id TEXT NOT NULL REFERENCES contents(id),acceptance_hash TEXT NOT NULL,
 baseline_revision INTEGER NOT NULL,cutover_generation INTEGER NOT NULL,owner_generation INTEGER NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('queued','accepted','running','completed','failed','aborted','declined','missing_final_assistant','discarded','settled')),
 cancel_requested INTEGER NOT NULL DEFAULT 0 CHECK(cancel_requested IN (0,1)),
 terminal_content_id TEXT REFERENCES contents(id),settlement_content_id TEXT REFERENCES contents(id),created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
CREATE UNIQUE INDEX pi_conversation_one_active ON pi_conversation_operations(conversation_id) WHERE status IN ('accepted','running','completed');
CREATE INDEX pi_conversation_operations_recovery ON pi_conversation_operations(status,updated_at);
CREATE INDEX content_ref_pi_operations_acceptance ON pi_conversation_operations(acceptance_content_id);
CREATE INDEX content_ref_pi_operations_terminal ON pi_conversation_operations(terminal_content_id);
CREATE INDEX content_ref_pi_operations_settlement ON pi_conversation_operations(settlement_content_id);
` }, { version: 50, sql: `
CREATE TABLE pi_tool_invocations(
 operation_id TEXT NOT NULL REFERENCES pi_conversation_operations(operation_id),invocation_id TEXT NOT NULL,tool_name TEXT NOT NULL,
 arguments_hash TEXT NOT NULL,replay TEXT NOT NULL CHECK(replay IN ('safe','never')),owner_generation INTEGER NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('admitted','completed')),created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,
 PRIMARY KEY(operation_id,invocation_id));
` }, { version: 51, sql: `
CREATE TABLE pi_compatible_releases(
 release_version TEXT PRIMARY KEY,build_id TEXT NOT NULL,first_seen_at INTEGER NOT NULL,last_seen_at INTEGER NOT NULL);
CREATE TABLE pi_rollout_state(
 id INTEGER PRIMARY KEY CHECK(id=1),minimum_release TEXT NOT NULL,drain_proof TEXT NOT NULL,activated_at INTEGER NOT NULL);
CREATE TABLE pi_conversation_cutovers(
 conversation_id TEXT PRIMARY KEY,generation INTEGER NOT NULL CHECK(generation>0),engine TEXT NOT NULL CHECK(engine IN ('legacy-agent','pi-harness')),updated_at INTEGER NOT NULL);
CREATE TABLE pi_visible_settlement_authorizations(
 conversation_id TEXT PRIMARY KEY REFERENCES pi_conversation_cutovers(conversation_id),operation_id TEXT NOT NULL,owner_generation INTEGER NOT NULL);
CREATE TRIGGER pi_fence_harness_visible_message BEFORE INSERT ON messages
WHEN EXISTS(SELECT 1 FROM pi_conversation_cutovers c WHERE c.conversation_id=NEW.conversation_id AND c.engine='pi-harness')
 AND NOT EXISTS(SELECT 1 FROM pi_visible_settlement_authorizations a WHERE a.conversation_id=NEW.conversation_id)
BEGIN SELECT RAISE(ABORT,'intelligence_conversation_migrated'); END;
CREATE TABLE pi_legacy_conversation_operations(
 operation_id TEXT PRIMARY KEY,conversation_id TEXT NOT NULL,request_key TEXT NOT NULL UNIQUE,prompt_hash TEXT NOT NULL,
 baseline_revision INTEGER NOT NULL,cutover_generation INTEGER NOT NULL,source TEXT NOT NULL,
 owner_pid INTEGER NOT NULL,owner_birth TEXT NOT NULL,side_effects_started INTEGER NOT NULL DEFAULT 0 CHECK(side_effects_started IN (0,1)),
 status TEXT NOT NULL CHECK(status IN ('running','settled','failed','unknown')),
 created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
CREATE INDEX pi_legacy_conversation_operations_drain ON pi_legacy_conversation_operations(conversation_id,cutover_generation,status);
` }, { version: 52, sql: `
CREATE TABLE pi_release_drains(
 replacement_release TEXT NOT NULL,replacement_build_id TEXT NOT NULL,
 predecessor_release TEXT NOT NULL,predecessor_build_id TEXT NOT NULL,predecessor_runtime_id TEXT NOT NULL,
 drained_at INTEGER NOT NULL,PRIMARY KEY(replacement_release,replacement_build_id));
CREATE TABLE pi_compatibility_runtime_observations(
 runtime_id TEXT PRIMARY KEY,release_version TEXT NOT NULL,build_id TEXT NOT NULL,first_seen_at INTEGER NOT NULL,last_seen_at INTEGER NOT NULL);
CREATE TABLE pi_retention_runs(
 session_id TEXT PRIMARY KEY REFERENCES pi_sessions(session_id) ON DELETE CASCADE,
 boundary_entry_id TEXT,archived_entries INTEGER NOT NULL DEFAULT 0,archived_usage INTEGER NOT NULL DEFAULT 0,
 pruned_tool_invocations INTEGER NOT NULL DEFAULT 0,last_run_at INTEGER NOT NULL);
ALTER TABLE pi_conversation_operations ADD COLUMN request_hash TEXT;
UPDATE pi_conversation_operations SET request_hash=acceptance_hash WHERE request_hash IS NULL;
` }, { version: 53, sql: `
ALTER TABLE pi_legacy_conversation_operations ADD COLUMN source_generation INTEGER NOT NULL DEFAULT 0;
CREATE TABLE mcp_conversation_launches(
 ref TEXT PRIMARY KEY,origin_key TEXT NOT NULL,owner_project_id TEXT NOT NULL REFERENCES objects(id) ON DELETE CASCADE,
 project_id TEXT NOT NULL REFERENCES objects(id) ON DELETE CASCADE,request_key TEXT NOT NULL,intent_hash TEXT NOT NULL,
 launch_intent_id TEXT NOT NULL UNIQUE,mode TEXT NOT NULL CHECK(mode IN ('solo','step','flow')),flow_id TEXT NOT NULL,
 title TEXT NOT NULL,source TEXT NOT NULL,chat_id TEXT NOT NULL,reply_generation INTEGER NOT NULL,created_at INTEGER NOT NULL,error TEXT NOT NULL,
 notified_flow_state TEXT NOT NULL DEFAULT '',
 acknowledged INTEGER NOT NULL DEFAULT 0 CHECK(acknowledged IN (0,1)),
 run_id TEXT REFERENCES runs(id) ON DELETE CASCADE,flow_object_id TEXT REFERENCES objects(id) ON DELETE CASCADE,
 UNIQUE(origin_key,request_key));
CREATE INDEX mcp_conversation_launches_recent ON mcp_conversation_launches(origin_key);
CREATE INDEX mcp_conversation_launches_flow ON mcp_conversation_launches(project_id,flow_id);
CREATE INDEX mcp_conversation_launches_owner ON mcp_conversation_launches(owner_project_id);
CREATE TABLE mcp_conversation_dispatches(
 id TEXT PRIMARY KEY,ref TEXT NOT NULL REFERENCES mcp_conversation_launches(ref) ON DELETE CASCADE,
 owner_pid INTEGER NOT NULL,owner_birth TEXT NOT NULL);
CREATE INDEX mcp_conversation_dispatches_ref ON mcp_conversation_dispatches(ref);
` }, { version: 54, sql: `
ALTER TABLE growth_snapshots ADD COLUMN summary_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE growth_snapshots ADD COLUMN semantic_hash TEXT NOT NULL DEFAULT '';
CREATE TABLE growth_live_snapshots(
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 snapshot_id TEXT NOT NULL UNIQUE REFERENCES growth_snapshots(id) ON DELETE CASCADE,
 slot INTEGER NOT NULL CHECK(slot IN (0,1)),
 PRIMARY KEY(project_id,snapshot_id),UNIQUE(project_id,slot));
CREATE TABLE growth_live_items(
 project_id TEXT NOT NULL,snapshot_id TEXT NOT NULL,item_id TEXT NOT NULL,parent_id TEXT,kind TEXT NOT NULL,
 relative_path TEXT,label TEXT NOT NULL,metrics_json TEXT NOT NULL,production_files INTEGER,test_files INTEGER,test_cases INTEGER,bytes INTEGER,
 PRIMARY KEY(project_id,snapshot_id,item_id),
 FOREIGN KEY(project_id,snapshot_id) REFERENCES growth_live_snapshots(project_id,snapshot_id) ON DELETE CASCADE,
 FOREIGN KEY(project_id,snapshot_id,parent_id) REFERENCES growth_live_items(project_id,snapshot_id,item_id) DEFERRABLE INITIALLY DEFERRED);
CREATE INDEX growth_live_items_parent ON growth_live_items(project_id,snapshot_id,parent_id);
CREATE TABLE growth_live_edges(
 project_id TEXT NOT NULL,snapshot_id TEXT NOT NULL,source_item_id TEXT NOT NULL,target_item_id TEXT NOT NULL,kind TEXT NOT NULL,
 weight REAL,evidence TEXT NOT NULL DEFAULT '',PRIMARY KEY(project_id,snapshot_id,source_item_id,target_item_id,kind),
 FOREIGN KEY(project_id,snapshot_id) REFERENCES growth_live_snapshots(project_id,snapshot_id) ON DELETE CASCADE,
 FOREIGN KEY(project_id,snapshot_id,source_item_id) REFERENCES growth_live_items(project_id,snapshot_id,item_id),
 FOREIGN KEY(project_id,snapshot_id,target_item_id) REFERENCES growth_live_items(project_id,snapshot_id,item_id));
CREATE TABLE growth_live_signals(
 project_id TEXT NOT NULL,snapshot_id TEXT NOT NULL,signal_key TEXT NOT NULL,item_id TEXT NOT NULL,type TEXT NOT NULL,level TEXT NOT NULL,
 value TEXT,source TEXT NOT NULL DEFAULT '',source_ref TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(project_id,snapshot_id,signal_key),
 FOREIGN KEY(project_id,snapshot_id) REFERENCES growth_live_snapshots(project_id,snapshot_id) ON DELETE CASCADE,
 FOREIGN KEY(project_id,snapshot_id,item_id) REFERENCES growth_live_items(project_id,snapshot_id,item_id));
CREATE TABLE growth_live_module_labels(
 project_id TEXT NOT NULL,snapshot_id TEXT NOT NULL,node_id TEXT NOT NULL,label TEXT NOT NULL,role TEXT NOT NULL,source TEXT NOT NULL,
 confidence REAL NOT NULL,updated_at INTEGER NOT NULL,PRIMARY KEY(project_id,snapshot_id,node_id),
 FOREIGN KEY(project_id,snapshot_id) REFERENCES growth_live_snapshots(project_id,snapshot_id) ON DELETE CASCADE,
 FOREIGN KEY(project_id,snapshot_id,node_id) REFERENCES growth_live_items(project_id,snapshot_id,item_id));
CREATE TRIGGER growth_live_item_semantic_insert AFTER INSERT ON growth_live_items BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id=NEW.snapshot_id; END;
CREATE TRIGGER growth_live_item_semantic_update AFTER UPDATE ON growth_live_items BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id IN (OLD.snapshot_id,NEW.snapshot_id); END;
CREATE TRIGGER growth_live_item_semantic_delete AFTER DELETE ON growth_live_items BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id=OLD.snapshot_id; END;
CREATE TRIGGER growth_live_edge_semantic_insert AFTER INSERT ON growth_live_edges BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id=NEW.snapshot_id; END;
CREATE TRIGGER growth_live_edge_semantic_update AFTER UPDATE ON growth_live_edges BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id IN (OLD.snapshot_id,NEW.snapshot_id); END;
CREATE TRIGGER growth_live_edge_semantic_delete AFTER DELETE ON growth_live_edges BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id=OLD.snapshot_id; END;
CREATE TRIGGER growth_live_signal_semantic_insert AFTER INSERT ON growth_live_signals BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id=NEW.snapshot_id; END;
CREATE TRIGGER growth_live_signal_semantic_update AFTER UPDATE ON growth_live_signals BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id IN (OLD.snapshot_id,NEW.snapshot_id); END;
CREATE TRIGGER growth_live_signal_semantic_delete AFTER DELETE ON growth_live_signals BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id=OLD.snapshot_id; END;
CREATE TRIGGER growth_live_label_semantic_insert AFTER INSERT ON growth_live_module_labels BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id=NEW.snapshot_id; END;
CREATE TRIGGER growth_live_label_semantic_update AFTER UPDATE ON growth_live_module_labels BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id IN (OLD.snapshot_id,NEW.snapshot_id); END;
CREATE TRIGGER growth_live_label_semantic_delete AFTER DELETE ON growth_live_module_labels BEGIN DELETE FROM growth_snapshot_semantic_index WHERE snapshot_id=OLD.snapshot_id; END;
` }, { version: 55, sql: `
CREATE TABLE growth_detail_cleanup_plans(
 plan_id TEXT PRIMARY KEY,idempotency_key TEXT NOT NULL UNIQUE,manifest_json TEXT NOT NULL,manifest_hash TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL CHECK(status IN ('preparing','prepared','applying','applied','invalidated')),
 invalidation_reason TEXT,result_content_id TEXT REFERENCES contents(id),created_at INTEGER NOT NULL,applied_at INTEGER);
CREATE TABLE growth_detail_cleanup_batches(
 plan_id TEXT NOT NULL REFERENCES growth_detail_cleanup_plans(plan_id) ON DELETE CASCADE,batch_index INTEGER NOT NULL,
 snapshot_ids_json TEXT NOT NULL,expected_json TEXT,status TEXT NOT NULL CHECK(status IN ('preparing','prepared','applied')),
 receipt_json TEXT,created_at INTEGER NOT NULL,applied_at INTEGER,PRIMARY KEY(plan_id,batch_index));
CREATE INDEX growth_detail_cleanup_plan_status ON growth_detail_cleanup_plans(status,created_at);
CREATE INDEX content_ref_growth_detail_cleanup_plans_result ON growth_detail_cleanup_plans(result_content_id);
` }, { version: 56, sql: `
CREATE TABLE sidebar_core_projection_state(
 project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
 source_revision INTEGER NOT NULL DEFAULT 1 CHECK(source_revision>0),
 projection_revision INTEGER NOT NULL DEFAULT 0 CHECK(projection_revision>=0),
 projection_json TEXT,updated_at INTEGER NOT NULL DEFAULT 0);
INSERT INTO sidebar_core_projection_state(project_id) SELECT id FROM projects;
CREATE INDEX sidebar_core_projection_pending ON sidebar_core_projection_state(source_revision,projection_revision);
CREATE TRIGGER sidebar_core_project_insert AFTER INSERT ON projects BEGIN
 INSERT OR IGNORE INTO sidebar_core_projection_state(project_id) VALUES(NEW.id);
END;
CREATE TRIGGER sidebar_core_project_update AFTER UPDATE ON projects BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id=NEW.id;
END;
CREATE TRIGGER sidebar_core_roadmap_insert AFTER INSERT ON roadmap_nodes BEGIN
 INSERT INTO sidebar_core_projection_state(project_id,source_revision) VALUES(NEW.project_id,1)
 ON CONFLICT(project_id) DO UPDATE SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000;
END;
CREATE TRIGGER sidebar_core_roadmap_update AFTER UPDATE ON roadmap_nodes BEGIN
 INSERT INTO sidebar_core_projection_state(project_id,source_revision) VALUES(NEW.project_id,1)
 ON CONFLICT(project_id) DO UPDATE SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000;
END;
CREATE TRIGGER sidebar_core_roadmap_delete AFTER DELETE ON roadmap_nodes BEGIN
 INSERT INTO sidebar_core_projection_state(project_id,source_revision) VALUES(OLD.project_id,1)
 ON CONFLICT(project_id) DO UPDATE SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000;
END;
CREATE TRIGGER sidebar_core_dependency_insert AFTER INSERT ON roadmap_dependencies BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000
 WHERE project_id=(SELECT project_id FROM roadmap_nodes WHERE id=NEW.node_id);
END;
CREATE TRIGGER sidebar_core_dependency_delete AFTER DELETE ON roadmap_dependencies BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000
 WHERE project_id=(SELECT project_id FROM roadmap_nodes WHERE id=OLD.node_id);
END;
CREATE TRIGGER sidebar_core_archive_update AFTER UPDATE OF archived_at ON objects
WHEN NEW.kind='roadmap_node' AND NEW.archived_at IS NOT OLD.archived_at BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id=NEW.project_id;
END;
` }, { version: 57, sql: `
CREATE TRIGGER sidebar_projection_run_insert AFTER INSERT ON project_run_indexes BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id=NEW.project_id;
END;
CREATE TRIGGER sidebar_projection_run_update AFTER UPDATE ON project_run_indexes BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id=NEW.project_id;
END;
CREATE TRIGGER sidebar_projection_run_delete AFTER DELETE ON project_run_indexes BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id=OLD.project_id;
END;
CREATE TRIGGER sidebar_projection_memory_insert AFTER INSERT ON project_step_memory BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id=NEW.project_id;
END;
CREATE TRIGGER sidebar_projection_memory_update AFTER UPDATE ON project_step_memory BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id=NEW.project_id;
END;
CREATE TRIGGER sidebar_projection_memory_delete AFTER DELETE ON project_step_memory BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id=OLD.project_id;
END;
CREATE TRIGGER sidebar_projection_analysis_insert AFTER INSERT ON project_analysis_sources BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id=NEW.project_id;
END;
CREATE TRIGGER sidebar_projection_analysis_update AFTER UPDATE ON project_analysis_sources BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id=NEW.project_id;
END;
CREATE TRIGGER sidebar_projection_analysis_delete AFTER DELETE ON project_analysis_sources BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id=OLD.project_id;
END;
CREATE TRIGGER sidebar_projection_documentation_insert AFTER INSERT ON evidence WHEN NEW.type='documentation_manifest' BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id=NEW.project_id;
END;
CREATE TRIGGER sidebar_projection_documentation_update AFTER UPDATE ON evidence WHEN NEW.type='documentation_manifest' OR OLD.type='documentation_manifest' BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id IN (NEW.project_id,OLD.project_id);
END;
CREATE TRIGGER sidebar_projection_documentation_delete AFTER DELETE ON evidence WHEN OLD.type='documentation_manifest' BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id=OLD.project_id;
END;
CREATE TRIGGER sidebar_projection_learning_event_insert AFTER INSERT ON learning_events BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000;
END;
CREATE TRIGGER sidebar_projection_learning_event_update AFTER UPDATE ON learning_events BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000;
END;
CREATE TRIGGER sidebar_projection_learning_event_delete AFTER DELETE ON learning_events BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000;
END;
CREATE TRIGGER sidebar_projection_lesson_insert AFTER INSERT ON lessons BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000;
END;
CREATE TRIGGER sidebar_projection_lesson_update AFTER UPDATE ON lessons BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000;
END;
CREATE TRIGGER sidebar_projection_lesson_delete AFTER DELETE ON lessons BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000;
END;
CREATE TRIGGER sidebar_projection_lesson_decision_insert AFTER INSERT ON lesson_decisions BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000;
END;
CREATE TRIGGER sidebar_projection_lesson_decision_update AFTER UPDATE ON lesson_decisions BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000;
END;
CREATE TRIGGER sidebar_projection_lesson_decision_delete AFTER DELETE ON lesson_decisions BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000;
END;
` }, { version: 58, sql: `
CREATE TRIGGER sidebar_projection_location_insert AFTER INSERT ON project_locations BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id=NEW.project_id;
END;
CREATE TRIGGER sidebar_projection_location_update AFTER UPDATE ON project_locations BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id IN (OLD.project_id,NEW.project_id);
END;
CREATE TRIGGER sidebar_projection_location_delete AFTER DELETE ON project_locations BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id=OLD.project_id;
END;
` }, { version: 59, sql: `
ALTER TABLE sidebar_core_projection_state ADD COLUMN foundation_signature TEXT NOT NULL DEFAULT '';
` }, { version: 60, sql: `
CREATE TABLE project_import_staging(
 project_id TEXT PRIMARY KEY,request_key TEXT NOT NULL UNIQUE,target_root TEXT NOT NULL,source_hash TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('preparing','activating')),updated_at INTEGER NOT NULL);
` }, { version: 61, sql: `
INSERT OR REPLACE INTO database_meta(key,value) VALUES('report_versions_backfill_v61','pending');
` }, { version: 62, sql: `
ALTER TABLE pi_compatible_releases RENAME TO pi_compatible_releases_v51;
CREATE TABLE pi_compatible_releases(
 release_version TEXT NOT NULL,build_id TEXT NOT NULL,first_seen_at INTEGER NOT NULL,last_seen_at INTEGER NOT NULL,
 PRIMARY KEY(release_version,build_id));
INSERT INTO pi_compatible_releases SELECT release_version,build_id,first_seen_at,last_seen_at FROM pi_compatible_releases_v51;
DROP TABLE pi_compatible_releases_v51;
` }, { version: 63, sql: `
ALTER TABLE migration_recycling ADD COLUMN restored_hash TEXT;
CREATE TABLE maintenance_recycling_restore_cleanup(
 item_id TEXT PRIMARY KEY REFERENCES migration_recycling(id),destination TEXT NOT NULL,receipt_path TEXT NOT NULL,
 held_path TEXT,restored_hash TEXT NOT NULL,source_device TEXT,source_inode TEXT,created_at INTEGER NOT NULL);
` }, { version: 64, sql: `
CREATE TABLE database_overview_projection(
 singleton INTEGER PRIMARY KEY CHECK(singleton=1),
 contents_records INTEGER NOT NULL DEFAULT 0 CHECK(contents_records>=0),
 baseline_cursor INTEGER NOT NULL DEFAULT 0 CHECK(baseline_cursor>=0),
 baseline_target INTEGER NOT NULL DEFAULT 0 CHECK(baseline_target>=0),
 exact INTEGER NOT NULL DEFAULT 0 CHECK(exact IN (0,1)),
 updated_at INTEGER NOT NULL);
INSERT INTO database_overview_projection(singleton,contents_records,baseline_cursor,baseline_target,exact,updated_at)
 SELECT 1,0,0,COALESCE(MAX(rowid),0),CASE WHEN COALESCE(MAX(rowid),0)=0 THEN 1 ELSE 0 END,CAST(unixepoch('subsec')*1000 AS INTEGER) FROM contents;
CREATE TRIGGER database_overview_content_insert AFTER INSERT ON contents BEGIN
 UPDATE database_overview_projection SET
  contents_records=contents_records+CASE WHEN exact=1 OR NEW.rowid<=baseline_cursor OR NEW.rowid>baseline_target THEN 1 ELSE 0 END,
  updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER)
 WHERE singleton=1;
END;
CREATE TRIGGER database_overview_content_delete AFTER DELETE ON contents BEGIN
 UPDATE database_overview_projection SET
  contents_records=MAX(0,contents_records-CASE WHEN exact=1 OR OLD.rowid<=baseline_cursor OR OLD.rowid>baseline_target THEN 1 ELSE 0 END),
  updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER)
 WHERE singleton=1;
END;
` }, { version: 65, sql: `
CREATE TABLE documentation_projection_state(
 project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
 source_object_id TEXT NOT NULL REFERENCES evidence(id),
 manifest_content_id TEXT NOT NULL REFERENCES contents(id),
 idempotency_key TEXT NOT NULL,
 cursor INTEGER NOT NULL DEFAULT 0 CHECK(cursor>=0),
 document_count INTEGER NOT NULL CHECK(document_count>=0),
 phase TEXT NOT NULL DEFAULT 'binding' CHECK(phase IN ('binding','document')),
 status TEXT NOT NULL CHECK(status IN ('pending','complete')),
 updated_at INTEGER NOT NULL);
CREATE INDEX documentation_projection_pending ON documentation_projection_state(status,updated_at,project_id);
ALTER TABLE diagnostic_events ADD COLUMN idempotency_key TEXT;
CREATE UNIQUE INDEX diagnostic_events_idempotency ON diagnostic_events(idempotency_key) WHERE idempotency_key IS NOT NULL;
` }, { version: 66, sql: `
CREATE TABLE pi_conversation_ingress(
 operation_id TEXT PRIMARY KEY,conversation_id TEXT NOT NULL,request_key TEXT NOT NULL UNIQUE,
 request_content_id TEXT NOT NULL REFERENCES contents(id),request_hash TEXT NOT NULL,baseline_revision INTEGER NOT NULL,
 owner_generation INTEGER NOT NULL,status TEXT NOT NULL CHECK(status IN ('admitted','materialized','cancelled')),
 created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
CREATE INDEX pi_conversation_ingress_recovery ON pi_conversation_ingress(status,created_at,operation_id);
CREATE INDEX pi_conversation_ingress_lane ON pi_conversation_ingress(conversation_id,status,created_at,operation_id);
CREATE INDEX content_ref_pi_ingress_request ON pi_conversation_ingress(request_content_id);
CREATE TABLE pi_session_commits(
 session_id TEXT NOT NULL REFERENCES pi_sessions(session_id) ON DELETE CASCADE,commit_id TEXT NOT NULL,
 request_hash TEXT NOT NULL,result_content_id TEXT NOT NULL REFERENCES contents(id),created_at INTEGER NOT NULL,
 PRIMARY KEY(session_id,commit_id));
CREATE INDEX content_ref_pi_session_commits_result ON pi_session_commits(result_content_id);
` }, { version: 67, sql: `
ALTER TABLE mcp_conversation_dispatches ADD COLUMN owner_id TEXT NOT NULL DEFAULT 'legacy-runtime-process';
CREATE INDEX mcp_conversation_dispatches_owner ON mcp_conversation_dispatches(owner_id);
` }, { version: 68, sql: `
ALTER TABLE pi_session_commits ADD COLUMN operation_id TEXT REFERENCES pi_conversation_operations(operation_id) ON DELETE CASCADE;
ALTER TABLE pi_session_commits ADD COLUMN acknowledged INTEGER NOT NULL DEFAULT 0 CHECK(acknowledged IN (0,1));
CREATE INDEX pi_session_commits_operation ON pi_session_commits(operation_id,created_at,commit_id);
` }, { version: 69, sql: `
CREATE INDEX content_ref_documentation_projection_manifest ON documentation_projection_state(manifest_content_id);
` }, { version: 70, sql: `
CREATE TABLE run_effects_v70(
 id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),run_id TEXT NOT NULL REFERENCES runs(id),
 turn_id TEXT NOT NULL REFERENCES turns(id),checkpoint_sequence INTEGER NOT NULL,execution_log_id INTEGER NOT NULL,source_revision INTEGER NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('roadmap','review','revision','refresh','telegram','automation','flow','documentation')),
 payload_content_id TEXT NOT NULL REFERENCES contents(id),state TEXT NOT NULL CHECK(state IN ('queued','claimed','done')),
 owner_id TEXT NOT NULL DEFAULT '',pid INTEGER NOT NULL DEFAULT 0,birth TEXT NOT NULL DEFAULT '',token TEXT NOT NULL DEFAULT '',
 error TEXT NOT NULL DEFAULT '',completed_at INTEGER,
 UNIQUE(run_id,turn_id,checkpoint_sequence,kind),
 FOREIGN KEY(run_id,project_id) REFERENCES runs(id,project_id),FOREIGN KEY(turn_id,project_id) REFERENCES turns(id,project_id),
 FOREIGN KEY(run_id,turn_id,checkpoint_sequence) REFERENCES run_settlements(run_id,turn_id,checkpoint_sequence));
INSERT INTO run_effects_v70 SELECT id,project_id,run_id,turn_id,checkpoint_sequence,execution_log_id,source_revision,kind,
 payload_content_id,state,owner_id,pid,birth,token,error,completed_at FROM run_effects;
DROP TABLE run_effects;
ALTER TABLE run_effects_v70 RENAME TO run_effects;
CREATE INDEX run_effects_pending ON run_effects(state,project_id);
CREATE INDEX content_ref_run_effects_payload_content_id ON run_effects(payload_content_id);
` }, { version: 71, sql: `
CREATE INDEX runs_conversation_history ON runs(project_id,conversation_id,id);
` }, { version: 72, sql: `
ALTER TABLE pi_tool_invocations ADD COLUMN result_content_id TEXT REFERENCES contents(id);
CREATE INDEX content_ref_pi_tool_invocations_result ON pi_tool_invocations(result_content_id);
ALTER TABLE pi_conversation_ingress ADD COLUMN last_error_content_id TEXT REFERENCES contents(id);
ALTER TABLE pi_conversation_ingress ADD COLUMN retry_count INTEGER NOT NULL DEFAULT 0 CHECK(retry_count>=0);
ALTER TABLE pi_conversation_ingress ADD COLUMN retry_at INTEGER NOT NULL DEFAULT 0 CHECK(retry_at>=0);
DROP INDEX pi_conversation_ingress_recovery;
CREATE INDEX pi_conversation_ingress_recovery ON pi_conversation_ingress(status,retry_at,conversation_id,created_at,operation_id);
CREATE INDEX content_ref_pi_ingress_last_error ON pi_conversation_ingress(last_error_content_id);
INSERT OR IGNORE INTO contents(id,sha256,mime_type,encoding,byte_length,stored_byte_length,data,chunk_index_json)
 VALUES('pi-tool-legacy-result-v72','76a92ea324d8c47d51599938590a8e606840831f1b0b6f9b7e4a12aad9dbc255','application/json','utf8',141,141,
 CAST('{"content":[{"text":"Tool completed before SoloMap could preserve its result. It will not be executed again.","type":"text"}],"isError":true}' AS BLOB),NULL);
UPDATE pi_tool_invocations SET result_content_id=(SELECT id FROM contents
 WHERE sha256='76a92ea324d8c47d51599938590a8e606840831f1b0b6f9b7e4a12aad9dbc255' AND mime_type='application/json' AND encoding='utf8')
 WHERE status='completed' AND result_content_id IS NULL;
` }, { version: 73, sql: `
ALTER TABLE project_analysis_sources ADD COLUMN conversation_revision INTEGER NOT NULL DEFAULT 1 CHECK(conversation_revision>0);
ALTER TABLE project_analysis_sources ADD COLUMN run_index_revision INTEGER NOT NULL DEFAULT 1 CHECK(run_index_revision>0);
CREATE TRIGGER project_conversation_journal_insert AFTER INSERT ON project_journal_entries BEGIN
 UPDATE project_analysis_sources SET conversation_revision=conversation_revision+1 WHERE project_id=NEW.project_id;
END;
CREATE TRIGGER project_conversation_journal_update AFTER UPDATE ON project_journal_entries BEGIN
 UPDATE project_analysis_sources SET conversation_revision=conversation_revision+1 WHERE project_id=NEW.project_id;
END;
CREATE TRIGGER project_conversation_journal_delete AFTER DELETE ON project_journal_entries BEGIN
 UPDATE project_analysis_sources SET conversation_revision=conversation_revision+1 WHERE project_id=OLD.project_id;
END;
CREATE TRIGGER project_conversation_link_insert AFTER INSERT ON project_journal_links BEGIN
 UPDATE project_analysis_sources SET conversation_revision=conversation_revision+1 WHERE project_id=NEW.project_id;
END;
CREATE TRIGGER project_conversation_link_update AFTER UPDATE ON project_journal_links BEGIN
 UPDATE project_analysis_sources SET conversation_revision=conversation_revision+1 WHERE project_id=NEW.project_id;
END;
CREATE TRIGGER project_conversation_link_delete AFTER DELETE ON project_journal_links BEGIN
 UPDATE project_analysis_sources SET conversation_revision=conversation_revision+1 WHERE project_id=OLD.project_id;
END;
CREATE TRIGGER project_conversation_mapping_insert AFTER INSERT ON run_turn_journals BEGIN
 UPDATE project_analysis_sources SET conversation_revision=conversation_revision+1 WHERE project_id=NEW.project_id;
END;
CREATE TRIGGER project_conversation_mapping_update AFTER UPDATE ON run_turn_journals BEGIN
 UPDATE project_analysis_sources SET conversation_revision=conversation_revision+1 WHERE project_id=NEW.project_id;
END;
CREATE TRIGGER project_conversation_mapping_delete AFTER DELETE ON run_turn_journals BEGIN
 UPDATE project_analysis_sources SET conversation_revision=conversation_revision+1 WHERE project_id=OLD.project_id;
END;
CREATE TRIGGER project_conversation_turn_update AFTER UPDATE OF request_content_id,summary_content_id ON turns
WHEN NEW.request_content_id IS NOT OLD.request_content_id OR NEW.summary_content_id IS NOT OLD.summary_content_id BEGIN
 UPDATE project_analysis_sources SET conversation_revision=conversation_revision+1 WHERE project_id=NEW.project_id;
END;
CREATE TRIGGER project_strategy_run_insert AFTER INSERT ON project_run_indexes BEGIN
 INSERT INTO project_analysis_sources(project_id,revision,run_count,latest_run_at,recent_activity_at,conversation_revision,run_index_revision)
 VALUES(NEW.project_id,1,0,0,0,1,1)
 ON CONFLICT(project_id) DO UPDATE SET run_index_revision=project_analysis_sources.run_index_revision+1;
END;
CREATE TRIGGER project_strategy_run_update AFTER UPDATE ON project_run_indexes BEGIN
 UPDATE project_analysis_sources SET run_index_revision=run_index_revision+1 WHERE project_id=NEW.project_id;
END;
CREATE TRIGGER project_strategy_run_delete AFTER DELETE ON project_run_indexes BEGIN
 UPDATE project_analysis_sources SET run_index_revision=run_index_revision+1 WHERE project_id=OLD.project_id;
END;
DROP TRIGGER sidebar_projection_analysis_update;
CREATE TRIGGER sidebar_projection_analysis_update AFTER UPDATE OF run_count,latest_run_at,recent_activity_at ON project_analysis_sources
WHEN NEW.run_count IS NOT OLD.run_count OR NEW.latest_run_at IS NOT OLD.latest_run_at OR NEW.recent_activity_at IS NOT OLD.recent_activity_at BEGIN
 UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000 WHERE project_id=NEW.project_id;
END;
` }, { version: 74, sql: `
UPDATE sidebar_core_projection_state SET source_revision=source_revision+1,updated_at=unixepoch('subsec')*1000;
CREATE INDEX learning_delivery_run ON evidence(run_id,source_revision,id) WHERE type='host_learning_delivery';
CREATE INDEX policy_uses_lesson_outcomes ON policy_uses(project_id,lesson_id,lesson_revision,id);
CREATE INDEX evaluations_policy_use ON evaluations(policy_use_id);
CREATE TABLE today_learning_revisions(scope_key TEXT PRIMARY KEY,revision INTEGER NOT NULL);
INSERT INTO today_learning_revisions VALUES('global',1);
INSERT OR IGNORE INTO today_learning_revisions SELECT id,1 FROM projects;
CREATE TRIGGER today_lesson_insert AFTER INSERT ON lessons WHEN NEW.status='approved' BEGIN
 INSERT INTO today_learning_revisions VALUES(COALESCE(NEW.project_id,'global'),1) ON CONFLICT(scope_key) DO UPDATE SET revision=revision+1;
END;
CREATE TRIGGER today_lesson_update AFTER UPDATE ON lessons WHEN NEW.status='approved' OR OLD.status='approved' BEGIN
 INSERT INTO today_learning_revisions VALUES(COALESCE(NEW.project_id,'global'),1) ON CONFLICT(scope_key) DO UPDATE SET revision=revision+1;
END;
CREATE TRIGGER today_lesson_delete AFTER DELETE ON lessons WHEN OLD.status='approved' BEGIN
 INSERT INTO today_learning_revisions VALUES(COALESCE(OLD.project_id,'global'),1) ON CONFLICT(scope_key) DO UPDATE SET revision=revision+1;
END;
CREATE TRIGGER today_evaluation_insert AFTER INSERT ON evaluations BEGIN
 INSERT INTO today_learning_revisions VALUES(COALESCE(NEW.project_id,'global'),1) ON CONFLICT(scope_key) DO UPDATE SET revision=revision+1;
END;
CREATE TRIGGER today_evaluation_update AFTER UPDATE ON evaluations BEGIN
 INSERT INTO today_learning_revisions VALUES(COALESCE(NEW.project_id,'global'),1) ON CONFLICT(scope_key) DO UPDATE SET revision=revision+1;
END;
CREATE TRIGGER today_evaluation_delete AFTER DELETE ON evaluations BEGIN
 INSERT INTO today_learning_revisions VALUES(COALESCE(OLD.project_id,'global'),1) ON CONFLICT(scope_key) DO UPDATE SET revision=revision+1;
END;
CREATE TRIGGER today_policy_insert AFTER INSERT ON policies WHEN NEW.kind='global_prompt' BEGIN
 UPDATE today_learning_revisions SET revision=revision+1 WHERE scope_key='global';
END;
CREATE TRIGGER today_policy_update AFTER UPDATE ON policies WHEN NEW.kind='global_prompt' OR OLD.kind='global_prompt' BEGIN
 UPDATE today_learning_revisions SET revision=revision+1 WHERE scope_key='global';
END;
CREATE TRIGGER today_object_archive AFTER UPDATE OF archived_at ON objects WHEN NEW.archived_at IS NOT OLD.archived_at AND NEW.kind IN ('lesson','policy','evaluation') BEGIN
 INSERT INTO today_learning_revisions VALUES(COALESCE(NEW.project_id,'global'),1) ON CONFLICT(scope_key) DO UPDATE SET revision=revision+1;
END;
` }, { version: 75, sql: `
ALTER TABLE requests ADD COLUMN result_inline_json TEXT;
CREATE TRIGGER request_result_inline_insert BEFORE INSERT ON requests
WHEN NEW.result_inline_json IS NOT NULL AND (NEW.result_content_id IS NOT NULL OR length(CAST(NEW.result_inline_json AS BLOB))>512 OR NOT json_valid(NEW.result_inline_json))
BEGIN SELECT RAISE(ABORT,'request_result_invalid'); END;
CREATE TRIGGER request_result_inline_update BEFORE UPDATE OF result_inline_json,result_content_id ON requests
WHEN NEW.result_inline_json IS NOT NULL AND (NEW.result_content_id IS NOT NULL OR length(CAST(NEW.result_inline_json AS BLOB))>512 OR NOT json_valid(NEW.result_inline_json))
BEGIN SELECT RAISE(ABORT,'request_result_invalid'); END;
CREATE TABLE content_lifecycle_progress(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL DEFAULT 0,content_cursor INTEGER NOT NULL DEFAULT 0,receipt_cursor INTEGER NOT NULL DEFAULT 0,compressed_contents INTEGER NOT NULL DEFAULT 0,compressed_bytes INTEGER NOT NULL DEFAULT 0,inlined_receipts INTEGER NOT NULL DEFAULT 0);
INSERT INTO content_lifecycle_progress(id) VALUES(1);
CREATE TABLE content_lifecycle_cold_pending(content_id TEXT PRIMARY KEY,sha256 TEXT NOT NULL);
CREATE TRIGGER content_cold_insert AFTER INSERT ON contents
WHEN NEW.mime_type='application/json' AND NEW.encoding='utf8' AND NEW.byte_length BETWEEN 256 AND 65536 BEGIN
 INSERT OR REPLACE INTO content_lifecycle_cold_pending VALUES(NEW.id,NEW.sha256);
END;
CREATE TRIGGER content_cold_update AFTER UPDATE OF data,encoding ON contents
WHEN NEW.mime_type='application/json' AND NEW.encoding='utf8' AND NEW.byte_length BETWEEN 256 AND 65536 BEGIN
 INSERT OR REPLACE INTO content_lifecycle_cold_pending VALUES(NEW.id,NEW.sha256);
END;
CREATE TRIGGER content_cold_delete AFTER DELETE ON contents BEGIN
 DELETE FROM content_lifecycle_cold_pending WHERE content_id=OLD.id;
END;
CREATE TABLE content_lifecycle_receipt_pending(request_id TEXT PRIMARY KEY,content_id TEXT NOT NULL);
CREATE TRIGGER content_receipt_request_insert AFTER INSERT ON requests
WHEN NEW.status='committed' AND NEW.result_content_id IS NOT NULL BEGIN
 INSERT OR REPLACE INTO content_lifecycle_receipt_pending SELECT NEW.id,NEW.result_content_id FROM events WHERE request_id=NEW.id AND kind='run.log_appended';
END;
CREATE TRIGGER content_receipt_request_update AFTER UPDATE OF result_content_id,status ON requests
WHEN NEW.status='committed' AND NEW.result_content_id IS NOT NULL BEGIN
 INSERT OR REPLACE INTO content_lifecycle_receipt_pending SELECT NEW.id,NEW.result_content_id FROM events WHERE request_id=NEW.id AND kind='run.log_appended';
END;
CREATE TRIGGER content_receipt_event_insert AFTER INSERT ON events WHEN NEW.kind='run.log_appended' BEGIN
 INSERT OR REPLACE INTO content_lifecycle_receipt_pending SELECT id,result_content_id FROM requests WHERE id=NEW.request_id AND status='committed' AND result_content_id IS NOT NULL;
END;
CREATE TRIGGER content_receipt_request_delete AFTER DELETE ON requests BEGIN
 DELETE FROM content_lifecycle_receipt_pending WHERE request_id=OLD.id;
END;
CREATE TRIGGER content_receipt_event_delete AFTER DELETE ON events WHEN OLD.kind='run.log_appended' BEGIN
 DELETE FROM content_lifecycle_receipt_pending WHERE request_id=OLD.request_id AND NOT EXISTS(SELECT 1 FROM events WHERE request_id=OLD.request_id AND kind='run.log_appended');
END;
CREATE TABLE content_lifecycle_release_holds(content_id TEXT PRIMARY KEY REFERENCES contents(id));
` }, { version: 76, sql: `
CREATE TABLE content_lifecycle_faults(content_id TEXT PRIMARY KEY REFERENCES contents(id),sha256 TEXT NOT NULL,encoding TEXT NOT NULL,error TEXT NOT NULL);
CREATE TABLE content_lifecycle_prepare_owners(id TEXT PRIMARY KEY,writer_incarnation TEXT NOT NULL,stage_kind TEXT CHECK(stage_kind IS NULL OR stage_kind='project_export'),stage_error TEXT,stage_retry_at INTEGER NOT NULL DEFAULT 0);
CREATE INDEX content_lifecycle_prepare_owner_incarnation ON content_lifecycle_prepare_owners(writer_incarnation,id);
CREATE TABLE content_lifecycle_prepare_pins(owner_id TEXT NOT NULL REFERENCES content_lifecycle_prepare_owners(id) ON DELETE CASCADE,content_id TEXT NOT NULL REFERENCES contents(id),PRIMARY KEY(owner_id,content_id));
CREATE INDEX content_lifecycle_prepare_pin_content ON content_lifecycle_prepare_pins(content_id);
CREATE TABLE content_lifecycle_preparation_names(owner_id TEXT NOT NULL REFERENCES content_lifecycle_prepare_owners(id) ON DELETE CASCADE,preparation_key TEXT NOT NULL,content_id TEXT NOT NULL,PRIMARY KEY(owner_id,preparation_key));
` }, { version: 77, sql: `
CREATE TABLE content_lifecycle_edges(source_id TEXT NOT NULL,target_id TEXT NOT NULL,generation INTEGER NOT NULL,PRIMARY KEY(source_id,target_id)) WITHOUT ROWID;
CREATE INDEX content_lifecycle_edge_target ON content_lifecycle_edges(target_id,source_id);
CREATE TABLE content_lifecycle_reference_pending(content_id TEXT PRIMARY KEY,version TEXT NOT NULL,enqueued_at REAL NOT NULL,ready INTEGER NOT NULL DEFAULT 0 CHECK(ready IN (-1,0,1)));
CREATE INDEX content_lifecycle_reference_pending_order ON content_lifecycle_reference_pending(enqueued_at,content_id);
CREATE TABLE content_lifecycle_replication_guard(id INTEGER PRIMARY KEY CHECK(id=1),replaying INTEGER NOT NULL CHECK(replaying IN (0,1)));
INSERT INTO content_lifecycle_replication_guard VALUES(1,0);
CREATE TABLE content_lifecycle_reference_progress(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL DEFAULT 0,cursor TEXT NOT NULL DEFAULT '',upper_id TEXT NOT NULL,prefer_pending INTEGER NOT NULL DEFAULT 0);
INSERT INTO content_lifecycle_reference_progress(id,upper_id) SELECT 1,COALESCE(MAX(id),'') FROM contents;
CREATE TABLE content_lifecycle_reference_jobs(source_id TEXT PRIMARY KEY,sha256 TEXT NOT NULL,queue_version TEXT NOT NULL,generation INTEGER NOT NULL,edge_offset INTEGER NOT NULL,total_edges INTEGER NOT NULL,scan_cursor TEXT);
CREATE TABLE content_lifecycle_reference_faults(source_id TEXT PRIMARY KEY,queue_version TEXT NOT NULL,error TEXT NOT NULL);
CREATE TABLE content_lifecycle_reference_unpublished(content_id TEXT PRIMARY KEY);
CREATE TABLE content_lifecycle_reference_preparations(owner_id TEXT NOT NULL REFERENCES content_lifecycle_prepare_owners(id) ON DELETE CASCADE,content_id TEXT NOT NULL,sha256 TEXT NOT NULL,total INTEGER NOT NULL,committed INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(owner_id,content_id));
CREATE INDEX content_lifecycle_reference_preparation_source ON content_lifecycle_reference_preparations(content_id);
CREATE TRIGGER content_reference_preparation_release AFTER DELETE ON content_lifecycle_reference_preparations
WHEN (SELECT replaying FROM content_lifecycle_replication_guard WHERE id=1)=0 AND NOT EXISTS(SELECT 1 FROM content_lifecycle_reference_preparations WHERE content_id=OLD.content_id) BEGIN
 UPDATE content_lifecycle_reference_pending SET ready=0,version=lower(hex(randomblob(16))),enqueued_at=unixepoch('subsec')*1000 WHERE content_id=OLD.content_id AND ready=-1;
END;
CREATE TRIGGER content_reference_insert AFTER INSERT ON contents
WHEN (SELECT replaying FROM content_lifecycle_replication_guard WHERE id=1)=0 BEGIN
 INSERT INTO content_lifecycle_reference_pending VALUES(NEW.id,lower(hex(randomblob(16))),unixepoch('subsec')*1000,0)
 ON CONFLICT(content_id) DO UPDATE SET version=excluded.version,enqueued_at=excluded.enqueued_at,ready=0;
 INSERT OR IGNORE INTO content_lifecycle_reference_unpublished VALUES(NEW.id);
END;
CREATE TRIGGER content_reference_update AFTER UPDATE OF data,sha256,byte_length,encoding,chunk_index_json ON contents
WHEN (SELECT replaying FROM content_lifecycle_replication_guard WHERE id=1)=0 BEGIN
 INSERT INTO content_lifecycle_reference_pending VALUES(NEW.id,lower(hex(randomblob(16))),unixepoch('subsec')*1000,0)
 ON CONFLICT(content_id) DO UPDATE SET version=excluded.version,enqueued_at=excluded.enqueued_at,ready=0;
END;
CREATE TRIGGER content_reference_delete AFTER DELETE ON contents
WHEN (SELECT replaying FROM content_lifecycle_replication_guard WHERE id=1)=0 BEGIN
 UPDATE content_lifecycle_reference_progress SET revision=revision+1 WHERE id=1 AND
 EXISTS(SELECT 1 FROM content_lifecycle_reference_jobs WHERE source_id=OLD.id);
 DELETE FROM content_lifecycle_reference_pending WHERE content_id=OLD.id;
 DELETE FROM content_lifecycle_reference_unpublished WHERE content_id=OLD.id;
 DELETE FROM content_lifecycle_reference_faults WHERE source_id=OLD.id;
END;
` }, { version: 78, sql: contentLifecycleGcSchemaSql }, { version: 79, sql: contentLifecycleRepairSchemaSql + contentLifecycleGcRootTriggers(contentLifecycleGcRoots.filter(root => root.table === 'content_lifecycle_repairs')) }, { version: 80, sql: `
CREATE TABLE content_lifecycle_capture_heads(
 source_identity TEXT NOT NULL,source_key TEXT NOT NULL,revision INTEGER NOT NULL CHECK(revision>=0),
 resolved INTEGER NOT NULL CHECK(resolved IN (0,1)),PRIMARY KEY(source_identity,source_key)
) WITHOUT ROWID;
CREATE TABLE content_lifecycle_capture_imports(
 source_identity TEXT NOT NULL,source_key TEXT NOT NULL,revision INTEGER NOT NULL CHECK(revision>0),
 PRIMARY KEY(source_identity,source_key)
) WITHOUT ROWID;
CREATE TRIGGER content_lifecycle_capture_revision_hold BEFORE DELETE ON migration_items
WHEN OLD.source_capture_revision>0 AND (SELECT replaying FROM content_lifecycle_replication_guard WHERE id=1)=0 BEGIN
 INSERT INTO content_lifecycle_capture_heads VALUES(OLD.source_identity,OLD.source_key,OLD.source_capture_revision,0)
 ON CONFLICT(source_identity,source_key) DO UPDATE SET revision=MAX(revision,excluded.revision);
END;
` }, { version: 81, sql: storageRunOutputsSchemaSql }, { version: 82, sql: `
ALTER TABLE step_handoffs ADD COLUMN handoff_sequence INTEGER;
ALTER TABLE pi_conversation_ingress ADD COLUMN admission_sequence INTEGER;
ALTER TABLE growth_snapshots ADD COLUMN snapshot_sequence INTEGER;
ALTER TABLE growth_items ADD COLUMN detail_ordinal INTEGER;
ALTER TABLE growth_edges ADD COLUMN detail_ordinal INTEGER;
ALTER TABLE growth_signals ADD COLUMN detail_ordinal INTEGER;
ALTER TABLE growth_module_labels ADD COLUMN detail_ordinal INTEGER;
ALTER TABLE growth_live_items ADD COLUMN detail_ordinal INTEGER;
ALTER TABLE growth_live_edges ADD COLUMN detail_ordinal INTEGER;
ALTER TABLE growth_live_signals ADD COLUMN detail_ordinal INTEGER;
ALTER TABLE growth_live_module_labels ADD COLUMN detail_ordinal INTEGER;
ALTER TABLE run_digests ADD COLUMN digest_sequence INTEGER;
ALTER TABLE migration_jobs ADD COLUMN job_sequence INTEGER;
ALTER TABLE run_control ADD COLUMN run_sequence INTEGER;
ALTER TABLE run_consumer_sources ADD COLUMN source_sequence INTEGER;
ALTER TABLE run_settlements ADD COLUMN settlement_sequence INTEGER;
ALTER TABLE run_effects ADD COLUMN effect_sequence INTEGER;
ALTER TABLE flow_control ADD COLUMN flow_sequence INTEGER;
ALTER TABLE run_input_materializations ADD COLUMN materialization_sequence INTEGER;
ALTER TABLE run_input_materializations ADD COLUMN exit_proof_json TEXT;
ALTER TABLE reports ADD COLUMN creation_sequence INTEGER;
ALTER TABLE mcp_conversation_launches ADD COLUMN launch_sequence INTEGER;
CREATE TABLE database_record_order_namespaces(
 id TEXT PRIMARY KEY,project_id TEXT NOT NULL,table_name TEXT NOT NULL CHECK(table_name IN ('run_control','run_consumer_sources','run_effects','run_input_materializations')),
 source_hash TEXT NOT NULL,request_key TEXT NOT NULL,
 offset INTEGER NOT NULL CHECK(offset>=0),maximum INTEGER NOT NULL CHECK(maximum>0),
 end_sequence INTEGER NOT NULL CHECK(end_sequence=offset+maximum),
 state TEXT NOT NULL CHECK(state IN ('preparing','active')),
 UNIQUE(project_id,table_name));
CREATE INDEX database_record_order_end ON database_record_order_namespaces(table_name,end_sequence);
ALTER TABLE run_control ADD COLUMN sequence_namespace TEXT REFERENCES database_record_order_namespaces(id);
ALTER TABLE run_consumer_sources ADD COLUMN sequence_namespace TEXT REFERENCES database_record_order_namespaces(id);
ALTER TABLE run_effects ADD COLUMN sequence_namespace TEXT REFERENCES database_record_order_namespaces(id);
ALTER TABLE run_input_materializations ADD COLUMN sequence_namespace TEXT REFERENCES database_record_order_namespaces(id);
CREATE TRIGGER record_order_active_immutable BEFORE UPDATE ON database_record_order_namespaces
WHEN OLD.state='active' AND (NEW.id IS NOT OLD.id OR NEW.project_id IS NOT OLD.project_id OR NEW.table_name IS NOT OLD.table_name
 OR NEW.source_hash IS NOT OLD.source_hash OR NEW.request_key IS NOT OLD.request_key OR NEW.offset IS NOT OLD.offset
 OR NEW.maximum IS NOT OLD.maximum OR NEW.end_sequence IS NOT OLD.end_sequence OR NEW.state IS NOT OLD.state)
BEGIN SELECT RAISE(ABORT,'record_order_active_immutable'); END;
${['run_control','run_consumer_sources','run_effects','run_input_materializations'].map(table => `
CREATE TRIGGER record_order_${table}_insert BEFORE INSERT ON ${table}
WHEN NEW.sequence_namespace IS NOT NULL AND NOT EXISTS(SELECT 1 FROM database_record_order_namespaces
 WHERE id=NEW.sequence_namespace AND project_id=NEW.project_id AND table_name='${table}')
BEGIN SELECT RAISE(ABORT,'record_order_namespace_scope_invalid'); END;
CREATE TRIGGER record_order_${table}_update BEFORE UPDATE OF sequence_namespace,project_id ON ${table}
WHEN NEW.sequence_namespace IS NOT NULL AND NOT EXISTS(SELECT 1 FROM database_record_order_namespaces
 WHERE id=NEW.sequence_namespace AND project_id=NEW.project_id AND table_name='${table}')
BEGIN SELECT RAISE(ABORT,'record_order_namespace_scope_invalid'); END;
`).join('\n')}
${generationProjectionTriggersSchemaSql}
` }, {
  version: 83, sql: contentLifecycleColdAliasesSchemaSql
}, { version: 84, sql: `
-- Shared stdout prefixes require a reader aware of the new output representation.
-- Only restart the binary log pass. Keep the append tail and reference proofs.
UPDATE database_meta SET value='0' WHERE key='storage_log_content_cursor';
UPDATE database_meta SET value=CAST((SELECT content_cursor FROM content_lifecycle_progress WHERE id=1) AS TEXT)
 WHERE key='storage_log_content_upper';
${sharedOutputReleaseSql}
CREATE TABLE run_terminal_retention(
 run_id TEXT NOT NULL REFERENCES runs(id),
 stream TEXT NOT NULL CHECK(stream IN ('stdout','stderr','output')),
 next_sequence INTEGER NOT NULL CHECK(next_sequence>=0),
 byte_offset INTEGER NOT NULL CHECK(byte_offset>=0),
 pending INTEGER NOT NULL CHECK(pending IN (0,1)),
 source_hash TEXT,
 PRIMARY KEY(run_id,stream));
CREATE INDEX terminal_purge_pending ON run_terminal_retention(run_id,stream) WHERE pending=1;
` }, { version: 85, sql: storagePackingSql + storageBlocksSql + storageArchivesSql }];
