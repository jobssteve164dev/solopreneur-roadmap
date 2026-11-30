import * as childProcess from 'child_process';
import * as crypto from 'crypto';
import * as fs from 'fs';

import { commandExists, resolveCommandOnSearchPath } from './agentCli';
import { ExternalDataLoadOptions, invalidateExternalData, loadExternalData } from './externalDataLoader';
import { RuntimeDataRequest, sendRuntimeDataRequest } from './autonomousRuntimeControl';
import { normalizeGlobalDataPathForExtension, type ProjectRegistrySnapshot } from './projectRegistry';

const DELIVERY_WORKFLOW_RUN_DISPLAY_LIMIT = 3;
const DELIVERY_WORKFLOW_RUN_FETCH_LIMIT = 20;
const PULL_REQUEST_DISPLAY_LIMIT = 5;

type ExternalSignalDataRequest = (root: string, request: RuntimeDataRequest) => Promise<unknown>;
let externalSignalDataRequest: ExternalSignalDataRequest = sendRuntimeDataRequest;

export function configureExternalSignalDataRequest(request: ExternalSignalDataRequest): void {
  externalSignalDataRequest = request;
}

function requestExternalSignalData<T>(root: string, request: RuntimeDataRequest): Promise<T> {
  return externalSignalDataRequest(root, request) as Promise<T>;
}

export interface ProjectIssueItem {
  number: number;
  title: string;
  body: string;
  state: string;
  category: string;
  priority: string;
  labels: string[];
  comments: number;
  thumbsUp: number;
  url: string;
  updatedAt: string;
}

export interface ProjectIssueComment {
  author: string;
  body: string;
  createdAt: string;
}

export interface ProjectIssueSummary {
  available: boolean;
  loading: boolean;
  stale: boolean;
  syncedAt: string;
  repo: string;
  total: number;
  open: number;
  byCategory: Record<string, number>;
  byPriority: Record<string, number>;
  items: ProjectIssueItem[];
  message: string;
}

export interface ProjectPullRequestItem {
  number: number;
  title: string;
  body: string;
  state: string;
  isDraft: boolean;
  author: string;
  headRefName: string;
  baseRefName: string;
  reviewDecision: string;
  mergeStateStatus: string;
  comments: number;
  url: string;
  updatedAt: string;
}

export interface ProjectPullRequestSummary {
  available: boolean;
  loading: boolean;
  stale: boolean;
  syncedAt: string;
  repo: string;
  total: number;
  open: number;
  draft: number;
  reviewRequested: number;
  blocked: number;
  items: ProjectPullRequestItem[];
  message: string;
}


export interface IssueCacheFile {
  schemaVersion: number;
  repo: string;
  syncedAt: string;
  issues: ProjectIssueItem[];
  details: Record<string, {
    syncedAt: string;
    issue: ProjectIssueItem;
    comments: ProjectIssueComment[];
  }>;
}

export interface PullRequestCacheFile {
  schemaVersion: number;
  repo: string;
  syncedAt: string;
  pullRequests: ProjectPullRequestItem[];
}


export function createEmptyIssueSummary(message = ''): ProjectIssueSummary {
  return {
    available: false,
    loading: false,
    stale: false,
    syncedAt: '',
    repo: '',
    total: 0,
    open: 0,
    byCategory: {},
    byPriority: {},
    items: [],
    message
  };
}

export function createEmptyPullRequestSummary(message = ''): ProjectPullRequestSummary {
  return {
    available: false,
    loading: false,
    stale: false,
    syncedAt: '',
    repo: '',
    total: 0,
    open: 0,
    draft: 0,
    reviewRequested: 0,
    blocked: 0,
    items: [],
    message
  };
}

export interface ProjectDeliverySummary {
  available: boolean;
  loading: boolean;
  stale: boolean;
  syncedAt: string;
  repo: string;
  latestRelease: string;
  latestReleaseAt: string;
  latestReleaseUrl: string;
  failedWorkflowRuns: number;
  latestWorkflowName: string;
  latestWorkflowStatus: string;
  latestWorkflowConclusion: string;
  latestWorkflowUrl: string;
  recentWorkflowRuns: Array<{
    name: string;
    displayTitle: string;
    status: string;
    conclusion: string;
    createdAt: string;
    updatedAt: string;
    url: string;
  }>;
  message: string;
}

export interface ProjectSecurityAlert {
  alertId?: string;
  source: string;
  title: string;
  severity: string;
  state: string;
  url: string;
  packageName?: string;
  manifestPath?: string;
  vulnerableVersionRange?: string;
  firstPatchedVersion?: string;
  ruleId?: string;
  location?: { path: string; startLine?: number; endLine?: number };
}

export interface ProjectSecuritySummary {
  available: boolean;
  loading: boolean;
  stale: boolean;
  syncedAt: string;
  repo: string;
  openCriticalHigh: number;
  openTotal: number;
  status: 'healthy' | 'risk' | 'unconfigured' | 'unknown';
  alerts: ProjectSecurityAlert[];
  lastKnownHigh?: ProjectSecurityAlert[];
  message: string;
  remediationCandidate?: { threshold: number; batchId: string; fingerprint: string };
}

export interface DeliveryCacheFile {
  schemaVersion: number;
  repo: string;
  syncedAt: string;
  latestRelease: {
    tagName: string;
    name: string;
    publishedAt: string;
    url: string;
  } | null;
  workflowRuns: Array<{
    name: string;
    displayTitle: string;
    status: string;
    conclusion: string;
    createdAt: string;
    updatedAt: string;
    url: string;
  }>;
}

export interface SecurityCacheFile {
  complete?: boolean;
  coverage?: Record<string, boolean>;
  remediation?: { threshold: number; batchId: string; fingerprint: string };
  observation?: {
    episode?: { fingerprint: string; batchId: string };
    openHigh: string[];
    newlyObservedHigh: string[];
    noLongerHigh: string[];
    awaitingRecheck: string[];
  };
  schemaVersion: number;
  repo: string;
  syncedAt: string;
  alerts: ProjectSecurityAlert[];
  lastKnownHigh?: ProjectSecurityAlert[];
  message: string;
}

export interface CachedExternalSignals {
  issues: ProjectIssueSummary | null;
  pullRequests: ProjectPullRequestSummary | null;
  delivery: ProjectDeliverySummary | null;
  security: ProjectSecuritySummary | null;
}

export interface ExternalSignalLoadOptions extends ExternalDataLoadOptions {
  globalDataPath?: string;
  resolvedRepo?: string | null;
}
interface AnalysisState<T> { objectId: string | null; revision: number; value: T | null }
interface ExternalProjection<T> { generation?: number; requestedAt: number; requestId?: string; cache: T }
interface ExternalRefreshToken { generation: number; requestId: string; requestedAt: number }

