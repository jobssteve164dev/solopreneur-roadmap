import type { SolopreneurProject } from './projectRegistry.js';
import type { ProjectSecurityAlert, ProjectSecuritySummary } from './projectExternalSignals.js';

export interface SecurityRemediationState {
  schemaVersion: 1;
  batchId: string;
  fingerprint: string;
  status: 'pending' | 'running' | 'manual_running' | 'awaiting_merge' | 'rechecking' | 'completed' | 'blocked';
  alertIds: string[];
  alertContexts?: ProjectSecurityAlert[];
  repo?: string;
  updatedAt: string;
  waitingReason?: string;
  executionId?: string;
  baseRevision?: string;
  resultRevision?: string;
  resultBranch?: string;
  verificationSummary?: string;
  nextRecheckAt?: string;
  startedAt?: string;
  lastAutomaticStartedAt?: string;
  nextEligibleAt?: string;
  manualClaimId?: string;
  manualRunIntentId?: string;
  recheckAttempts?: number;
  recheckFailures?: number;
  workspacePath?: string;
}

interface SecurityRemediationCandidate extends ProjectSecuritySummary {
  complete?: boolean;
  remediation?: { threshold: number; batchId: string; fingerprint: string };
}

interface SecurityRemediationDecisionInput {
  current: SecurityRemediationState | null;
  security: SecurityRemediationCandidate;
  policy: { enabled: boolean; threshold: number; authorizationEnabled: boolean };
  activeManualRuns: number;
  merged: boolean;
  runningExecutionActive?: boolean;
  now: string;
}

export type SecurityRemediationAction = 'none' | 'wait' | 'start' | 'recheck' | 'complete';

function alertIds(security: SecurityRemediationCandidate): string[] {
  return security.alerts
    .filter(alert => ['critical', 'high'].includes(alert.severity.toLowerCase()) && alert.state.toLowerCase() === 'open')
    .map(alert => alert.alertId)
    .filter((value): value is string => Boolean(value))
    .sort();
}

function alertContexts(security: SecurityRemediationCandidate): ProjectSecurityAlert[] {
  return security.alerts
    .filter(alert => ['critical', 'high'].includes(alert.severity.toLowerCase()) && alert.state.toLowerCase() === 'open' && Boolean(alert.alertId))
    .map(alert => ({ ...alert }))
    .sort((a, b) => String(a.alertId).localeCompare(String(b.alertId)));
}

function candidateState(input: SecurityRemediationDecisionInput, status: SecurityRemediationState['status']): SecurityRemediationState {
  const candidate = input.security.remediation!;
  return {
    schemaVersion: 1,
    batchId: candidate.batchId,
    fingerprint: candidate.fingerprint,
    status,
    alertIds: alertIds(input.security),
    alertContexts: alertContexts(input.security),
    repo: input.security.repo,
    updatedAt: input.now,
    ...(input.current?.lastAutomaticStartedAt ? { lastAutomaticStartedAt: input.current.lastAutomaticStartedAt } : {}),
    ...(status === 'running' ? { startedAt: input.now, lastAutomaticStartedAt: input.now } : {})
  };
}

export function manualSecurityRemediationClaim(current: SecurityRemediationState | null, input: {
  batchId: string;
  fingerprint: string;
  alertIds: string[];
  baseRevision: string;
  repo: string;
  manualClaimId: string;
  manualRunIntentId: string;
  now: string;
}): SecurityRemediationState | null {
  const sameBatch = current?.batchId === input.batchId;
  if (current && ((!sameBatch && !['completed', 'blocked', 'pending'].includes(current.status))
    || (sameBatch && input.fingerprint && current.fingerprint !== input.fingerprint)
    || (sameBatch && current.status === 'completed')
    || (sameBatch && current.status === 'manual_running' && current.manualClaimId !== input.manualClaimId))) return null;
  if (!current && (!input.fingerprint || !input.alertIds.length)) return null;
  const retained = sameBatch ? current : current?.lastAutomaticStartedAt ? { lastAutomaticStartedAt: current.lastAutomaticStartedAt } : {};
  return {
    ...retained,
    schemaVersion: 1,
    batchId: input.batchId,
    fingerprint: input.fingerprint,
    alertIds: input.alertIds,
    status: 'manual_running',
    baseRevision: input.baseRevision,
    repo: input.repo,
    manualClaimId: input.manualClaimId,
    manualRunIntentId: input.manualRunIntentId,
    waitingReason: undefined,
    updatedAt: input.now
  };
}

