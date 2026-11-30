import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { isDeepStrictEqual } from 'util';

import { buildProjectPortfolioSummaries, ProjectPortfolioSummary, RoadmapNodeLike } from './projectPortfolio';
import { cognitiveRuntimeConfigRevision, readCognitiveRuntimeConfig } from './cognitiveRuntimeConfig';
import { getProjectsReadOnly, normalizeGlobalDataPathForExtension, refreshProjectRegistry, SolopreneurProject } from './projectRegistry';
import { sendRuntimeDataRequest } from './autonomousRuntimeControl';
import type { RuntimeDataOperations } from './runtimeDataOperations';
import { isProcessOwnerAlive, readProcessBirthMarker } from './processIdentity.js';
import { todayRegistryRevision, todayRoadmapRevision, todayRoadmapSnapshotRevision, todaySourceRevision, type TodayLearningInput } from './todayDecisionInputs.js';

const SHADOW_ALGORITHM_VERSION = 'today-shadow-v1';
const shadowDecisions = new Map<string, ShadowDecision>();
const shadowFeedback = new Map<string, Array<Record<string, unknown>>>();

export interface ShadowRecommendation {
  id: string;
  rank: number;
  projectPath: string;
  projectName: string;
  nodeId: string;
  title: string;
  reason: string;
  action: 'open_project' | 'continue_step';
  evidence: string[];
  score: number;
  blockedActions?: Array<{ nodeId: string; title: string; reason: string }>;
}

export interface ShadowDecision {
  schemaVersion: 1;
  decisionId: string;
  generatedAt: string;
  status: 'completed';
  source: 'runtime_shadow';
  algorithmVersion: string;
  sourceRevision: string;
  projectRevision?: string;
  sourceRegistryRevision?: string;
  projectCount: number;
  readOnly: true;
  baselineProjectPath: string;
  recommendedProjectPath: string;
  summary: string;
  recommendations: ShadowRecommendation[];
  learningCandidateCount?: number;
  ledgerEventCount?: number;
  ledgerCandidateCount?: number;
  confirmedLearningCount?: number;
  blockedDependencyCount?: number;
  learning?: TodayLearningInput;
  engineId?: string;
  engineConfigRevision?: string;
  engineStatus?: 'completed' | 'failed' | 'unavailable';
  sourceAuthority?: 'database';
}

export interface CognitiveShadowInput {
  decisionId: string;
  instructions?: string;
  candidates: Array<{
    id: string;
    name: string;
    title: string;
    reason: string;
    evidence: string[];
    baselineRank: number;
    learning?: TodayLearningInput['projects'][number]['lessons'];
    blockedActions?: Array<{ nodeId: string; title: string; reason: string }>;
  }>;
}

export interface CognitiveShadowProposal {
  candidateId: string;
  reason: string;
}

export interface CognitiveShadowEngine {
  id: string;
  plan(input: CognitiveShadowInput): Promise<CognitiveShadowProposal>;
}

export interface ShadowFeedback {
  operationId: string;
  decisionId: string;
  recommendedProjectPath: string;
  selectedProjectPath: string;
  outcome: 'accepted' | 'overridden' | 'ignored';
  recordedAt: string;
}

export interface ShadowDecisionEvaluation {
  schemaVersion: 1;
  updatedAt: string;
  feedbackCount: number;
  acceptedCount: number;
  overriddenCount: number;
  ignoredCount: number;
  cognitiveWins: number;
  baselineWins: number;
  ties: number;
  netGain: number;
  result: 'gain' | 'no_gain' | 'insufficient_evidence';
}

interface ShadowCycleOptions {
  globalDataPath: string;
  projectRegistryFileName?: string;
  projects?: SolopreneurProject[];
  now?: Date;
  beforeCommit?: () => boolean;
  engineConfigRevision?: string;
  operation?: RuntimeDataOperations;
  currentDecision?: ShadowDecision | null;
}

export interface RuntimeState {
  schemaVersion: 1;
  runtimeId: string;
  pid: number;
  processBirth?: string;
  status: 'running' | 'paused' | 'stopped' | 'failed';
  startedAt: string;
  heartbeatAt: string;
  databaseId?: string;
  failureCode?: string;
  failureReason?: string;
}

interface RuntimeLeaseOptions {
  runtimeId: string;
  pid: number;
  processBirth?: string;
  now?: Date;
  isProcessAlive?: (pid: number) => boolean;
  isProcessOwnerAlive?: (pid: number, birth: string) => boolean;
}

function runtimeRoot(globalDataPath: string): string {
  return path.join(normalizeGlobalDataPathForExtension(globalDataPath), 'runtime');
}

const registeredDatabaseAuthorities = new Set<string>();

export function registerRuntimeDatabaseAuthority(globalDataPath: string): void {
  registeredDatabaseAuthorities.add(path.resolve(normalizeGlobalDataPathForExtension(globalDataPath)));
}

export function runtimeDatabaseAuthorityRegistered(globalDataPath: string): boolean {
  return registeredDatabaseAuthorities.has(path.resolve(normalizeGlobalDataPathForExtension(globalDataPath)));
}

function runtimeStatePath(globalDataPath: string): string {
  return path.join(runtimeRoot(globalDataPath), 'control.json');
}

function runtimeClaimPath(globalDataPath: string): string {
  return path.join(runtimeRoot(globalDataPath), 'control.claim');
}