function externalRequestTime(): number {
  return performance.timeOrigin + performance.now();
}

function externalDataRoot(globalDataPath: string, projectPath: string): string {
  return normalizeGlobalDataPathForExtension(globalDataPath, projectPath);
}

async function readExternalProjection<T>(globalDataPath: string, projectPath: string, key: string): Promise<AnalysisState<ExternalProjection<T>>> {
  return requestExternalSignalData<AnalysisState<ExternalProjection<T>>>(externalDataRoot(globalDataPath, projectPath), {
    operation: 'read_analysis_state', input: { root: projectPath, namespace: 'external', key }
  });
}

async function readExternalCache<T extends { repo?: string }>(globalDataPath: string, projectPath: string, key: string, expectedRepo: string): Promise<T | null> {
  const state = await readExternalProjection<T>(globalDataPath, projectPath, key);
  const value: any = state.value;
  const cache = value?.cache || value || null;
  return cache && cache.repo === expectedRepo ? cache : null;
}

async function beginExternalRefresh(globalDataPath: string, projectPath: string, key: string): Promise<ExternalRefreshToken> {
  const requestId = crypto.randomUUID();
  const reserved = await requestExternalSignalData<{ requestId: string; generation: number }>(externalDataRoot(globalDataPath, projectPath), {
    operation: 'reserve_external_refresh', input: { root: projectPath, key, requestId }
  });
  return { ...reserved, requestedAt: externalRequestTime() };
}

async function commitExternalCache<T extends { repo?: string }>(globalDataPath: string, projectPath: string, key: string, request: ExternalRefreshToken, cache: T): Promise<T> {
  const committed = await requestExternalSignalData<{ accepted: boolean; state: AnalysisState<ExternalProjection<T>> }>(externalDataRoot(globalDataPath, projectPath), {
    operation: 'commit_external_refresh', input: { root: projectPath, key, ...request, cache }
  });
  const accepted = committed.state.value?.cache;
  if (accepted !== undefined && (cache.repo === undefined || accepted.repo === cache.repo)) return committed.accepted ? cache : accepted as T;
  throw new Error('external_refresh_superseded');
}

export function createLoadingIssueSummary(): ProjectIssueSummary {
  return {
    ...createEmptyIssueSummary('Loading GitHub Issues'),
    loading: true
  };
}

export function createLoadingPullRequestSummary(): ProjectPullRequestSummary {
  return {
    ...createEmptyPullRequestSummary('Loading GitHub pull requests'),
    loading: true
  };
}

export function createEmptyDeliverySummary(message = ''): ProjectDeliverySummary {
  return {
    available: false,
    loading: false,
    stale: false,
    syncedAt: '',
    repo: '',
    latestRelease: '',
    latestReleaseAt: '',
    latestReleaseUrl: '',
    failedWorkflowRuns: 0,
    latestWorkflowName: '',
    latestWorkflowStatus: '',
    latestWorkflowConclusion: '',
    latestWorkflowUrl: '',
    recentWorkflowRuns: [],
    message
  };
}

export function createLoadingDeliverySummary(): ProjectDeliverySummary {
  return {
    ...createEmptyDeliverySummary('Loading delivery signals'),
    loading: true
  };
}

export function createEmptySecuritySummary(message = ''): ProjectSecuritySummary {
  return {
    available: false,
    loading: false,
    stale: false,
    syncedAt: '',
    repo: '',
    openCriticalHigh: 0,
    openTotal: 0,
    status: message ? 'unknown' : 'unconfigured',
    alerts: [],
    message
  };
}

export function createLoadingSecuritySummary(): ProjectSecuritySummary {
  return {
    ...createEmptySecuritySummary('Loading security signals'),
    loading: true,
    status: 'unknown'
  };
}

function parseGithubPullRequest(rawPr: any): ProjectPullRequestItem {
  return {
    number: Number(rawPr?.number || 0),
    title: String(rawPr?.title || ''),
    body: String(rawPr?.body || ''),
    state: String(rawPr?.state || ''),
    isDraft: Boolean(rawPr?.isDraft),
    author: String(rawPr?.author?.login || rawPr?.author || ''),
    headRefName: String(rawPr?.headRefName || ''),
    baseRefName: String(rawPr?.baseRefName || ''),
    reviewDecision: String(rawPr?.reviewDecision || ''),
    mergeStateStatus: String(rawPr?.mergeStateStatus || ''),
    comments: Number(rawPr?.comments || 0),
    url: String(rawPr?.url || ''),
    updatedAt: String(rawPr?.updatedAt || '')
  };
}

function normalizeSecuritySeverity(value: string): string {
  const normalized = String(value || '').trim().toLowerCase();
  if (['critical', 'high', 'medium', 'low'].includes(normalized)) {
    return normalized;
  }
  if (['error', 'warning', 'note'].includes(normalized)) {
    return normalized === 'error' ? 'high' : normalized === 'warning' ? 'medium' : 'low';
  }
  return normalized || 'unknown';
}

function parseSecurityAlert(raw: any): ProjectSecurityAlert {
  return {
    source: String(raw?.source || ''),
    title: String(raw?.title || ''),
    severity: normalizeSecuritySeverity(raw?.severity || ''),
    state: String(raw?.state || 'open').toLowerCase(),
    url: String(raw?.url || ''),
    ...(raw?.packageName ? { packageName: String(raw.packageName) } : {}),
    ...(raw?.manifestPath ? { manifestPath: String(raw.manifestPath) } : {}),
    ...(raw?.vulnerableVersionRange ? { vulnerableVersionRange: String(raw.vulnerableVersionRange) } : {}),
    ...(raw?.firstPatchedVersion ? { firstPatchedVersion: String(raw.firstPatchedVersion) } : {}),
    ...(raw?.ruleId ? { ruleId: String(raw.ruleId) } : {}),
    ...(raw?.location?.path ? { location: {
      path: String(raw.location.path),
      ...(Number.isSafeInteger(raw.location.startLine) ? { startLine: Number(raw.location.startLine) } : {}),
      ...(Number.isSafeInteger(raw.location.endLine) ? { endLine: Number(raw.location.endLine) } : {})
    } } : {})
  };
}

