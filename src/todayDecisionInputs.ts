import { createHash } from 'crypto';
import type { RoadmapNodeLike, SolopreneurProject } from './projectPortfolio.js';

export interface TodayLearningInput {
  revision: string;
  instructions: string;
  projects: Array<{ root: string; lessons: Array<{
    objectId: string; revision: number; summary: string; appliesWhen: string; doesNotApplyWhen: string;
    doThis: string; avoidThis: string; verification: string;
    outcomes: Array<{ verdict: string; result: string; evidence: string[] }>;
  }> }>;
}

export interface TodaySourceGuard { projects: SolopreneurProject[]; revision: string; registryRevision: string }

const hash = (value: unknown): string => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export function todayRegistryRevision(registry: { projects: SolopreneurProject[]; hiddenProjects: string[] }): string {
  return hash({ projects: registry.projects, hiddenProjects: [...registry.hiddenProjects].sort() });
}

export function todayRoadmapRevision(nodes: RoadmapNodeLike[]): string {
  return hash(nodes.map(node => ({
    id: String(node.id || '').trim(), title: String(node.title || '').trim(), stage: String(node.stage || '').trim(),
    status: String(node.status || 'Pending').trim() || 'Pending', agentCli: String(node.agentCli || '').trim(), dependencies: String(node.dependencies || '').trim()
  })).filter(node => node.id));
}

export function todayRoadmapSnapshotRevision(snapshot: { acceptedHash: string; revision: number; generation: number; projectedGeneration: number; pending: boolean }): string {
  return hash([snapshot.acceptedHash, snapshot.revision, snapshot.generation, snapshot.projectedGeneration, snapshot.pending]);
}

export function todaySecurityRevision(securityValue: unknown, remediationValue: unknown): string {
  const envelope = securityValue && typeof securityValue === 'object' ? securityValue as Record<string, unknown> : {};
  const cache = envelope.cache && typeof envelope.cache === 'object' ? envelope.cache as Record<string, unknown> : envelope;
  const alerts = Array.isArray(cache.alerts) ? cache.alerts.map(value => {
    const alert = value && typeof value === 'object' ? value as Record<string, unknown> : {};
    return {
      alertId: String(alert.alertId || ''), source: String(alert.source || ''), title: String(alert.title || ''),
      severity: String(alert.severity || ''), state: String(alert.state || ''), url: String(alert.url || '')
    };
  }).filter(alert => ['critical', 'high'].includes(alert.severity.toLowerCase()) && alert.state.toLowerCase() === 'open')
    .sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right))) : [];
  const coverage = cache.coverage && typeof cache.coverage === 'object'
    ? Object.fromEntries(Object.entries(cache.coverage as Record<string, unknown>).sort(([left], [right]) => left.localeCompare(right))) : {};
  const remediation = remediationValue && typeof remediationValue === 'object' ? remediationValue as Record<string, unknown> : {};
  return hash({
    complete: cache.complete === true,
    coverage,
    alerts,
    candidate: cache.remediation || null,
    remediation: {
      batchId: String(remediation.batchId || ''), fingerprint: String(remediation.fingerprint || ''),
      status: String(remediation.status || ''), alertIds: Array.isArray(remediation.alertIds) ? remediation.alertIds.map(String).sort() : [],
      waitingReason: String(remediation.waitingReason || ''), resultRevision: String(remediation.resultRevision || '')
    }
  });
}

export function todaySourceRevision(projects: SolopreneurProject[], roadmaps: Map<string, string>, learningRevision = '', securityRevisions: Map<string, string> = new Map()): string {
  return hash({ projects: projects.map(project => ({
    name: String(project.name || ''), path: String(project.path || ''), type: String(project.type || ''),
    priority: String(project.priority || ''), pinnedAt: String(project.pinnedAt || ''), roadmapRevision: roadmaps.get(project.path) || todayRoadmapRevision([]),
    securityRevision: securityRevisions.get(project.path) || ''
  })), learningRevision });
}