export async function claimManualSecurityRemediationLedger(input: {
  batchId: string;
  fingerprint: string;
  alertIds: string[];
  baseRevision: string;
  repo: string;
  manualClaimId: string;
  manualRunIntentId: string;
  now(): string;
  read(): Promise<{ revision: number; value: SecurityRemediationState | null }>;
  write(expectedRevision: number, value: SecurityRemediationState): Promise<{ value: SecurityRemediationState }>;
}): Promise<SecurityRemediationState> {
  if (!input.manualClaimId || !input.manualRunIntentId || !input.repo) throw new Error('security_remediation_manual_claim_identity_missing');
  for (let attempt = 0; attempt < 5; attempt++) {
    const current = await input.read();
    if (current.value?.status === 'manual_running' && current.value.manualClaimId === input.manualClaimId && current.value.batchId === input.batchId) return current.value;
    const claimed = manualSecurityRemediationClaim(current.value, { ...input, now: input.now() });
    if (!claimed) throw new Error('security_remediation_manual_claim_conflict');
    try {
      const written = await input.write(current.revision, claimed);
      if (written.value.manualClaimId === input.manualClaimId && written.value.status === 'manual_running') return written.value;
      throw new Error('security_remediation_manual_claim_not_owned');
    } catch (error) {
      if (!(error instanceof Error) || !error.message.includes('revision_conflict')) throw error;
    }
  }
  throw new Error('security_remediation_manual_claim_conflict');
}