export function summarizeIssueItems(repo: string, items: ProjectIssueItem[], syncedAt = '', stale = false): ProjectIssueSummary {
  const byCategory: Record<string, number> = {};
  const byPriority: Record<string, number> = {};
  for (const issue of items.filter((issue) => issue.state === 'OPEN')) {
    byCategory[issue.category] = (byCategory[issue.category] || 0) + 1;
    if (issue.priority) {
      byPriority[issue.priority] = (byPriority[issue.priority] || 0) + 1;
    }
  }
  return {
    available: true,
    loading: false,
    stale,
    syncedAt,
    repo,
    total: items.length,
    open: items.filter((issue) => issue.state === 'OPEN').length,
    byCategory,
    byPriority,
    items: items
      .filter((issue) => issue.state === 'OPEN')
      .sort((a, b) => {
        const priorityRank: Record<string, number> = { P0: 0, P1: 1, P2: 2, '': 3 };
        return (priorityRank[a.priority] ?? 3) - (priorityRank[b.priority] ?? 3) || b.thumbsUp - a.thumbsUp || b.comments - a.comments;
      })
      .slice(0, 5),
    message: stale ? 'Showing last synced GitHub Issues' : ''
  };
}

export function summarizePullRequestItems(repo: string, items: ProjectPullRequestItem[], syncedAt = '', stale = false): ProjectPullRequestSummary {
  const openItems = items.filter((pr) => pr.state === 'OPEN');
  const draftCount = openItems.filter((pr) => pr.isDraft).length;
  const reviewRequestedCount = openItems.filter((pr) => String(pr.reviewDecision || '').toUpperCase() === 'REVIEW_REQUIRED').length;
  const blockedCount = openItems.filter((pr) => ['DIRTY', 'BLOCKED', 'UNKNOWN'].includes(String(pr.mergeStateStatus || '').toUpperCase())).length;
  return {
    available: true,
    loading: false,
    stale,
    syncedAt,
    repo,
    total: items.length,
    open: stale ? 0 : openItems.length,
    draft: stale ? 0 : draftCount,
    reviewRequested: stale ? 0 : reviewRequestedCount,
    blocked: stale ? 0 : blockedCount,
    items: openItems
      .sort((a, b) => {
        const rank = (pr: ProjectPullRequestItem) => {
          if (['DIRTY', 'BLOCKED', 'UNKNOWN'].includes(String(pr.mergeStateStatus || '').toUpperCase())) return 0;
          if (String(pr.reviewDecision || '').toUpperCase() === 'REVIEW_REQUIRED') return 1;
          if (pr.isDraft) return 3;
          return 2;
        };
        return rank(a) - rank(b) || Date.parse(String(b.updatedAt || '')) - Date.parse(String(a.updatedAt || ''));
      })
      .slice(0, PULL_REQUEST_DISPLAY_LIMIT),
    message: stale ? 'Showing last synced GitHub pull requests' : ''
  };
}

export function summarizeSecurityCache(repo: string, cache: SecurityCacheFile, stale = false): ProjectSecuritySummary {
  const openAlerts = (cache.alerts || []).filter((alert) => !alert.state || alert.state === 'open');
  const priorityAlerts = openAlerts.filter((alert) => ['critical', 'high'].includes(alert.severity));
  const visibleAlerts = new Map<string, ProjectSecurityAlert>();
  const visibleAlertKey = (alert: ProjectSecurityAlert) => alert.alertId || JSON.stringify([
    alert.source,
    alert.title,
    alert.severity,
    alert.url,
    alert.packageName,
    alert.manifestPath,
    alert.ruleId,
    alert.location
  ]);
  for (const alert of [
    ...priorityAlerts,
    ...(cache.lastKnownHigh || []).filter((alert) => !alert.state || alert.state === 'open'),
    ...openAlerts.filter((alert) => !['critical', 'high'].includes(alert.severity))
  ]) {
    visibleAlerts.set(visibleAlertKey(alert), alert);
  }
  return {
    available: true,
    loading: false,
    stale,
    syncedAt: cache.syncedAt,
    repo,
    openCriticalHigh: stale ? 0 : priorityAlerts.length,
    openTotal: stale ? 0 : openAlerts.length,
    status: stale ? 'unknown' : priorityAlerts.length > 0 ? 'risk' : cache.complete === true ? 'healthy' : 'unknown',
    lastKnownHigh: cache.lastKnownHigh || [],
    alerts: [...visibleAlerts.values()],
    ...(cache.remediation ? { remediationCandidate: cache.remediation } : {}),
    message: stale ? 'Showing last synced security signals' : cache.message
  };
}

export function summarizeDeliveryCache(repo: string, cache: DeliveryCacheFile, stale = false): ProjectDeliverySummary {
  const allRuns = Array.isArray(cache.workflowRuns) ? cache.workflowRuns : [];
  const latestRun = allRuns[0] || null;

  // Group by workflow name and keep only the latest run for each workflow
  const uniqueRunsMap = new Map();
  for (const run of allRuns) {
    const wfName = run.name || run.displayTitle || 'default';
    if (!uniqueRunsMap.has(wfName)) {
      uniqueRunsMap.set(wfName, run);
    }
  }
  const latestRunsOfEachWorkflow = Array.from(uniqueRunsMap.values());

  const failedWorkflowRuns = stale
    ? 0
    : latestRunsOfEachWorkflow
      .filter((run) => ['failure', 'timed_out', 'action_required'].includes(String(run.conclusion || '').toLowerCase()))
      .length;

  return {
    available: true,
    loading: false,
    stale,
    syncedAt: cache.syncedAt,
    repo,
    latestRelease: cache.latestRelease?.tagName || cache.latestRelease?.name || '',
    latestReleaseAt: cache.latestRelease?.publishedAt || '',
    latestReleaseUrl: cache.latestRelease?.url || '',
    failedWorkflowRuns,
    latestWorkflowName: latestRun?.displayTitle || latestRun?.name || '',
    latestWorkflowStatus: latestRun?.status || '',
    latestWorkflowConclusion: latestRun?.conclusion || '',
    latestWorkflowUrl: latestRun?.url || '',
    recentWorkflowRuns: latestRunsOfEachWorkflow,
    message: stale ? 'Showing last synced delivery signals' : ''
  };
}

function createIssueCache(repo: string, issues: ProjectIssueItem[], details: IssueCacheFile['details'] = {}): IssueCacheFile {
  return {
    schemaVersion: 1,
    repo,
    syncedAt: new Date().toISOString(),
    issues,
    details
  };
}

export async function readCachedIssueDetails(projectPath: string, issueNumber: number, globalDataPath = '', resolvedRepo?: string): Promise<{ ok: boolean; issue?: ProjectIssueItem; comments: ProjectIssueComment[]; message: string; stale: boolean } | null> {
  const repo = resolvedRepo === undefined ? getGithubRepoSlug(projectPath) : resolvedRepo;
  const cache = await readExternalCache<IssueCacheFile>(globalDataPath, projectPath, 'issues', repo);
  const detail = cache?.details[String(issueNumber)];
  if (!detail) {
    return null;
  }
  return {
    ok: true,
    issue: detail.issue,
    comments: detail.comments,
    message: 'Showing last synced issue discussion',
    stale: true
  };
}