function stableHash(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function roadmapContent(projectPath: string): string {
  const roadmapPath = path.join(projectPath, '.solopreneur', 'roadmap.csv');
  try {
    return fs.readFileSync(roadmapPath, 'utf8');
  } catch {
    return '';
  }
}

export function buildProjectSourceRevision(projects: SolopreneurProject[]): string {
  const facts = (projects || []).map((project) => ({
    name: String(project.name || ''),
    path: String(project.path || ''),
    type: String(project.type || ''),
    priority: String(project.priority || ''),
    pinnedAt: String(project.pinnedAt || ''),
    roadmap: roadmapContent(project.path)
  }));
  return stableHash(JSON.stringify(facts));
}

function buildProjectMetadataRevision(projects: SolopreneurProject[]): string {
  return stableHash(JSON.stringify((projects || []).map(project => ({
    name: String(project.name || ''),
    path: String(project.path || ''),
    type: String(project.type || ''),
    priority: String(project.priority || ''),
    pinnedAt: String(project.pinnedAt || '')
  }))));
}

function normalizeRoadmapNodes(nodes: RoadmapNodeLike[]): RoadmapNodeLike[] {
  return (nodes || []).map(node => ({
    id: String(node.id || '').trim(),
    title: String(node.title || '').trim(),
    stage: String(node.stage || '').trim(),
    status: String(node.status || 'Pending').trim() || 'Pending',
    agentCli: String(node.agentCli || '').trim(),
    dependencies: String(node.dependencies || '').trim()
  })).filter(node => node.id);
}

export async function readDatabaseTodaySourceRevision(
  globalDataPath: string,
  projects: SolopreneurProject[],
  operation?: RuntimeDataOperations
): Promise<string | null> {
  try {
    const globalRoot = normalizeGlobalDataPathForExtension(globalDataPath, projects[0]?.path);
    const roots = projects.map(project => project.path), items: Array<{ root: string; revision: string; securityRevision?: string; unavailable?: boolean }> = [];
    let offset = 0, learningRevision = '';
    for (;;) {
      const result = operation
        ? await operation({ operation: 'read_today_roadmaps', input: { roots, offset, limit: 20 } })
        : await sendRuntimeDataRequest(globalRoot, { operation: 'read_today_roadmaps', input: { roots, offset, limit: 20 } });
      const page = result as { items?: Array<{ root: string; revision: string; securityRevision?: string; unavailable?: boolean }>; nextOffset?: number | null; learningRevision?: string };
      if (offset === 0) learningRevision = page.learningRevision || '';
      if (!Array.isArray(page.items)) return null;
      items.push(...page.items);
      if (page.nextOffset === null || page.nextOffset === undefined) break;
      if (!Number.isSafeInteger(page.nextOffset) || page.nextOffset <= offset) return null;
      offset = page.nextOffset;
    }
    if (items.some(item => item.unavailable)) return null;
    const byPath = new Map(items.map(item => [String(item.root), String(item.revision || '')]));
    const securityByPath = new Map(items.map(item => [String(item.root), String(item.securityRevision || '')]));
    if (projects.some(project => !byPath.has(project.path))) return null;
    return todaySourceRevision(projects, byPath, learningRevision, securityByPath);
  } catch {
    return null;
  }
}

function priorityRank(priority: string): number {
  return ({ P0: 0, P1: 1, P2: 2, P3: 3 } as Record<string, number>)[priority] ?? 4;
}

function shadowScore(project: ProjectPortfolioSummary): number {
  let score = 0;
  if (Number(project.security?.openCriticalHigh || 0) > 0) score += 130;
  if (project.failedNodes > 0) score += 100;
  if (project.globalPriority === 'P0') score += 80;
  if (project.globalPriority === 'P1') score += 60;
  if (project.runningNodes > 0) score += 50;
  if (project.inProgressNodes > 0) score += 40;
  if (project.pendingNodes > 0) score += 20;
  if (project.completedNodes > 0 && project.completedNodes === project.totalNodes) score += 5;
  return score;
}

function recommendationReason(project: ProjectPortfolioSummary): { reason: string; evidence: string[] } {
  if (Number(project.security?.openCriticalHigh || 0) > 0) {
    return { reason: '先处理高危安全风险，避免风险继续影响项目。', evidence: [`高危安全告警 ${project.security.openCriticalHigh} 个`] };
  }
  if (!project.recommendedNodeId && project.blockedNodes) return { reason: project.globalNextAction, evidence: (project.blockedActions || []).map(action => action.reason) };
  if (project.failedNodes > 0) {
    return { reason: '先处理失败环节，避免它继续阻塞项目推进。', evidence: [`失败环节 ${project.failedNodes} 个`] };
  }
  if (project.globalPriority === 'P0') {
    return { reason: '这是当前最高优先级项目。', evidence: ['项目优先级 P0'] };
  }
  if (project.runningNodes > 0) {
    return { reason: '已有工作正在进行，先把当前结果收口。', evidence: [`运行中环节 ${project.runningNodes} 个`] };
  }
  if (project.inProgressNodes > 0) {
    return { reason: '继续已有进展比切换项目更容易形成结果。', evidence: [`进行中环节 ${project.inProgressNodes} 个`] };
  }
  if (project.globalPriority === 'P1') {
    return { reason: '它是当前主要推进方向，并且已有明确下一步。', evidence: ['项目优先级 P1'] };
  }
  if (project.pendingNodes > 0) {
    return { reason: '已有可以直接开始的下一步。', evidence: [`待开始环节 ${project.pendingNodes} 个`] };
  }
  return { reason: '检查现有结果并决定下一步。', evidence: ['当前没有进行中的环节'] };
}

export function buildShadowDecision(
  projects: SolopreneurProject[],
  portfolio: ProjectPortfolioSummary[],
  sourceRevision: string,
  now = new Date()
): ShadowDecision {
  const sorted = [...portfolio].sort((a, b) => (
    Number(!a.recommendedNodeId && Boolean(a.blockedNodes)) - Number(!b.recommendedNodeId && Boolean(b.blockedNodes))
    || shadowScore(b) - shadowScore(a)
    || priorityRank(a.globalPriority) - priorityRank(b.globalPriority)
    || a.name.localeCompare(b.name)
    || a.path.localeCompare(b.path)
  ));
  const decisionId = stableHash(`${SHADOW_ALGORITHM_VERSION}:${now.toISOString().slice(0, 10)}:${sourceRevision}`);
  const recommendations = sorted.map((project, index) => {
    const explanation = recommendationReason(project);
    const securityRisk = Number(project.security?.openCriticalHigh || 0) > 0;
    return {
      id: stableHash(`${decisionId}:${project.path}`),
      rank: index + 1,
      projectPath: project.path,
      projectName: project.name,
      nodeId: securityRisk ? '' : project.recommendedNodeId,
      title: securityRisk ? project.globalNextAction : project.recommendedNodeTitle || project.globalNextAction || `打开 ${project.name}`,
      reason: explanation.reason,
      action: !securityRisk && project.recommendedNodeId ? 'continue_step' as const : 'open_project' as const,
      evidence: explanation.evidence,
      score: shadowScore(project),
      blockedActions: project.blockedActions || []
    };
  });
  return {
    schemaVersion: 1,
    decisionId,
    generatedAt: now.toISOString(),
    status: 'completed',
    source: 'runtime_shadow',
    algorithmVersion: SHADOW_ALGORITHM_VERSION,
    sourceRevision,
    projectCount: projects.length,
    readOnly: true,
    baselineProjectPath: recommendations[0]?.projectPath || '',
    recommendedProjectPath: recommendations[0]?.projectPath || '',
    summary: recommendations.length
      ? `今天先推进 ${recommendations[0].projectName}：${recommendations[0].title}`
      : '当前没有可以安排的项目。',
    recommendations
  };
}

function writeJsonAtomic(filePath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(temporaryPath, JSON.stringify(value, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(temporaryPath, filePath);
}

export function readRuntimeState(globalDataPath: string): RuntimeState | null {
  const candidates = [
    runtimeStatePath(globalDataPath),
    path.join(runtimeRoot(globalDataPath), 'state.json'),
    path.join(runtimeRoot(globalDataPath), 'owner.json')
  ];
  for (const statePath of candidates) {
    if (!fs.existsSync(statePath)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(statePath, 'utf8')) as RuntimeState;
      if (parsed.schemaVersion === 1 && parsed.runtimeId && Number.isInteger(parsed.pid)) return parsed;
    } catch {
      // Legacy state is import-only; continue to the next known location.
    }
  }
  return null;
}

export function runtimeRootRequiresExistingDatabase(globalDataPath: string): boolean {
  if (runtimeDatabaseAuthorityRegistered(globalDataPath)) return true;
  const root = normalizeGlobalDataPathForExtension(globalDataPath);
  if (!fs.existsSync(root)) return false;
  const runtimePath = runtimeRoot(globalDataPath);
  try {
    const rootEntries = fs.readdirSync(root);
    if (rootEntries.some(entry => entry !== 'solomap.db' && /(?:^solomap(?:\.|-)|\.(?:db|sqlite|sqlite3)$)/i.test(entry))) return true;
    if (!fs.existsSync(runtimePath)) return false;
    const entries = fs.readdirSync(runtimePath);
    if (entries.length === 0) return false;
    const legacyFiles = new Set([
      'cognitive-config.json',
      'service-disabled',
      'shadow-evaluation.json',
      'shadow-feedback.jsonl',
      'state.json',
      'telegram-config.json',
      'telegram-state.json',
      'today-shadow.json'
    ]);
    return entries.some(entry => {
      const entryPath = path.join(runtimePath, entry);
      const info = fs.lstatSync(entryPath);
      if (legacyFiles.has(entry)) return !info.isFile() || info.isSymbolicLink();
      if (entry !== 'scheduled-tasks' || !info.isDirectory() || info.isSymbolicLink()) return true;
      const scheduledEntries = fs.readdirSync(entryPath);
      return scheduledEntries.some(name => name !== 'scheduled-tasks.json'
        || !fs.lstatSync(path.join(entryPath, name)).isFile()
        || fs.lstatSync(path.join(entryPath, name)).isSymbolicLink());
    });
  } catch {
    return true;
  }
}

export function claimRuntimeLease(globalDataPath: string, options: RuntimeLeaseOptions): { acquired: boolean; owner: RuntimeState } {
  fs.mkdirSync(runtimeRoot(globalDataPath), { recursive: true });
  const claimPath = runtimeClaimPath(globalDataPath);
  const claimOwnerPath = path.join(claimPath, 'owner.json');
  const reclaimedPath = `${claimPath}.reclaimed`;
  const processBirth = options.processBirth ?? readProcessBirthMarker(options.pid);
  const ownerAlive = (pid: number, birth = '') => options.isProcessOwnerAlive
    ? options.isProcessOwnerAlive(pid, birth)
    : options.isProcessAlive
      ? options.isProcessAlive(pid)
      : isProcessOwnerAlive(pid, birth);
  const claimToken = crypto.randomBytes(24).toString('hex');
  let acquiredClaim = false;
  for (let attempt = 0; attempt < 200 && !acquiredClaim; attempt += 1) {
    try {
      fs.mkdirSync(claimPath, { mode: 0o700 });
      fs.writeFileSync(claimOwnerPath, JSON.stringify({ schemaVersion: 1, runtimeId: options.runtimeId, pid: options.pid, processBirth, token: claimToken, createdAt: Date.now() }) + '\n', { mode: 0o600 });
      acquiredClaim = true;
      if (fs.existsSync(reclaimedPath)) {
        const reclaimedOwner = path.join(reclaimedPath, 'owner.json');
        if (fs.existsSync(reclaimedOwner)) fs.unlinkSync(reclaimedOwner);
        fs.rmdirSync(reclaimedPath);
      }
    } catch (error: any) {
      if (error?.code !== 'EEXIST') throw error;
      let live = true;
      let legacyFile = false;
      let sameProcessClaim = false;
      try {
        legacyFile = fs.statSync(claimPath).isFile();
        const file = legacyFile ? claimPath : claimOwnerPath;
        const claim = JSON.parse(fs.readFileSync(file, 'utf8')) as { runtimeId?: string; pid?: number; processBirth?: string };
        sameProcessClaim = String(claim.runtimeId || '') === options.runtimeId
          && Number(claim.pid || 0) === options.pid
          && String(claim.processBirth || '') === String(processBirth || '');
        live = ownerAlive(Number(claim.pid || 0), String(claim.processBirth || ''));
      } catch {
        try { live = Date.now() - fs.statSync(claimPath).mtimeMs < 500; }
        catch (statError: any) { if (statError?.code !== 'ENOENT') throw statError; }
      }
      if (live) {
        if (sameProcessClaim) {
          acquiredClaim = true;
          break;
        }
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5);
        continue;
      }
      if (legacyFile) {
        try { fs.unlinkSync(claimPath); } catch (unlinkError: any) { if (unlinkError?.code !== 'ENOENT') throw unlinkError; }
        continue;
      }
      if (fs.existsSync(reclaimedPath)) {
        try {
          let currentLive = true;
          try {
            const current = JSON.parse(fs.readFileSync(claimOwnerPath, 'utf8')) as { pid?: number; processBirth?: string };
            currentLive = ownerAlive(Number(current.pid || 0), String(current.processBirth || ''));
          } catch {
            currentLive = Date.now() - fs.statSync(claimPath).mtimeMs < 500;
          }
          if (currentLive) continue;
          const reclaimedOwner = path.join(reclaimedPath, 'owner.json');
          if (fs.existsSync(reclaimedOwner)) fs.unlinkSync(reclaimedOwner);
          fs.rmdirSync(reclaimedPath);
        } catch (cleanupError: any) {
          if (!['ENOENT', 'ENOTEMPTY', 'EEXIST'].includes(cleanupError?.code)) throw cleanupError;
          continue;
        }
      }
      try { fs.renameSync(claimPath, reclaimedPath); }
      catch (renameError: any) {
        if (!['ENOENT', 'ENOTEMPTY', 'EEXIST'].includes(renameError?.code)) throw renameError;
      }
    }
  }
  if (!acquiredClaim) throw new Error('SoloMap Runtime lease claim is busy.');
  try {
  const now = options.now || new Date();
  const current = readRuntimeState(globalDataPath);
  // Parent and child both publish the same lease during startup. The child
  // may already have bound its server before the parent's claim arrives.
  if (current && current.runtimeId === options.runtimeId && current.pid === options.pid
    && (!current.processBirth || current.processBirth === processBirth)) {
    return { acquired: true, owner: current };
  }
  if (
    current
    && (current.runtimeId !== options.runtimeId || current.pid !== options.pid || Boolean(current.processBirth && processBirth && current.processBirth !== processBirth))
    && ownerAlive(current.pid, current.processBirth || '')
  ) {
    // A delayed heartbeat or closing endpoint does not release a live owner's database.
    return { acquired: false, owner: current };
  }
  const owner: RuntimeState = {
    schemaVersion: 1,
    runtimeId: options.runtimeId,
    pid: options.pid,
    ...(processBirth ? { processBirth } : {}),
    status: 'running',
    startedAt: now.toISOString(),
    heartbeatAt: now.toISOString(),
    ...(current?.databaseId ? { databaseId: current.databaseId } : {})
  };
  writeJsonAtomic(runtimeStatePath(globalDataPath), owner);
  return { acquired: true, owner };
  } finally {
    try {
      const claim = JSON.parse(fs.readFileSync(claimOwnerPath, 'utf8')) as { token?: string };
      if (claim.token === claimToken) { fs.unlinkSync(claimOwnerPath); fs.rmdirSync(claimPath); }
    } catch (error: any) { if (error?.code !== 'ENOENT') throw error; }
  }
}

export function hasRuntimeLease(globalDataPath: string, runtimeId: string, pid: number): boolean {
  const current = readRuntimeState(globalDataPath);
  return Boolean(current && current.runtimeId === runtimeId && current.pid === pid
    && (!current.processBirth || isProcessOwnerAlive(pid, current.processBirth))
    && (current.status === 'running' || current.status === 'paused'));
}

export function updateRuntimeState(globalDataPath: string, runtimeId: string, patch: Partial<RuntimeState>, now = new Date()): RuntimeState | null {
  const current = readRuntimeState(globalDataPath);
  if (!current || current.runtimeId !== runtimeId) return null;
  const next: RuntimeState = {
    ...current,
    ...patch,
    schemaVersion: 1,
    runtimeId,
    heartbeatAt: now.toISOString()
  };
  writeJsonAtomic(runtimeStatePath(globalDataPath), next);
  return next;
}

function appendDecisionEvent(globalDataPath: string, decision: ShadowDecision): void {
  const { learning: _inputContent, ...projection } = decision;
  shadowDecisions.set(normalizeGlobalDataPathForExtension(globalDataPath), structuredClone(projection));
}

export function runShadowDecisionCycle(options: ShadowCycleOptions): ShadowDecision {
  const globalRoot = normalizeGlobalDataPathForExtension(options.globalDataPath);
  const projects = options.projects || getProjectsReadOnly({
    globalDataPath: globalRoot,
    projectRegistryFileName: options.projectRegistryFileName || 'projects.json',
    legacyProjects: [],
    legacyHiddenProjects: []
  });
  const sourceRevision = buildProjectSourceRevision(projects);
  const portfolio = buildProjectPortfolioSummaries(projects, { coreOnly: true });
  const decision = buildShadowDecision(projects, portfolio, sourceRevision, options.now || new Date());
  appendDecisionEvent(globalRoot, decision);
  return decision;
}

async function buildDatabaseShadowDecision(options: ShadowCycleOptions): Promise<ShadowDecision> {
  const globalRoot = normalizeGlobalDataPathForExtension(options.globalDataPath);
  const operation = options.operation
    ? (name: string, input: Record<string, unknown>) => options.operation!({ operation: name, input })
    : undefined;
  const registrySnapshot = await refreshProjectRegistry(globalRoot, undefined, operation);
  const projects = options.projects || getProjectsReadOnly({
    globalDataPath: globalRoot,
    projectRegistryFileName: options.projectRegistryFileName || 'projects.json',
    legacyProjects: [],
    legacyHiddenProjects: [],
    registry: registrySnapshot.registry
  });
  const roadmaps = new Map<string, RoadmapNodeLike[]>();
  const roadmapRevisions = new Map<string, string>();
  const securityRevisions = new Map<string, string>();
  const securitySignals = new Map<string, ProjectPortfolioSummary['security']>();
  const unavailableRoots: string[] = [];
  const roots = projects.map(project => project.path);
  let offset = 0;
  let learning: TodayLearningInput | undefined;
  for (;;) {
    const result = options.operation
      ? await options.operation({ operation: 'read_shadow_decision_inputs', input: { roots, offset, limit: 20 } })
      : await sendRuntimeDataRequest(globalRoot, { operation: 'read_shadow_decision_inputs', input: { roots, offset, limit: 20 } });
    const page = result as {
      items?: Array<{ root?: string; nodes?: RoadmapNodeLike[]; revision?: string; securityRevision?: string; security?: ProjectPortfolioSummary['security']; unavailable?: boolean; invalid?: boolean }>;
      nextOffset?: number | null;
      learning?: TodayLearningInput;
    };
    if (offset === 0) learning = page.learning;
    if (!Array.isArray(page.items)) throw new Error('shadow_decision_inputs_invalid');
    for (const item of page.items) {
      const root = String(item.root || '');
      if (!roots.includes(root) || roadmaps.has(root) || !Array.isArray(item.nodes)) throw new Error('shadow_decision_inputs_invalid');
      if (item.unavailable) unavailableRoots.push(root);
      else roadmaps.set(root, normalizeRoadmapNodes(item.nodes));
      if (item.revision) roadmapRevisions.set(root, item.revision);
      if (item.securityRevision) securityRevisions.set(root, item.securityRevision);
      if (item.security) securitySignals.set(root, item.security);
    }
    if (page.nextOffset === null || page.nextOffset === undefined) break;
    if (!Number.isSafeInteger(page.nextOffset) || page.nextOffset <= offset) throw new Error('shadow_decision_inputs_invalid');
    offset = page.nextOffset;
  }
  await Promise.all(unavailableRoots.map(async root => {
    try {
      const snapshot = await (operation
        ? operation('accept_roadmap_csv', { root })
        : sendRuntimeDataRequest(globalRoot, { operation: 'accept_roadmap_csv', input: { root } })) as { nodes?: RoadmapNodeLike[]; acceptedHash?: string; revision?: number; generation?: number; projectedGeneration?: number; pending?: boolean };
      if (!Array.isArray(snapshot.nodes)) throw new Error('shadow_decision_inputs_invalid');
      roadmaps.set(root, normalizeRoadmapNodes(snapshot.nodes));
      if (typeof snapshot.acceptedHash === 'string' && typeof snapshot.revision === 'number') roadmapRevisions.set(root, todayRoadmapSnapshotRevision(snapshot as Parameters<typeof todayRoadmapSnapshotRevision>[0]));
    } catch (error) {
      const code = (error as NodeJS.ErrnoException)?.code;
      if (code === 'ENOENT' || error instanceof Error && (error.message.startsWith('roadmap_csv_invalid:') || /\bENOENT\b/.test(error.message))) {
        roadmaps.set(root, []);
        return;
      }
      throw error;
    }
  }));
  if (projects.some(project => !roadmaps.has(project.path))) throw new Error('shadow_decision_inputs_incomplete');
  const sourceRevision = todaySourceRevision(projects, new Map([...roadmaps].map(([root, nodes]) => [root, roadmapRevisions.get(root) || todayRoadmapRevision(nodes)])), learning?.revision, securityRevisions);
  const externalSignalsByProjectPath = new Map([...securitySignals].map(([root, security]) => [root, { security }])) as unknown as NonNullable<Parameters<typeof buildProjectPortfolioSummaries>[1]>['externalSignalsByProjectPath'];
  const portfolio = buildProjectPortfolioSummaries(projects, { coreOnly: true, roadmapNodesByProjectPath: roadmaps, externalSignalsByProjectPath });
  return {
    ...buildShadowDecision(projects, portfolio, sourceRevision, options.now || new Date()),
    projectRevision: buildProjectMetadataRevision(projects),
    sourceRegistryRevision: todayRegistryRevision(registrySnapshot.registry),
    blockedDependencyCount: portfolio.reduce((sum, project) => sum + Number(project.blockedNodes || 0), 0),
    ...(learning ? { learning } : {}),
    sourceAuthority: 'database'
  };
}

export async function runShadowDecisionCycleFromDatabase(options: ShadowCycleOptions): Promise<ShadowDecision> {
  let decision = await buildDatabaseShadowDecision(options);
  const current = shadowDecisions.get(normalizeGlobalDataPathForExtension(options.globalDataPath));
  if (current && !current.engineId && current.sourceRevision === decision.sourceRevision && current.generatedAt.slice(0, 10) === decision.generatedAt.slice(0, 10)) decision = { ...current, sourceRegistryRevision: decision.sourceRegistryRevision };
  appendDecisionEvent(options.globalDataPath, decision);
  return decision;
}

export async function runCognitiveShadowDecisionCycle(
  options: ShadowCycleOptions & { engine: CognitiveShadowEngine }
): Promise<ShadowDecision> {
  let baseline = options.operation ? await buildDatabaseShadowDecision(options) : runShadowDecisionCycle(options);
  const current = options.currentDecision;
  if (current?.sourceAuthority === 'database'
    && current.sourceRevision === baseline.sourceRevision
    && current.engineStatus === 'completed'
    && current.engineId === options.engine.id
    && (!options.engineConfigRevision || current.engineConfigRevision === options.engineConfigRevision)) {
    const reused = { ...current, sourceRegistryRevision: baseline.sourceRegistryRevision };
    appendDecisionEvent(options.globalDataPath, reused);
    return reused;
  }
  while (true) {
    if (!baseline.recommendations.length) {
      if (baseline.sourceAuthority === 'database') appendDecisionEvent(options.globalDataPath, baseline);
      return baseline;
    }
    const input: CognitiveShadowInput = {
      decisionId: baseline.decisionId,
      instructions: baseline.learning?.instructions || '',
      candidates: baseline.recommendations.map((item) => ({
        id: item.id,
        name: item.projectName,
        title: item.title,
        reason: item.reason,
        evidence: [...item.evidence],
        baselineRank: item.rank,
        learning: baseline.learning?.projects.find(project => project.root === item.projectPath)?.lessons || [],
        blockedActions: item.blockedActions || []
      }))
    };
    const proposal = await options.engine.plan(input);
    if (options.operation) {
      const latest = await buildDatabaseShadowDecision(options);
      if (latest.sourceRevision !== baseline.sourceRevision) {
        baseline = latest;
        continue;
      }
      baseline.sourceRegistryRevision = latest.sourceRegistryRevision;
    }
    const selected = baseline.recommendations.find((item) => item.id === String(proposal?.candidateId || ''));
    if (!selected) throw new Error('Cognitive engine selected an unknown Today arrangement candidate.');
    const reason = String(proposal.reason || '').trim();
    if (!reason) throw new Error('Cognitive engine did not explain its Today arrangement choice.');
    const recommendations = [
      { ...selected, reason },
      ...baseline.recommendations.filter((item) => item.id !== selected.id)
    ].map((item, index) => ({ ...item, rank: index + 1 }));
    const decision: ShadowDecision = {
      ...baseline,
      decisionId: stableHash(`${baseline.decisionId}:${options.engine.id}:${selected.id}:${reason}`),
      algorithmVersion: `${SHADOW_ALGORITHM_VERSION}+cognitive`,
      recommendedProjectPath: selected.projectPath,
      summary: `今天先推进 ${selected.projectName}：${selected.title}`,
      recommendations,
      engineId: options.engine.id,
      ...(options.engineConfigRevision ? { engineConfigRevision: options.engineConfigRevision } : {}),
      engineStatus: 'completed',
      ...(baseline.sourceAuthority ? { sourceAuthority: baseline.sourceAuthority } : {})
    };
    if (options.beforeCommit && !options.beforeCommit()) {
      throw new Error('Cognitive decision lease is no longer current.');
    }
    appendDecisionEvent(options.globalDataPath, decision);
    return decision;
  }
}

export function readCurrentShadowDecision(globalDataPath: string, projects: SolopreneurProject[], currentDatabaseSourceRevision?: string | null): ShadowDecision | null {
  const parsed = readStoredShadowDecision(globalDataPath);
  if (!parsed) return null;
  try {
    if (parsed.sourceAuthority !== 'database' && parsed.sourceRevision !== buildProjectSourceRevision(projects)) return null;
    if (parsed.sourceAuthority === 'database') {
      const visible = new Map(projects.map(project => [project.path, project.name]));
      if ((currentDatabaseSourceRevision !== undefined && parsed.sourceRevision !== currentDatabaseSourceRevision)
        || parsed.projectRevision !== buildProjectMetadataRevision(projects)
        || parsed.projectCount !== projects.length
        || parsed.recommendations.some(item => visible.get(item.projectPath) !== item.projectName)) return null;
    }
    if (
      parsed.engineStatus === 'completed'
      && parsed.engineConfigRevision
      && parsed.engineConfigRevision !== cognitiveRuntimeConfigRevision(readCognitiveRuntimeConfig(globalDataPath))
    ) return null;
    return parsed;
  } catch {
    return null;
  }
}

function readStoredShadowDecision(globalDataPath: string): ShadowDecision | null {
  const parsed = shadowDecisions.get(normalizeGlobalDataPathForExtension(globalDataPath));
  try {
    if (!parsed || parsed.schemaVersion !== 1 || parsed.source !== 'runtime_shadow' || parsed.status !== 'completed') return null;
    if (parsed.generatedAt.slice(0, 10) !== new Date().toISOString().slice(0, 10)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function readCompatibleShadowDecision(globalDataPath: string, projects: SolopreneurProject[]): ShadowDecision | null {
  const parsed = readStoredShadowDecision(globalDataPath);
  if (!parsed) return null;
  try {
    const visible = new Map(projects.map(project => [project.path, project.name]));
    const recommendations = parsed.recommendations.filter(item => visible.get(item.projectPath) === item.projectName);
    if (projects.length > 0 && recommendations.length === 0) return null;
    const first = recommendations[0];
    return {
      ...parsed,
      projectCount: projects.length,
      recommendations,
      baselineProjectPath: visible.has(parsed.baselineProjectPath) ? parsed.baselineProjectPath : (first?.projectPath || ''),
      recommendedProjectPath: visible.has(parsed.recommendedProjectPath) ? parsed.recommendedProjectPath : (first?.projectPath || ''),
      summary: first ? `今天先推进 ${first.projectName}：${first.title}` : '当前没有可以安排的项目。'
    };
  } catch {
    return null;
  }
}

export function readCurrentRegisteredShadowDecision(globalDataPath: string, projectRegistryFileName = 'projects.json'): ShadowDecision | null {
  const projects = getProjectsReadOnly({
    globalDataPath,
    projectRegistryFileName,
    legacyProjects: [],
    legacyHiddenProjects: []
  });
  return readCurrentShadowDecision(globalDataPath, projects);
}

export function projectShadowDecisionForToday(decision: ShadowDecision, feedbackOutcome = ''): any {
  return {
    schemaVersion: 1,
    decisionId: decision.decisionId,
    date: decision.generatedAt.slice(0, 10),
    generatedAt: decision.generatedAt,
    finishedAt: decision.generatedAt,
    rhythm: 'runtime',
    reviewMode: 'shadow_decision',
    source: 'runtime_shadow',
    status: 'completed',
    summary: decision.summary,
    todos: decision.recommendations.slice(0, 6).map((item, index) => ({
      id: item.id,
      title: item.title,
      reason: item.reason,
      projectPath: item.projectPath,
      nodeId: item.nodeId,
      action: item.action,
      suggestionGroup: index < 3 ? 'today' : 'other'
    })),
    needsConfirmation: [],
    inputSnapshot: {
      projectCount: decision.projectCount,
      learningCandidateCount: decision.learningCandidateCount || 0,
      ledgerEventCount: decision.ledgerEventCount || 0,
      ledgerCandidateCount: decision.ledgerCandidateCount || 0,
      confirmedLearningCount: decision.confirmedLearningCount || 0,
      blockedDependencyCount: decision.blockedDependencyCount || 0,
      reviewMode: 'shadow_decision'
    },
    baselineProjectPath: decision.baselineProjectPath,
    recommendedProjectPath: decision.recommendedProjectPath,
    sourceRevision: decision.sourceRevision,
    readOnly: true,
    ...(feedbackOutcome ? { feedbackOutcome } : {})
  };
}

export function readShadowDecisionFeedbackOutcome(globalDataPath: string, decisionId: string): string {
  const rows = shadowFeedback.get(normalizeGlobalDataPathForExtension(globalDataPath)) || [];
  for (let index = rows.length - 1; index >= 0; index -= 1) if (String(rows[index].decisionId || '') === decisionId) return String(rows[index].outcome || '');
  return '';
}

export async function recordShadowDecisionFeedback(globalDataPath: string, input: ShadowFeedback, operation?: RuntimeDataOperations): Promise<void> {
  await refreshShadowRuntimeState(globalDataPath, operation);
  const root = normalizeGlobalDataPathForExtension(globalDataPath);
  const operationId = String(input.operationId || '').trim();
  if (!operationId) throw new Error('Shadow feedback requires an operationId.');
  let decision = shadowDecisions.get(root);
  if (decision?.decisionId !== input.decisionId) {
    const history = await shadowOperation(root, operation)('read_host_settings', { namespace: 'runtime_shadow_history', ownerScope: 'global', keys: [input.decisionId] }) as { items: Array<{ value?: unknown }> };
    decision = history.items[0]?.value as ShadowDecision | undefined;
  }
  if (!decision) throw new Error('Shadow feedback requires a current decision.');
  if (decision.decisionId !== input.decisionId) throw new Error('Shadow feedback decision is unknown.');
  if (readShadowDecisionFeedbackOutcome(globalDataPath, decision.decisionId) === 'ignored') return;
  const selectedProjectPath = String(input.selectedProjectPath || '');
  const ignored = input.outcome === 'ignored';
  if (!ignored && !decision.recommendations.some(item => item.projectPath === selectedProjectPath)) {
    throw new Error('Shadow feedback target is not part of the current decision.');
  }
  const recommendedProjectPath = decision.recommendedProjectPath;
  const outcome = ignored ? 'ignored' : recommendedProjectPath === selectedProjectPath ? 'accepted' : 'overridden';
  const rows = shadowFeedback.get(root) || [];
  const existing = rows.some(row => String(row.operationId || '') === operationId);
  if (existing) return;
  const feedbackRow = {
    operationId,
    decisionId: String(input.decisionId || ''),
    baselineProjectPath: decision.baselineProjectPath,
    recommendedProjectPath,
    selectedProjectPath,
    outcome,
    cognitive: decision.engineStatus === 'completed' && Boolean(decision.engineId),
    engineId: decision.engineId || '',
    recordedAt: String(input.recordedAt || new Date().toISOString())
  };
  rows.push(feedbackRow);
  shadowFeedback.set(root, rows);
  await persistShadowRuntimeState(root, operation, `shadow-feedback:${operationId}`, { feedbackOnly: true, feedback: feedbackRow });
}

function buildShadowDecisionEvaluation(globalDataPath: string): ShadowDecisionEvaluation {
  const rows = shadowFeedback.get(normalizeGlobalDataPathForExtension(globalDataPath)) || [];
  let cognitiveWins = 0;
  let baselineWins = 0;
  let ties = 0;
  for (const row of rows) {
    if (row.outcome === 'ignored' || row.cognitive !== true) continue;
    if (row.recommendedProjectPath === row.baselineProjectPath) {
      if (row.selectedProjectPath === row.recommendedProjectPath) ties += 1;
    } else if (row.selectedProjectPath === row.recommendedProjectPath) {
      cognitiveWins += 1;
    } else if (row.selectedProjectPath === row.baselineProjectPath) {
      baselineWins += 1;
    }
  }
  const netGain = cognitiveWins - baselineWins;
  const comparisonCount = cognitiveWins + baselineWins + ties;
  return {
    schemaVersion: 1,
    updatedAt: String(rows[rows.length - 1]?.recordedAt || shadowDecisions.get(normalizeGlobalDataPathForExtension(globalDataPath))?.generatedAt || new Date(0).toISOString()),
    feedbackCount: rows.length,
    acceptedCount: rows.filter(row => row.outcome === 'accepted').length,
    overriddenCount: rows.filter(row => row.outcome === 'overridden').length,
    ignoredCount: rows.filter(row => row.outcome === 'ignored').length,
    cognitiveWins,
    baselineWins,
    ties,
    netGain,
    result: comparisonCount === 0 ? 'insufficient_evidence' : netGain > 0 ? 'gain' : 'no_gain'
  };
}

export function readShadowDecisionEvaluation(globalDataPath: string): ShadowDecisionEvaluation {
  return buildShadowDecisionEvaluation(globalDataPath);
}

function shadowOperation(globalDataPath: string, operation?: RuntimeDataOperations) {
  return (name: string, input: Record<string, unknown>) => operation ? operation({ operation: name, input }) : sendRuntimeDataRequest(globalDataPath, { operation: name, input });
}

export async function refreshShadowRuntimeState(globalDataPath: string, operation?: RuntimeDataOperations): Promise<void> {
  const root = normalizeGlobalDataPathForExtension(globalDataPath);
  const result = await shadowOperation(root, operation)('read_host_settings', { namespace: 'runtime_shadow', ownerScope: 'global' }) as { items: Array<{ key: string; value?: unknown }> };
  const values = new Map(result.items.map(item => [item.key, item.value]));
  const decision = values.get('decision');
  const feedback = values.get('feedback');
  if (decision && typeof decision === 'object') shadowDecisions.set(root, decision as ShadowDecision);
  else shadowDecisions.delete(root);
  if (Array.isArray(feedback)) shadowFeedback.set(root, feedback as Array<Record<string, unknown>>);
}

export async function persistShadowRuntimeState(globalDataPath: string, operation?: RuntimeDataOperations, idempotencyKey = `runtime-shadow:${crypto.randomUUID()}`, options: { feedbackOnly?: boolean; feedback?: Record<string, unknown> } = {}): Promise<void> {
  const root = normalizeGlobalDataPathForExtension(globalDataPath);
  const call = shadowOperation(root, operation);
  const desiredDecision = !options.feedbackOnly && shadowDecisions.get(root) ? structuredClone(shadowDecisions.get(root)!) : undefined;
  if (desiredDecision) {
    const learning = await call('read_learning_overview', {}) as {
      eventCount?: number;
      candidateCount?: number;
      approvedCount?: number;
      promotedCount?: number;
    };
    desiredDecision.learningCandidateCount = Number(learning.candidateCount || 0);
    desiredDecision.ledgerEventCount = Number(learning.eventCount || 0);
    desiredDecision.ledgerCandidateCount = Number(learning.candidateCount || 0);
    desiredDecision.confirmedLearningCount = Number(learning.approvedCount || 0) + Number(learning.promotedCount || 0);
    shadowDecisions.set(root, structuredClone(desiredDecision));
  }
  const desiredFeedback = structuredClone(shadowFeedback.get(root) || []);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const result = await call('read_host_settings', { namespace: 'runtime_shadow', ownerScope: 'global' }) as { items: Array<{ key: string; revision: number; value?: unknown }> };
    const fields = new Map(result.items.map(item => [item.key, item]));
    const remoteDecision = fields.get('decision')?.value as ShadowDecision | undefined;
    const decision = !remoteDecision || desiredDecision && Date.parse(desiredDecision.generatedAt) >= Date.parse(remoteDecision.generatedAt)
      ? desiredDecision
      : remoteDecision;
    const feedbackByOperation = new Map<string, Record<string, unknown>>();
    const remoteFeedback = Array.isArray(fields.get('feedback')?.value) ? fields.get('feedback')!.value as Array<Record<string, unknown>> : [];
    for (const row of [...remoteFeedback, ...desiredFeedback]) {
      const operationId = String(row.operationId || '').trim();
      if (operationId) feedbackByOperation.set(operationId, row);
    }
    const feedback = [...feedbackByOperation.values()];
    if (decision) shadowDecisions.set(root, decision);
    shadowFeedback.set(root, feedback);
    const archived = remoteDecision && decision?.decisionId !== remoteDecision.decisionId ? remoteDecision : undefined;
    if (archived) {
      const history = await call('read_host_settings', { namespace: 'runtime_shadow_history', ownerScope: 'global', keys: [archived.decisionId] }) as { items: unknown[] };
      if (!history.items.length) await call('patch_host_settings', { namespace: 'runtime_shadow_history', ownerScope: 'global',
        patches: [{ key: archived.decisionId, expectedRevision: 0, value: {
          decisionId: archived.decisionId, baselineProjectPath: archived.baselineProjectPath, recommendedProjectPath: archived.recommendedProjectPath,
          engineStatus: archived.engineStatus || '', engineId: archived.engineId || '', recommendations: archived.recommendations.map(item => ({ projectPath: item.projectPath }))
        } }], idempotencyKey: `shadow-history:${archived.decisionId}` });
    }
    const patches = [
      ...(decision ? [{ key: 'decision', expectedRevision: fields.get('decision')?.revision || 0, value: decision }] : []),
      { key: 'feedback', expectedRevision: fields.get('feedback')?.revision || 0, value: feedback },
      { key: 'evaluation', expectedRevision: fields.get('evaluation')?.revision || 0, value: buildShadowDecisionEvaluation(root) }
    ].filter(patch => !isDeepStrictEqual(fields.get(patch.key)?.value, patch.value));
    if (!patches.length) return;
    try {
      await call('patch_host_settings', { namespace: 'runtime_shadow', ownerScope: 'global', patches, idempotencyKey,
        ...(options.feedback ? { todayFeedback: options.feedback } : {}),
        ...(decision?.sourceAuthority === 'database' && patches.some(patch => patch.key === 'decision') ? { todaySourceGuard: {
          projects: getProjectsReadOnly({ globalDataPath: root, projectRegistryFileName: 'projects.json', legacyProjects: [], legacyHiddenProjects: [] }), revision: decision.sourceRevision, registryRevision: decision.sourceRegistryRevision || ''
        } } : {}) });
      return;
    } catch (error) {
      if ((error as Error).message !== 'revision_conflict' || attempt === 4) throw error;
    }
  }
}