export function decideSecurityRemediation(input: SecurityRemediationDecisionInput): { action: SecurityRemediationAction; state: SecurityRemediationState } {
  const { current, security, policy, activeManualRuns, merged, now } = input;
  if (current?.status === 'rechecking') {
    const unresolved = new Set(alertIds(security));
    const batchResolved = security.complete === true && current.alertIds.every(id => !unresolved.has(id));
    if (batchResolved) return { action: 'complete', state: { ...current, status: 'completed', waitingReason: undefined, nextRecheckAt: undefined, updatedAt: now } };
    const attempts = (current.recheckAttempts ?? 0) + 1;
    if (attempts >= 8) return {
      action: 'wait',
      state: { ...current, status: 'blocked', waitingReason: 'recheck_limit_reached', recheckAttempts: attempts, nextRecheckAt: undefined, updatedAt: now }
    };
    const delayMinutes = [5, 15, 30, 60, 120, 240, 480][Math.min(attempts - 1, 6)];
    return {
      action: 'wait',
      state: {
        ...current,
        status: 'awaiting_merge',
        waitingReason: security.complete === true ? 'alerts_still_open' : 'security_coverage_incomplete',
        recheckAttempts: attempts,
        nextRecheckAt: new Date(Date.parse(now) + delayMinutes * 60_000).toISOString(),
        updatedAt: now
      }
    };
  }
  if (current?.status === 'running' && input.runningExecutionActive === false) {
    return { action: 'start', state: { ...current, waitingReason: 'recovering_interrupted_execution', updatedAt: now } };
  }
  if (current && ['running', 'awaiting_merge'].includes(current.status)) {
    if (current.status === 'awaiting_merge' && merged) {
      return { action: 'recheck', state: { ...current, status: 'rechecking', waitingReason: undefined, updatedAt: now } };
    }
    return { action: 'wait', state: current };
  }
  const recoverableBlockedReasons = new Set([
    'project_policy_disabled', 'project_authorization_disabled', 'security_coverage_incomplete',
    'threshold_not_reached', 'automatic_budget_cooldown', 'security_refresh_failed', 'execution_sandbox_unavailable'
  ]);
  if (current && (current.status === 'completed' || (current.status === 'blocked' && !recoverableBlockedReasons.has(current.waitingReason || '')))
    && current.batchId === security.remediation?.batchId && current.fingerprint && current.fingerprint === security.remediation?.fingerprint) {
    return { action: 'wait', state: current };
  }
  const eligible = policy.enabled
    && policy.authorizationEnabled
    && security.complete === true
    && Boolean(security.remediation)
    && alertIds(security).length >= policy.threshold;
  if (!eligible) {
    if (!security.remediation) {
      return {
        action: 'none',
        state: current ?? {
          schemaVersion: 1, batchId: '', fingerprint: '', status: 'blocked', alertIds: alertIds(security),
          waitingReason: security.complete !== true ? 'security_coverage_incomplete' : 'threshold_not_reached', updatedAt: now
        }
      };
    }
    const waitingReason = !policy.enabled ? 'project_policy_disabled'
      : !policy.authorizationEnabled ? 'project_authorization_disabled'
        : security.complete !== true ? 'security_coverage_incomplete'
          : 'threshold_not_reached';
    const sameCandidate = current?.fingerprint === security.remediation.fingerprint;
    const blocked = sameCandidate && current?.status === 'blocked' && current.waitingReason === waitingReason
      ? current
      : {
        ...(sameCandidate && current ? current : candidateState(input, 'blocked')),
        status: 'blocked' as const,
        waitingReason,
        updatedAt: now
      };
    return {
      action: security.remediation && (!current || JSON.stringify(blocked) !== JSON.stringify(current)) ? 'wait' : 'none',
      state: blocked
    };
  }
  const lastStartedAt = Date.parse(current?.lastAutomaticStartedAt || '');
  const nextEligibleAt = Number.isFinite(lastStartedAt) ? lastStartedAt + 24 * 60 * 60_000 : 0;
  if (current && (current.fingerprint !== security.remediation?.fingerprint || current.waitingReason === 'automatic_budget_cooldown')
    && nextEligibleAt > Date.parse(now)) {
    return {
      action: 'wait',
      state: {
        ...candidateState(input, 'pending'),
        lastAutomaticStartedAt: current.lastAutomaticStartedAt,
        waitingReason: 'automatic_budget_cooldown',
        nextEligibleAt: new Date(nextEligibleAt).toISOString()
      }
    };
  }
  if (activeManualRuns > 0) {
    if (current?.status === 'pending' && current.fingerprint === security.remediation?.fingerprint) return { action: 'wait', state: current };
    return { action: 'wait', state: { ...candidateState(input, 'pending'), waitingReason: 'manual_run_active' } };
  }
  return { action: 'start', state: candidateState(input, 'running') };
}