function getGithubRepoSlug(projectPath: string): string {
  if (!projectPath || !fs.existsSync(projectPath)) {
    return '';
  }
  let result: childProcess.SpawnSyncReturns<string>;
  try {
    result = childProcess.spawnSync('git', ['-C', projectPath, 'remote', 'get-url', 'origin'], {
      encoding: 'utf8',
      timeout: 1800,
      stdio: ['ignore', 'pipe', 'ignore']
    });
  } catch {
    return '';
  }
  const remote = String(result.stdout || '').trim();
  if (!remote) {
    return '';
  }
  const match = remote.match(/github\.com[:/](.+?)(?:\.git)?$/i);
  const repo = match ? match[1].replace(/\.git$/i, '') : '';
  return repo;
}

export async function resolveGithubRepoSlug(projectPath: string): Promise<string | null> {
  if (!projectPath || !fs.existsSync(projectPath)) return '';
  const result = await runProcessAsync('git', ['-C', projectPath, 'remote', 'get-url', 'origin'], 1800);
  if (!result.ok) {
    return /timed out|enoent|spawn/i.test(result.stderr) ? null : '';
  }
  const remote = String(result.stdout || '').trim();
  const match = remote.match(/github\.com[:/](.+?)(?:\.git)?$/i);
  return match ? match[1].replace(/\.git$/i, '') : '';
}

function normalizeIssueLabel(label: string): string {
  return String(label || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function normalizeIssueCategory(labels: string[]): string {
  const normalized = labels.map(normalizeIssueLabel);
  const has = (candidates: string[]) => normalized.some((label) => candidates.includes(label));
  if (has(['bug', 'type: bug', 'kind/bug', 'defect', 'regression', 'perf'])) return 'bug';
  if (has(['tech debt', 'tech-debt', 'debt', 'refactor', 'cleanup', 'maintenance', 'architecture'])) return 'tech-debt';
  if (has(['feature', 'enhancement', 'request', 'feature request', 'feature-request', 'type: feature', 'customer'])) return 'feature-request';
  if (has(['docs', 'documentation', 'readme'])) return 'documentation';
  if (has(['quick-note', 'quick note', 'note'])) return 'quick-note';
  if (has(['discussion', 'question', 'idea', 'proposal', 'rfc'])) return 'discussion';
  return 'discussion';
}

function normalizeIssuePriority(labels: string[]): string {
  const normalized = labels.map(normalizeIssueLabel);
  const has = (candidates: string[]) => normalized.some((label) => candidates.includes(label));
  if (has(['p0', 'priority: critical', 'critical', 'urgent', 'blocker', 'sev1'])) return 'P0';
  if (has(['p1', 'priority: high', 'high', 'sev2'])) return 'P1';
  if (has(['p2', 'priority: medium', 'medium', 'normal', 'sev3'])) return 'P2';
  return '';
}

function getReactionCount(reactionGroups: any[], content: string): number {
  const group = Array.isArray(reactionGroups)
    ? reactionGroups.find((candidate) => String(candidate?.content || '').toUpperCase() === content)
    : null;
  return Number(group?.users?.totalCount || 0);
}

function toGithubLabel(category: string): string {
  if (category === 'bug') return 'bug';
  if (category === 'feature-request') return 'feature-request';
  if (category === 'tech-debt') return 'tech-debt';
  if (category === 'documentation') return 'documentation';
  if (category === 'quick-note') return 'quick-note';
  return 'discussion';
}

export function getProjectIssueLabels(category: string, priority: string): string[] {
  return [toGithubLabel(category), priority].filter(Boolean);
}

function getGithubIssueLabelMeta(label: string): { color: string; description: string } {
  if (label === 'bug') return { color: 'd73a4a', description: 'Something is not working' };
  if (label === 'feature-request') return { color: '7c4dff', description: 'New capability or product request' };
  if (label === 'tech-debt') return { color: 'fbca04', description: 'Technical debt or maintenance work' };
  if (label === 'documentation') return { color: '0075ca', description: 'Documentation improvement' };
  if (label === 'discussion') return { color: 'd4c5f9', description: 'Open discussion or decision input' };
  if (label === 'quick-note') return { color: '00e676', description: 'Quick note or task' };
  if (label === 'P0') return { color: 'b60205', description: 'Critical priority' };
  if (label === 'P1') return { color: 'd93f0b', description: 'High priority' };
  if (label === 'P2') return { color: 'fbca04', description: 'Medium priority' };
  return { color: 'ededed', description: 'SoloMap issue label' };
}

function ensureGithubIssueLabel(projectPath: string, label: string): void {
  const meta = getGithubIssueLabelMeta(label);
  runGhIssueCommand(projectPath, [
    'label',
    'create',
    label,
    '--color',
    meta.color,
    '--description',
    meta.description,
    '--force'
  ], 6000);
}

async function ensureGithubIssueLabelAsync(projectPath: string, repo: string, label: string): Promise<void> {
  const meta = getGithubIssueLabelMeta(label);
  await runGhIssueCommandAsync(projectPath, [
    'label', 'create', label, '--color', meta.color, '--description', meta.description, '--force'
  ], 6000, repo);
}

export function parseIssueNumberFromOutput(output: string): number {
  const match = String(output || '').match(/\/issues\/(\d+)(?:\b|$)/);
  return match ? Number(match[1]) : 0;
}

function parseGithubIssue(rawIssue: any): ProjectIssueItem {
  const labels = Array.isArray(rawIssue.labels) ? rawIssue.labels.map((label: any) => String(label?.name || label || '')) : [];
  return {
    number: Number(rawIssue.number || 0),
    title: String(rawIssue.title || ''),
    body: String(rawIssue.body || ''),
    state: String(rawIssue.state || ''),
    category: normalizeIssueCategory(labels),
    priority: normalizeIssuePriority(labels),
    labels,
    comments: Number(rawIssue.comments || 0),
    thumbsUp: getReactionCount(rawIssue.reactionGroups || [], 'THUMBS_UP'),
    url: String(rawIssue.url || ''),
    updatedAt: String(rawIssue.updatedAt || '')
  };
}

function runGhIssueCommand(projectPath: string, args: string[], timeout = 6000): { ok: boolean; stdout: string; stderr: string; repo: string } {
  const repo = getGithubRepoSlug(projectPath);
  if (!repo) {
    return { ok: false, stdout: '', stderr: 'No GitHub remote', repo: '' };
  }
  if (!commandExists('gh')) {
    return { ok: false, stdout: '', stderr: 'GitHub CLI not found', repo };
  }
  const result = childProcess.spawnSync('gh', args.includes('--repo') ? args : [...args, '--repo', repo], {
    encoding: 'utf8',
    timeout,
    stdio: ['ignore', 'pipe', 'pipe']
  });
  return {
    ok: result.status === 0,
    stdout: String(result.stdout || ''),
    stderr: String(result.stderr || ''),
    repo
  };
}

function runProcessAsync(command: string, args: string[], timeout = 6000, refreshOnOutput = false): Promise<{ ok: boolean; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = childProcess.spawn(command, args, {
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let settled = false;
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      if (settled) {
        return;
      }
      settled = true;
      child.kill();
      resolve({ ok: false, stdout, stderr: stderr || `Command timed out after ${timeout}ms` });
    }, timeout);
    child.stdout?.setEncoding('utf8');
    child.stderr?.setEncoding('utf8');
    child.stdout?.on('data', (chunk) => {
      if (refreshOnOutput && !settled) timer.refresh();
      stdout += String(chunk || '');
    });
    child.stderr?.on('data', (chunk) => {
      stderr += String(chunk || '');
    });
    child.on('error', (error) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      resolve({ ok: false, stdout, stderr: String(error.message || error) });
    });
    child.on('close', (code) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      resolve({ ok: code === 0, stdout, stderr });
    });
  });
}

