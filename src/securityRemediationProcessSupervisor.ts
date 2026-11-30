import * as childProcess from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

interface Payload { lockPath: string; token: string; goFile: string; command: string; args: string[]; cwd: string; env: NodeJS.ProcessEnv }

function birth(pid: number): string | undefined {
  try {
    if (process.platform === 'linux') {
      const stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8');
      return String(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19] || '');
    }
    if (process.platform === 'darwin') return String(childProcess.execFileSync('/bin/ps', ['-o', 'lstart=', '-p', String(pid)], { encoding: 'utf8' })).trim() || undefined;
    if (process.platform === 'win32') return String(childProcess.execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
      `(Get-Process -Id ${pid} -ErrorAction Stop).StartTime.ToUniversalTime().Ticks`], { encoding: 'utf8', windowsHide: true })).trim() || undefined;
  } catch {}
  return undefined;
}

function owner(payload: Payload): Record<string, unknown> | null {
  try { return JSON.parse(fs.readFileSync(path.join(payload.lockPath, 'owner.json'), 'utf8')) as Record<string, unknown>; } catch { return null; }
}

function revoked(payload: Payload): boolean {
  return fs.existsSync(path.join(payload.lockPath, 'revoked'));
}

function register(payload: Payload): void {
  const current = owner(payload);
  const processBirth = birth(process.pid);
  if (!current || current.token !== payload.token || current.revoked === true || revoked(payload) || !processBirth) process.exit(125);
  const temporary = path.join(payload.lockPath, `supervisor-${payload.goFile}.tmp`);
  fs.writeFileSync(temporary, JSON.stringify({ ...current, childPid: process.pid, childBirth: processBirth }), { flag: 'wx', mode: 0o600 });
  if (owner(payload)?.token !== payload.token || revoked(payload)) process.exit(125);
  fs.renameSync(temporary, path.join(payload.lockPath, 'owner.json'));
  if (revoked(payload)) process.exit(125);
}

async function main(): Promise<void> {
  const payload = JSON.parse(Buffer.from(String(process.argv[2] || ''), 'base64url').toString('utf8')) as Payload;
  register(payload);
  const goPath = path.join(payload.lockPath, payload.goFile);
  while (!fs.existsSync(goPath)) {
    const current = owner(payload);
    if (!current || current.token !== payload.token || current.revoked === true || revoked(payload)) process.exit(125);
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  fs.unlinkSync(goPath);
  const authorized = owner(payload);
  if (!authorized || authorized.token !== payload.token || authorized.revoked === true || revoked(payload)) process.exit(125);
  const child = childProcess.spawn(payload.command, payload.args, { cwd: payload.cwd, env: payload.env, shell: false, windowsHide: true, stdio: ['inherit', 'inherit', 'inherit'] });
  child.once('error', error => { process.stderr.write(String(error)); process.exit(126); });
  child.once('close', (code, signal) => process.exit(signal ? 128 : code ?? 127));
}

void main().catch(error => { process.stderr.write(String(error)); process.exit(125); });
