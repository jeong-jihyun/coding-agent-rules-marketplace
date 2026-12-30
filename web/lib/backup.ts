/* 백업 파일을 만들고 합친다. 파일은 사람이 고칠 수 있으니 필요한 값만 골라 확인한다 */
import type { Doc, Version } from './store';
const MAX = 20;
export const pack = (docs: Doc[]) => JSON.stringify({ app: 'rule-keeper', v: 1, at: new Date().toISOString(), docs: docs.filter(d => !d.sample) }, null, 1);
const str = (x: unknown, n: number) => typeof x === 'string' ? x.slice(0, n) : '';
function clean(x: unknown): Doc | null {
  if (!x || typeof x !== 'object') return null; const d = x as Record<string, unknown>;
  const v = (Array.isArray(d.v) ? d.v : []).filter((y): y is Version => !!y && typeof y.t === 'string' && !!y.t.trim() && !isNaN(Date.parse(y.at))).map(y => ({ at: new Date(y.at).toISOString(), t: y.t, ...(str(y.m, 60).trim() && { m: str(y.m, 60).trim() }) }));
  return v.length ? { id: /^[\w-]{8,64}$/.test(String(d.id)) ? String(d.id) : crypto.randomUUID(), name: str(d.name, 40).trim() || '새 규칙', kind: d.kind === 'skill' ? 'skill' : 'rule', globs: str(d.globs, 500), stem: str(d.stem, 40).replace(/[^a-z0-9-]/g, ''), ...(str(d.src, 300).startsWith('https://github.com/') && { src: str(d.src, 300) }), v: sort(v) } : null;
}
const sort = (v: Version[]) => [...v].sort((a, b) => b.at.localeCompare(a.at)).slice(0, MAX);
/* 같은 규칙이면 저장 기록을 합치고, 없던 규칙이면 더한다. 있던 것은 지우지 않는다 */
export function merge(docs: Doc[], raw: string): string | { docs: Doc[]; added: number; changed: number } {
  let j; try { j = JSON.parse(raw.replace(/^\uFEFF/, '')); } catch { return '읽을 수 없는 파일이에요'; }
  if (j?.app !== 'rule-keeper' || !Array.isArray(j.docs)) return 'Rule Keeper 백업 파일이 아니에요';
  const out = [...docs]; let added = 0, changed = 0;
  for (const d of j.docs.map(clean) as (Doc | null)[]) {
    if (!d) continue; const i = out.findIndex(x => x.id === d.id && !x.sample);
    if (i < 0) { out.push(out.some(x => x.id === d.id) ? { ...d, id: crypto.randomUUID() } : d); added++; continue; }
    const old = out[i], has = new Set(old.v.map(v => v.at + v.t)), v = sort([...old.v, ...d.v.filter(x => !has.has(x.at + x.t))]);
    if (v.some(x => !has.has(x.at + x.t))) { out[i] = v[0].at > old.v[0].at ? { ...d, v } : { ...old, v }; changed++; }
  }
  /* 예시는 뒤로 보내 불러온 규칙이 먼저 보이게 한다 */
  return { docs: added ? [...out.filter(d => !d.sample), ...out.filter(d => d.sample)] : out, added, changed };
}