async function runGhIssueCommandAsync(projectPath: string, args: string[], timeout = 6000, resolvedRepo?: string): Promise<{ ok: boolean; stdout: string; stderr: string; repo: string }> {
  const repo = resolvedRepo !== undefined ? resolvedRepo : getGithubRepoSlug(projectPath);
  if (!repo) {
    return { ok: false, stdout: '', stderr: 'No GitHub remote', repo: '' };
  }
  const ghPath = resolveCommandOnSearchPath('gh');
  if (!ghPath) {
    return { ok: false, stdout: '', stderr: 'GitHub CLI not found', repo };
  }
  const result = await runProcessAsync(ghPath, args.includes('--repo') ? args : [...args, '--repo', repo], timeout);
  return { ...result, repo };
}

async function readProjectDeliverySummaryAsync(projectPath: string, repo: string, globalDataPath: string, request: ExternalRefreshToken, isCurrent: () => boolean): Promise<ProjectDeliverySummary> {
  if (!repo) {
    return createEmptyDeliverySummary('No GitHub remote');
  }
  if (!resolveCommandOnSearchPath('gh')) {
    const cache = await readExternalCache<DeliveryCacheFile>(globalDataPath, projectPath, 'delivery', repo);
    return cache ? summarizeDeliveryCache(repo, cache, true) : { ...createEmptyDeliverySummary('GitHub CLI not found'), repo };
  }
  const [releaseResult, runResult] = await Promise.all([
    runGhIssueCommandAsync(projectPath, [
      'release',
      'list',
      '--limit',
      '1',
      '--json',
      'tagName,name,publishedAt'
    ], 4500, repo),
    runGhIssueCommandAsync(projectPath, [
      'run',
      'list',
      '--limit',
      String(DELIVERY_WORKFLOW_RUN_FETCH_LIMIT),
      '--json',
      'name,displayTitle,status,conclusion,createdAt,updatedAt,url'
    ], 4500, repo)
  ]);
  if (!releaseResult.ok && !runResult.ok) {
    const cache = await readExternalCache<DeliveryCacheFile>(globalDataPath, projectPath, 'delivery', repo);
    return cache ? summarizeDeliveryCache(repo, cache, true) : {
      ...createEmptyDeliverySummary(String(releaseResult.stderr || runResult.stderr || 'GitHub delivery signals unavailable').trim()),
      repo
    };
  }
  let latestRelease: DeliveryCacheFile['latestRelease'] = null;
  let workflowRuns: DeliveryCacheFile['workflowRuns'] = [];
  try {
    const releases = releaseResult.ok ? JSON.parse(String(releaseResult.stdout || '[]')) : [];
    const release = Array.isArray(releases) ? releases[0] : null;
    latestRelease = release
      ? {
        tagName: String(release.tagName || ''),
        name: String(release.name || ''),
        publishedAt: String(release.publishedAt || ''),
        url: release.url ? String(release.url) : 'https://github.com/' + repo + '/releases/tag/' + encodeURIComponent(release.tagName || '')
      }
      : null;
  } catch {}
  try {
    const runs = runResult.ok ? JSON.parse(String(runResult.stdout || '[]')) : [];
    workflowRuns = Array.isArray(runs)
      ? runs.map((run: any) => ({
        name: String(run.name || ''),
        displayTitle: String(run.displayTitle || ''),
        status: String(run.status || ''),
        conclusion: String(run.conclusion || ''),
        createdAt: String(run.createdAt || ''),
        updatedAt: String(run.updatedAt || ''),
        url: String(run.url || '')
      })).slice(0, DELIVERY_WORKFLOW_RUN_FETCH_LIMIT)
      : [];
  } catch {}
  const cache: DeliveryCacheFile = {
    schemaVersion: 1,
    repo,
    syncedAt: new Date().toISOString(),
    latestRelease,
    workflowRuns
  };
  if (!isCurrent()) {
    const current = await readExternalCache<DeliveryCacheFile>(globalDataPath, projectPath, 'delivery', repo);
    return current ? summarizeDeliveryCache(repo, current, true) : { ...createEmptyDeliverySummary('A newer refresh is still running'), repo, loading: true };
  }
  const committed = await commitExternalCache(globalDataPath, projectPath, 'delivery', request, cache);
  return summarizeDeliveryCache(repo, committed, committed !== cache);
}

function parseDependabotAlert(raw: any): ProjectSecurityAlert {
  const advisory = raw?.security_advisory || {};
  const dependency = raw?.dependency || {};
  const packageName = String(dependency?.package?.name || advisory?.ghsa_id || 'Dependency alert');
  return {
    source: 'Dependabot',
    title: String(advisory?.summary || packageName),
    severity: normalizeSecuritySeverity(advisory?.severity || raw?.severity || ''),
    state: String(raw?.state || 'open').toLowerCase(),
    url: String(raw?.html_url || raw?.url || ''),
    packageName,
    ...(dependency?.manifest_path ? { manifestPath: String(dependency.manifest_path) } : {}),
    ...(raw?.security_vulnerability?.vulnerable_version_range ? { vulnerableVersionRange: String(raw.security_vulnerability.vulnerable_version_range) } : {}),
    ...(raw?.security_vulnerability?.first_patched_version?.identifier ? { firstPatchedVersion: String(raw.security_vulnerability.first_patched_version.identifier) } : {})
  };
}

