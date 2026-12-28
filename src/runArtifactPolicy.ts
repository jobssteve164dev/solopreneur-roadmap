import { inflateRawSync } from 'zlib';
import * as path from 'path';

export type RunArtifactKind = 'prompt' | 'output' | 'control' | 'session' | 'change_evidence' | 'report';
export type RunArtifactStorageKind = RunArtifactKind | 'byproduct' | 'retained';

export function shouldDescendRunArtifactDirectory(relativePath: string): boolean {
  if (!relativePath) return true;
  const parts = relativePath.replace(/\\/g, '/').split('/');
  return parts.length === 1 || parts.length === 2 && /^\d+$/.test(parts[1]);
}

const namedKinds = new Map<string, RunArtifactKind>([
  ['prompt.txt', 'prompt'],
  ['output.log', 'output'],
  ['command.txt', 'control'],
  ['run-agent.sh', 'control'],
  ['completion.json', 'control'],
  ['started_at', 'control'],
  ['.agent_status.json', 'control'],
  ['session.json', 'session'],
  ['codex-home.txt', 'session'],
  ['touched-files.txt', 'change_evidence'],
  ['changes.txt', 'change_evidence'],
  ['workspace-before.json', 'change_evidence'],
  ['roadmap-before.csv', 'change_evidence'],
  ['task-report.json', 'report']
]);

/** Only durable inputs, outputs and recovery records belong in the database. */
export function runArtifactKind(relativePath: string): RunArtifactKind | null {
  if (!relativePath || path.isAbsolute(relativePath)) return null;
  const parts = relativePath.replace(/\\/g, '/').split('/');
  if (parts.some(part => !part || part === '.' || part === '..')) return null;
  if (parts.length === 1) return parts[0] === 'task-report.json' ? 'report' : null;
  if (parts[0] === 'learning-tasks') return parts.length === 2 && /^task-[a-zA-Z0-9-]+\.json$/.test(parts[1]) ? 'report' : null;
  if (!(parts.length === 2 || parts.length === 3 && /^\d+$/.test(parts[1]))) return null;
  const name = parts[parts.length - 1];
  if (/^task-report-(?:status-)?\d+\.json$/.test(name)) return 'report';
  return namedKinds.get(name) || null;
}

/** Unknown files directly inside a valid run may be status-declared legacy inputs. */
export function runArtifactStorageKind(relativePath: string): RunArtifactStorageKind {
  const kind = runArtifactKind(relativePath);
  if (kind) return kind;
  if (!relativePath || path.isAbsolute(relativePath)) return 'retained';
  const parts = relativePath.replace(/\\/g, '/').split('/');
  if (parts.some(part => !part || part === '.' || part === '..')) return 'retained';
  const directRunFile = parts.length === 2 || parts.length === 3 && /^\d+$/.test(parts[1]);
  return directRunFile ? 'retained' : 'byproduct';
}

/** Check the publisher inside the package. A filename alone is not provenance. */
export function isSoloMapPackage(bytes:Buffer):boolean {
  try {
    const end=bytes.length-22;
    if (end<0 || bytes.readUInt32LE(end)!==0x06054b50 || bytes.readUInt16LE(end+20)!==0) return false;
    let pos=bytes.readUInt32LE(end+16),found=false;
    const count=bytes.readUInt16LE(end+10);
    if (pos+bytes.readUInt32LE(end+12)!==end || count===65535) return false;
    for(let i=0;i<count;i++) {
      if (bytes.readUInt32LE(pos)!==0x02014b50) return false;
      const length=bytes.readUInt16LE(pos+28),name=bytes.toString('utf8',pos+46,pos+46+length);
      if (name==='extension/package.json') {
        if (found || bytes.readUInt16LE(pos+8)&1) return false;
        const start=bytes.readUInt32LE(pos+42),method=bytes.readUInt16LE(pos+10),size=bytes.readUInt32LE(pos+20);
        if (bytes.readUInt32LE(start)!==0x04034b50 || bytes.readUInt16LE(start+8)!==method ||
            bytes.toString('utf8',start+30,start+30+bytes.readUInt16LE(start+26))!==name) return false;
        const offset=start+30+bytes.readUInt16LE(start+26)+bytes.readUInt16LE(start+28);
        if (size>1048576 || offset+size>pos || (method!==0 && method!==8)) return false;
        const body=bytes.subarray(offset,offset+size);
        const data=method===0?body:inflateRawSync(body,{maxOutputLength:1048576});
        if (data.length!==bytes.readUInt32LE(pos+24)) return false;
        const manifest=JSON.parse(data.toString());
        if (manifest.name!=='solopreneur-roadmap' || String(manifest.publisher).toLowerCase()!=='szlk') return false;
        found=true;
      }
      pos+=46+length+bytes.readUInt16LE(pos+30)+bytes.readUInt16LE(pos+32);
    }
    return found && pos===end;
  } catch { return false; }
}