export async function runSecurityRemediationCycle(_input: {
  projects: SolopreneurProject[];
  readSecurity(projectPath: string): Promise<ProjectSecuritySummary & Record<string, unknown>>;
  readLedger(projectPath: string): Promise<{ revision: number; value: SecurityRemediationState | null }>;
  writeLedger(projectPath: string, expectedRevision: number, value: SecurityRemediationState): Promise<{ revision: number; value: SecurityRemediationState }>;
  readAuthorization(projectPath: string): Promise<{ enabled: boolean; epoch: number }>;
  countActiveManualRuns(projectPath: string): Promise<number>;
  readManualRun?(projectPath: string, state: SecurityRemediationState): Promise<{ finished: boolean; succeeded: boolean; resultRevision: string } | null>;
  isMerged(projectPath: string, state: SecurityRemediationState): Promise<boolean>;
  isExecutionActive?(projectPath: string, state: SecurityRemediationState): Promise<boolean>;
  preflightExecution?(projectPath: string): Promise<void>;
  execute(input: { projectPath: string; batchId: string; alertIds: string[]; alertContexts?: ProjectSecurityAlert[]; authorizationEpoch: number; onManualActivity(active: boolean): Promise<void> }): Promise<{ executionId: string; baseRevision: string; resultRevision: string; resultBranch?: string; verificationSummary?: string; workspacePath: string }>;
  refreshSecurity(projectPath: string, state: SecurityRemediationState): Promise<ProjectSecuritySummary & Record<string, unknown>>;
  onProjectError?(projectPath: string, error: unknown): Promise<void> | void;
  now(): string;
}): Promise<{ started: number; rechecked: number }> {
  let started = 0;
  let rechecked = 0;
  for (const project of _input.projects) {
    if (!project.path) continue;
    try {
      let [security, ledger, authorization, activeManualRuns] = await Promise.all([
        _input.readSecurity(project.path),
        _input.readLedger(project.path),
        _input.readAuthorization(project.path),
        _input.countActiveManualRuns(project.path)
      ]);
      if (ledger.value?.status === 'rechecking') {
        try { security = await _input.refreshSecurity(project.path, ledger.value); }
        catch (error) {
          const failures = (ledger.value.recheckFailures ?? 0) + 1;
          const terminal = failures >= 8;
          await _input.writeLedger(project.path, ledger.revision, {
            ...ledger.value,
            status: terminal ? 'blocked' : 'awaiting_merge',
            waitingReason: terminal ? 'security_refresh_limit_reached' : 'security_refresh_failed',
            recheckFailures: failures,
            nextRecheckAt: terminal ? undefined : new Date(Date.parse(_input.now()) + Math.min(480, 5 * (2 ** (failures - 1))) * 60_000).toISOString(),
            updatedAt: _input.now()
          });
          await _input.onProjectError?.(project.path, error);
          continue;
        }
      }
      if (ledger.value?.status === 'manual_running') {
        const manualRun = await _input.readManualRun?.(project.path, ledger.value) ?? null;
        if (!manualRun) {
          if (Date.parse(_input.now()) - Date.parse(ledger.value.updatedAt) < 5 * 60_000) continue;
          await _input.writeLedger(project.path, ledger.revision, { ...ledger.value, status: 'blocked', waitingReason: 'manual_run_not_registered', updatedAt: _input.now() });
          continue;
        }
        if (!manualRun.finished) continue;
        if (!manualRun.succeeded || !manualRun.resultRevision || manualRun.resultRevision === ledger.value.baseRevision) {
          await _input.writeLedger(project.path, ledger.revision, {
            ...ledger.value,
            status: 'blocked',
            waitingReason: manualRun.succeeded ? 'manual_result_not_committed' : 'manual_run_failed',
            updatedAt: _input.now()
          });
          continue;
        }
        await _input.writeLedger(project.path, ledger.revision, {
          ...ledger.value,
          status: 'awaiting_merge',
          resultRevision: manualRun.resultRevision,
          waitingReason: undefined,
          nextRecheckAt: _input.now(),
          updatedAt: _input.now()
        });
        continue;
      }
      const recheckDue = !ledger.value?.nextRecheckAt || Date.parse(ledger.value.nextRecheckAt) <= Date.parse(_input.now());
      const merged = ledger.value?.status === 'awaiting_merge' && recheckDue
        ? await _input.isMerged(project.path, ledger.value)
        : false;
      const decision = decideSecurityRemediation({
        current: ledger.value,
        security,
        policy: {
          enabled: project.securityRemediationEnabled === true,
          threshold: project.securityRemediationThreshold ?? 1,
          authorizationEnabled: authorization.enabled
        },
        activeManualRuns,
        merged,
        runningExecutionActive: ledger.value?.status === 'running'
          ? await _input.isExecutionActive?.(project.path, ledger.value) ?? true
          : undefined,
        now: _input.now()
      });
      if (decision.action === 'start') {
        try { await _input.preflightExecution?.(project.path); }
        catch (error) {
          const blocked: SecurityRemediationState = {
            ...decision.state,
            status: 'blocked',
            waitingReason: 'execution_sandbox_unavailable',
            verificationSummary: error instanceof Error ? error.message : String(error),
            startedAt: undefined,
            lastAutomaticStartedAt: ledger.value?.lastAutomaticStartedAt,
            updatedAt: _input.now()
          };
          await _input.writeLedger(project.path, ledger.revision, blocked);
          continue;
        }
        const claimed = await _input.writeLedger(project.path, ledger.revision, decision.state);
        try {
          const execution = await _input.execute({
            projectPath: project.path,
            batchId: decision.state.batchId,
            alertIds: decision.state.alertIds,
            alertContexts: decision.state.alertContexts,
            authorizationEpoch: authorization.epoch,
            onManualActivity: async () => undefined
          });
          await _input.writeLedger(project.path, claimed.revision, {
            ...decision.state,
            status: 'awaiting_merge',
            waitingReason: undefined,
            executionId: execution.executionId,
            baseRevision: execution.baseRevision,
            resultRevision: execution.resultRevision,
            resultBranch: execution.resultBranch,
            verificationSummary: execution.verificationSummary,
            workspacePath: execution.workspacePath,
            updatedAt: _input.now()
          });
        } catch (error) {
          await _input.writeLedger(project.path, claimed.revision, {
            ...decision.state,
            status: (error as Error).message === 'security_remediation_manual_run_active' ? 'pending' : 'blocked',
            waitingReason: (error as Error).message,
            updatedAt: _input.now()
          });
        }
        started++;
        continue;
      }
      if (decision.action === 'recheck') {
        const claimed = await _input.writeLedger(project.path, ledger.revision, decision.state);
        let refreshed: ProjectSecuritySummary & Record<string, unknown>;
        try { refreshed = await _input.refreshSecurity(project.path, decision.state); }
        catch (error) {
          const failures = (decision.state.recheckFailures ?? 0) + 1;
          await _input.writeLedger(project.path, claimed.revision, {
            ...decision.state,
            status: failures >= 8 ? 'blocked' : 'awaiting_merge',
            waitingReason: failures >= 8 ? 'security_refresh_limit_reached' : 'security_refresh_failed',
            recheckFailures: failures,
            nextRecheckAt: failures >= 8 ? undefined : new Date(Date.parse(_input.now()) + Math.min(480, 5 * (2 ** (failures - 1))) * 60_000).toISOString(),
            updatedAt: _input.now()
          });
          await _input.onProjectError?.(project.path, error);
          continue;
        }
        const result = decideSecurityRemediation({
          current: decision.state,
          security: refreshed,
          policy: {
            enabled: project.securityRemediationEnabled === true,
            threshold: project.securityRemediationThreshold ?? 1,
            authorizationEnabled: authorization.enabled
          },
          activeManualRuns: await _input.countActiveManualRuns(project.path),
          merged: true,
          now: _input.now()
        });
        await _input.writeLedger(project.path, claimed.revision, result.state);
        rechecked++;
        continue;
      }
      if (decision.action === 'complete') {
        await _input.writeLedger(project.path, ledger.revision, decision.state);
        rechecked++;
        continue;
      }
      if (decision.action === 'wait' && (!ledger.value || JSON.stringify(decision.state) !== JSON.stringify(ledger.value))) {
        await _input.writeLedger(project.path, ledger.revision, decision.state);
      }
    } catch (error) {
      await _input.onProjectError?.(project.path, error);
    }
  }
  return { started, rechecked };
}