function parseCodeScanningAlert(raw: any): ProjectSecurityAlert {
  const rule = raw?.rule || {};
  return {
    source: String(raw?.tool?.name || 'Code scanning'),
    title: String(rule?.description || rule?.name || rule?.id || 'Code scanning alert'),
    severity: normalizeSecuritySeverity(rule?.security_severity_level || ''),
    state: String(raw?.state || 'open').toLowerCase(),
    url: String(raw?.html_url || raw?.url || ''),
    ...(rule?.id ? { ruleId: String(rule.id) } : {}),
    ...(raw?.most_recent_instance?.location?.path ? { location: {
      path: String(raw.most_recent_instance.location.path),
      ...(Number.isSafeInteger(raw.most_recent_instance.location.start_line) ? { startLine: Number(raw.most_recent_instance.location.start_line) } : {}),
      ...(Number.isSafeInteger(raw.most_recent_instance.location.end_line) ? { endLine: Number(raw.most_recent_instance.location.end_line) } : {})
    } } : {})
  };
}

async function readSecurityAlertPages(ghPath: string, repo: string, endpoint: string, parse: (value: unknown) => ProjectSecurityAlert) {
  const byId = new Map<string, ProjectSecurityAlert>();
  const url = `/repos/${repo}/${endpoint}/alerts?state=open&per_page=100`;
  const result = await runProcessAsync(ghPath, ['api', url, '--paginate', '--jq', '.[] | {number,state,html_url,security_advisory:{severity:.security_advisory.severity,summary:.security_advisory.summary},dependency:{package:{name:.dependency.package.name},manifest_path:.dependency.manifest_path},security_vulnerability:{vulnerable_version_range:.security_vulnerability.vulnerable_version_range,first_patched_version:{identifier:.security_vulnerability.first_patched_version.identifier}},rule:{id:.rule.id,security_severity_level:.rule.security_severity_level,description:.rule.description},tool:{name:.tool.name},most_recent_instance:{location:{path:.most_recent_instance.location.path,start_line:.most_recent_instance.location.start_line,end_line:.most_recent_instance.location.end_line}}} | @json'], 6500, true);
  let complete = result.ok;
  for (const line of result.stdout.split('\n').filter(Boolean)) {
    try {
      const row = JSON.parse(line);
      if (!Number.isSafeInteger(row?.number) || row.number < 1) throw new Error('invalid_alert_identity');
      const alertId = `${repo}/${endpoint}/${row.number}`;
      byId.set(alertId, { ...parse(row), alertId });
    } catch {
      complete = false;
    }
  }
  return { endpoint, alerts: [...byId.values()], complete, message: complete ? '' : `${endpoint} could not be fully read` };
}

async function readProjectSecuritySummaryAsync(projectPath: string, repo: string, globalDataPath: string, request: ExternalRefreshToken, isCurrent: () => boolean): Promise<ProjectSecuritySummary> {
  if (!repo) {
    return createEmptySecuritySummary('No GitHub remote');
  }
  const ghPath = resolveCommandOnSearchPath('gh');
  if (!ghPath) {
    const cache = await readExternalCache<SecurityCacheFile>(globalDataPath, projectPath, 'security', repo);
    return cache ? summarizeSecurityCache(repo, cache, true) : { ...createEmptySecuritySummary('GitHub CLI not found'), repo };
  }
  const sources = await Promise.all([
    readSecurityAlertPages(ghPath, repo, 'dependabot', parseDependabotAlert),
    readSecurityAlertPages(ghPath, repo, 'code-scanning', parseCodeScanningAlert)
  ]);
  const alerts = sources.flatMap(source => source.alerts);
  const messages = sources.map(source => source.message).filter(Boolean);
  const [previous, registry] = await Promise.all([
    readExternalCache<SecurityCacheFile>(globalDataPath, projectPath, 'security', repo),
    requestExternalSignalData<ProjectRegistrySnapshot | null>(externalDataRoot(globalDataPath, projectPath), {
      operation: 'read_project_registry', input: {}
    })
  ]);
  const project = registry?.registry.projects.find(candidate => candidate.path === projectPath);
  const threshold = project?.securityRemediationThreshold ?? 1;
  const historicalHigh = [...(previous?.lastKnownHigh || []), ...(previous?.alerts || [])]
    .filter(alert => (!alert.state || alert.state === 'open') && ['critical', 'high'].includes(alert.severity));
  const previousHigh = new Set(historicalHigh.flatMap(alert => alert.alertId ? [alert.alertId] : []));
  const openHigh = alerts.filter(alert => alert.state === 'open' && ['critical', 'high'].includes(alert.severity)).map(alert => alert.alertId!).sort();
  const remaining = new Set(openHigh);
  const covered = new Set(sources.filter(source => source.complete).map(source => source.endpoint));
  const missing = [...previousHigh].filter(id => !remaining.has(id));
  const observed = new Set(alerts.map(alert => alert.alertId));
  const verifiedSource = (id: string) => observed.has(id) || covered.has(id.split('/').slice(-2)[0]);
  const awaitingRecheck = new Set(missing.filter(id => !verifiedSource(id)));
  const retained = historicalHigh.filter(alert => alert.alertId ? awaitingRecheck.has(alert.alertId) : covered.size < sources.length);
  const tracked = [...openHigh, ...awaitingRecheck].sort();
  const fingerprint = crypto.createHash('sha256').update(JSON.stringify(tracked)).digest('hex');
  const episode = previous?.observation?.episode;
  const batchId = episode?.fingerprint === fingerprint ? episode.batchId : request.requestId;
  const cache: SecurityCacheFile = {
    lastKnownHigh: retained,
    ...(project && !registry?.registry.hiddenProjects.includes(projectPath)
      && Number.isSafeInteger(threshold) && threshold > 0 && openHigh.length > 0
      ? { remediation: { threshold, batchId, fingerprint } }
      : {}),
    observation: {
      ...(tracked.length ? { episode: { fingerprint, batchId } } : {}),
      openHigh,
      newlyObservedHigh: openHigh.filter(id => !previousHigh.has(id)),
      noLongerHigh: missing.filter(verifiedSource),
      awaitingRecheck: [...awaitingRecheck]
    },
    coverage: Object.fromEntries(sources.map(source => [source.endpoint, source.complete])),
    complete: sources.every(source => source.complete),
    schemaVersion: 2,
    repo,
    syncedAt: new Date().toISOString(),
    alerts: alerts.filter((alert) => alert.title || alert.source),
    message: messages.filter(Boolean).join(' / ')
  };
  if (!isCurrent()) {
    const current = await readExternalCache<SecurityCacheFile>(globalDataPath, projectPath, 'security', repo);
    return current ? summarizeSecurityCache(repo, current, true) : { ...createEmptySecuritySummary('A newer refresh is still running'), repo, loading: true };
  }
  const committed = await commitExternalCache(globalDataPath, projectPath, 'security', request, cache);
  return summarizeSecurityCache(repo, committed, committed !== cache);
}

async function readProjectIssueSummaryAsync(projectPath: string, repo: string, globalDataPath: string, request: ExternalRefreshToken, isCurrent: () => boolean): Promise<ProjectIssueSummary> {
  if (!repo) {
    return createEmptyIssueSummary('No GitHub remote');
  }
  const result = await runGhIssueCommandAsync(projectPath, [
    'issue',
    'list',
    '--state',
    'all',
    '--limit',
    '100',
    '--json',
    'number,title,body,state,labels,comments,reactionGroups,updatedAt,url'
  ], 4500, repo);
  if (!result.ok) {
    const cache = await readExternalCache<IssueCacheFile>(globalDataPath, projectPath, 'issues', repo);
    if (cache) {
      return summarizeIssueItems(repo, cache.issues, cache.syncedAt, true);
    }
    return {
      ...createEmptyIssueSummary(String(result.stderr || result.stdout || 'GitHub issues unavailable').trim()),
      repo
    };
  }
  let rawIssues: any[] = [];
  try {
    rawIssues = JSON.parse(String(result.stdout || '[]'));
  } catch {
    const cache = await readExternalCache<IssueCacheFile>(globalDataPath, projectPath, 'issues', repo);
    if (cache) {
      return summarizeIssueItems(repo, cache.issues, cache.syncedAt, true);
    }
    return { ...createEmptyIssueSummary('GitHub issue data could not be read'), repo };
  }
  const items = rawIssues.map(parseGithubIssue).filter((issue) => issue.number > 0);
  const existing = await readExternalCache<IssueCacheFile>(globalDataPath, projectPath, 'issues', repo);
  const cache = createIssueCache(repo, items, existing?.details || {});
  if (!isCurrent()) {
    const current = await readExternalCache<IssueCacheFile>(globalDataPath, projectPath, 'issues', repo);
    return current ? summarizeIssueItems(repo, current.issues, current.syncedAt, true) : { ...createEmptyIssueSummary('A newer refresh is still running'), repo, loading: true };
  }
  const committed = await commitExternalCache(globalDataPath, projectPath, 'issues', request, cache);
  return summarizeIssueItems(repo, committed.issues, committed.syncedAt, committed !== cache);
}

async function readProjectPullRequestSummaryAsync(projectPath: string, repo: string, globalDataPath: string, request: ExternalRefreshToken, isCurrent: () => boolean): Promise<ProjectPullRequestSummary> {
  if (!repo) {
    return createEmptyPullRequestSummary('No GitHub remote');
  }
  const result = await runGhIssueCommandAsync(projectPath, [
    'pr',
    'list',
    '--state',
    'all',
    '--limit',
    '50',
    '--json',
    'number,title,body,state,isDraft,author,headRefName,baseRefName,reviewDecision,mergeStateStatus,comments,updatedAt,url'
  ], 5000, repo);
  if (!result.ok) {
    const cache = await readExternalCache<PullRequestCacheFile>(globalDataPath, projectPath, 'pullRequests', repo);
    if (cache) {
      return summarizePullRequestItems(repo, cache.pullRequests, cache.syncedAt, true);
    }
    return {
      ...createEmptyPullRequestSummary(String(result.stderr || result.stdout || 'GitHub pull requests unavailable').trim()),
      repo
    };
  }
  let rawPrs: any[] = [];
  try {
    rawPrs = JSON.parse(String(result.stdout || '[]'));
  } catch {
    const cache = await readExternalCache<PullRequestCacheFile>(globalDataPath, projectPath, 'pullRequests', repo);
    if (cache) {
      return summarizePullRequestItems(repo, cache.pullRequests, cache.syncedAt, true);
    }
    return { ...createEmptyPullRequestSummary('GitHub pull request data could not be read'), repo };
  }
  const pullRequests = rawPrs.map(parseGithubPullRequest).filter((pr) => pr.number > 0);
  const cache: PullRequestCacheFile = {
    schemaVersion: 1,
    repo,
    syncedAt: new Date().toISOString(),
    pullRequests
  };
  if (!isCurrent()) {
    const current = await readExternalCache<PullRequestCacheFile>(globalDataPath, projectPath, 'pullRequests', repo);
    return current ? summarizePullRequestItems(repo, current.pullRequests, current.syncedAt, true) : { ...createEmptyPullRequestSummary('A newer refresh is still running'), repo, loading: true };
  }
  const committed = await commitExternalCache(globalDataPath, projectPath, 'pullRequests', request, cache);
  return summarizePullRequestItems(repo, committed.pullRequests, committed.syncedAt, committed !== cache);
}

export function loadExternalIssueSummary(projectPath: string, options: ExternalSignalLoadOptions = {}): Promise<ProjectIssueSummary> {
  const globalDataPath = externalDataRoot(options.globalDataPath || '', projectPath);
  const repo = options.resolvedRepo !== undefined ? (options.resolvedRepo || '') : getGithubRepoSlug(projectPath);
  return loadExternalData(
    'github-issues',
    projectPath,
    async (isCurrent) => readProjectIssueSummaryAsync(projectPath, repo, globalDataPath, await beginExternalRefresh(globalDataPath, projectPath, 'issues'), isCurrent),
    options,
    `${globalDataPath}\0${repo}`
  );
}

export function loadExternalPullRequestSummary(projectPath: string, options: ExternalSignalLoadOptions = {}): Promise<ProjectPullRequestSummary> {
  const globalDataPath = externalDataRoot(options.globalDataPath || '', projectPath);
  const repo = options.resolvedRepo !== undefined ? (options.resolvedRepo || '') : getGithubRepoSlug(projectPath);
  return loadExternalData(
    'github-pull-requests',
    projectPath,
    async (isCurrent) => readProjectPullRequestSummaryAsync(projectPath, repo, globalDataPath, await beginExternalRefresh(globalDataPath, projectPath, 'pullRequests'), isCurrent),
    options,
    `${globalDataPath}\0${repo}`
  );
}

export function loadExternalDeliverySummary(projectPath: string, options: ExternalSignalLoadOptions = {}): Promise<ProjectDeliverySummary> {
  const globalDataPath = externalDataRoot(options.globalDataPath || '', projectPath);
  const repo = options.resolvedRepo !== undefined ? (options.resolvedRepo || '') : getGithubRepoSlug(projectPath);
  return loadExternalData(
    'github-delivery',
    projectPath,
    async (isCurrent) => readProjectDeliverySummaryAsync(projectPath, repo, globalDataPath, await beginExternalRefresh(globalDataPath, projectPath, 'delivery'), isCurrent),
    options,
    `${globalDataPath}\0${repo}`
  );
}

export function loadExternalSecuritySummary(projectPath: string, options: ExternalSignalLoadOptions = {}): Promise<ProjectSecuritySummary> {
  const globalDataPath = externalDataRoot(options.globalDataPath || '', projectPath);
  const repo = options.resolvedRepo !== undefined ? (options.resolvedRepo || '') : getGithubRepoSlug(projectPath);
  return loadExternalData(
    'github-security',
    projectPath,
    async (isCurrent) => readProjectSecuritySummaryAsync(projectPath, repo, globalDataPath, await beginExternalRefresh(globalDataPath, projectPath, 'security'), isCurrent),
    options,
    `${globalDataPath}\0${repo}`
  );
}

export async function readCachedExternalSignals(projectPath: string, globalDataPath = '', resolvedRepo?: string | null): Promise<CachedExternalSignals | null> {
  const root = externalDataRoot(globalDataPath, projectPath);
  const repo = resolvedRepo !== undefined ? resolvedRepo : await resolveGithubRepoSlug(projectPath);
  if (repo === null || !repo) return null;
  const [issues, pullRequests, delivery, security] = await Promise.all([
    readExternalCache<IssueCacheFile>(root, projectPath, 'issues', repo),
    readExternalCache<PullRequestCacheFile>(root, projectPath, 'pullRequests', repo),
    readExternalCache<DeliveryCacheFile>(root, projectPath, 'delivery', repo),
    readExternalCache<SecurityCacheFile>(root, projectPath, 'security', repo)
  ]);
  return {
    issues: issues ? summarizeIssueItems(repo, issues.issues, issues.syncedAt, true) : null,
    pullRequests: pullRequests ? summarizePullRequestItems(repo, pullRequests.pullRequests, pullRequests.syncedAt, true) : null,
    delivery: delivery ? summarizeDeliveryCache(repo, delivery, true) : null,
    security: security ? summarizeSecurityCache(repo, security, true) : null
  };
}

export function invalidateExternalIssueSummary(projectPath: string): void {
  invalidateExternalData('github-issues', projectPath);
}

export function invalidateExternalPullRequestSummary(projectPath: string): void {
  invalidateExternalData('github-pull-requests', projectPath);
}

export async function readProjectIssueDetails(projectPath: string, issueNumber: number, globalDataPath = '', resolvedRepo?: string): Promise<{ ok: boolean; issue?: ProjectIssueItem; comments: ProjectIssueComment[]; message: string; stale?: boolean }> {
  const result = await runGhIssueCommandAsync(projectPath, [
    'issue',
    'view',
    String(issueNumber),
    '--comments',
    '--json',
    'number,title,body,state,labels,comments,reactionGroups,updatedAt,url'
  ], 7000, resolvedRepo);
  if (!result.ok) {
    return await readCachedIssueDetails(projectPath, issueNumber, globalDataPath, result.repo)
      || { ok: false, comments: [], message: String(result.stderr || result.stdout || 'GitHub issue unavailable').trim() };
  }
  try {
    const parsed = JSON.parse(result.stdout || '{}');
    const issue = parseGithubIssue(parsed);
    const comments = Array.isArray(parsed.comments)
      ? parsed.comments.map((comment: any) => ({
        author: String(comment?.author?.login || ''),
        body: String(comment?.body || ''),
        createdAt: String(comment?.createdAt || '')
      }))
      : [];
    const existing = await readExternalCache<IssueCacheFile>(globalDataPath, projectPath, 'issues', result.repo);
    const issues = existing?.issues || [];
    const issueIndex = issues.findIndex((item) => item.number === issue.number);
    const nextIssues = issueIndex >= 0
      ? issues.map((item) => item.number === issue.number ? issue : item)
      : [issue, ...issues];
    const cache = createIssueCache(result.repo, nextIssues, {
      ...(existing?.details || {}),
      [String(issueNumber)]: {
        syncedAt: new Date().toISOString(),
        issue,
        comments
      }
    });
    const refresh = await beginExternalRefresh(globalDataPath, projectPath, 'issues');
    await commitExternalCache(globalDataPath, projectPath, 'issues', refresh, cache);
    return { ok: true, issue, comments, message: '', stale: false };
  } catch {
    return await readCachedIssueDetails(projectPath, issueNumber, globalDataPath, result.repo)
      || { ok: false, comments: [], message: 'GitHub issue data could not be read' };
  }
}

export async function createProjectIssue(projectPath: string, title: string, body: string, category: string, priority: string, resolvedRepo?: string): Promise<{ ok: boolean; message: string }> {
  const labels = getProjectIssueLabels(category, priority);
  const args = ['issue', 'create', '--title', title, '--body', body || title];
  const result = await runGhIssueCommandAsync(projectPath, args, 10000, resolvedRepo);
  if (result.ok) {
    invalidateExternalIssueSummary(projectPath);
    const issueNumber = parseIssueNumberFromOutput(result.stdout);
    if (issueNumber && labels.length) {
      await Promise.all(labels.map(label => ensureGithubIssueLabelAsync(projectPath, result.repo, label)));
      await runGhIssueCommandAsync(projectPath, ['issue', 'edit', String(issueNumber), '--add-label', labels.join(',')], 8000, result.repo);
    }
  }
  return {
    ok: result.ok,
    message: String(result.stdout || result.stderr || '').trim()
  };
}

export async function closeProjectIssue(projectPath: string, issueNumber: number, resolvedRepo?: string): Promise<{ ok: boolean; message: string }> {
  const result = await runGhIssueCommandAsync(projectPath, ['issue', 'close', String(issueNumber)], 8000, resolvedRepo);
  if (result.ok) {
    invalidateExternalIssueSummary(projectPath);
  }
  return {
    ok: result.ok,
    message: String(result.stdout || result.stderr || '').trim()
  };
}

export async function closeProjectPullRequest(projectPath: string, pullRequestNumber: number, resolvedRepo?: string): Promise<{ ok: boolean; message: string }> {
  const result = await runGhIssueCommandAsync(projectPath, [
    'pr',
    'close',
    String(pullRequestNumber),
    '--comment',
    'Closed from SoloMap after user action.'
  ], 10000, resolvedRepo);
  if (result.ok) {
    invalidateExternalPullRequestSummary(projectPath);
  }
  return {
    ok: result.ok,
    message: String(result.stdout || result.stderr || '').trim()
  };
}
