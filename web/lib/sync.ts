/* 이 기기의 규칙과 계정의 규칙을 맞추는 규칙. 화면이나 서버를 부르지 않는 순수 함수만 둔다 */
import { hasSecret } from './core';
import { MAX_VERSIONS, type Doc, type State, type Version } from './store';

/** 서버에는 규칙 하나를 한 칸(r:번호)에, 점검 기준과 쓰는 도구를 한 칸(set)에 담는다 */
type Set_ = Pick<State, 'off' | 'tools' | 'spell'>;
export type Item = Doc | Set_;
export type Docs = Record<string, Item>;
/** 마지막으로 맞춘 상태: 서버 번호와 내용의 지문. 지문이 빈 글자면 없는 것 */
export type Base = Record<string, { rev: number; h: string }>;
export type Remote = Record<string, { rev: number; data: Item | null }>;
const MAX_BYTES = 800_000, size = (t: string) => new TextEncoder().encode(JSON.stringify(t)).length + 60;

const seen = new Map<string, boolean>();
/** 비밀 값이 있어 이 기기에만 두는 글인지 */
export function local(t: string): boolean { let x = seen.get(t); if (x === undefined) { if (seen.size > 800) seen.clear(); seen.set(t, x = hasSecret(t)); } return x; }
/** 메모에 비밀 값을 적은 것도 올리지 않는다 */
const here = (v: Version) => local(v.t) || (!!v.m && local(v.m));
/** 올릴 수 있는 저장 기록만 추린다. 한 칸이 너무 크면 오래된 것부터 뺀다 */
function sendable(v: Version[]): Version[] { let n = 0; const out: Version[] = []; for (const x of v) { if (here(x)) continue; n += size(x.t); if (n > MAX_BYTES) break; out.push(x); } return out; }
/** held: 올릴 글이 하나도 없는 규칙. 지운 것으로 잘못 알지 않게 맞추기에서 뺀다 */
export function toDocs(s: Pick<State, 'docs' | 'off' | 'tools' | 'spell'>): { docs: Docs; held: string[] } {
  const docs: Docs = { set: { off: s.off, tools: s.tools, spell: s.spell } }, held: string[] = [];
  for (const d of s.docs) if (!d.sample) { const v = local(d.name) ? [] : sendable(d.v), k = 'r:' + d.id; if (v.length) docs[k] = { id: d.id, name: d.name, kind: d.kind ?? 'rule', globs: d.globs ?? '', stem: d.stem ?? '', ...(d.src && { src: d.src }), v }; else held.push(k); }
  return { docs, held };
}
/** 서버(jsonb)가 칸 순서를 바꾸므로 순서와 상관없이 같은 글자로 만든다 */
const flat = (v: unknown): string => Array.isArray(v) ? `[${v.map(flat).join()}]` : v && typeof v === 'object' ? `{${Object.entries(v).filter(x => x[1] !== undefined).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, x]) => JSON.stringify(k) + ':' + flat(x)).join()}}` : JSON.stringify(v) ?? 'null';
export function print(v: unknown): string {
  if (v === undefined || v === null) return ''; const s = flat(v); let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  return s.length.toString(36) + '.' + (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
const order = (a: Version, b: Version) => b.at.localeCompare(a.at) || (a.t < b.t ? -1 : 1);
/** 저장 기록 합치기: 같은 때 같은 글은 하나로 */
export const union = (a: Version[], b: Version[]) => { const has = new Set(a.map(v => v.at + v.t)); return [...a, ...b.filter(v => !has.has(v.at + v.t))].sort(order).slice(0, MAX_VERSIONS); };
/** 두 기기에서 따로 고친 것 합치기. first = 이 기기를 처음 계정에 잇는 때 */
export function merge(k: string, mine: Item, theirs: Item, first: boolean): Item {
  if (k === 'set') return first ? theirs : mine;
  const a = mine as Doc, b = theirs as Doc; return { ...(b.v[0].at > a.v[0].at ? b : a), v: sendable(union(a.v, b.v).map(v => v.m ? v : b.v.find(x => x.m && x.at === v.at && x.t === v.t) ?? v)) };
}
export interface Plan { set: Docs; drop: string[]; push: { key: string; data: Item | null; rev: number }[]; base: Base }
/** 이 기기, 마지막으로 맞춘 상태, 서버를 견주어 할 일을 정한다. server는 서버의 전체 목록이고, 번호가 그대로인 칸은 내용을 비워 둬도 된다 */
export function plan(local: Docs, base: Base, server: Remote): Plan {
  const p: Plan = { set: {}, drop: [], push: [], base: {} };
  for (const k of new Set([...Object.keys(local), ...Object.keys(base), ...Object.keys(server)])) {
    const l = local[k], b = base[k], s = server[k], h = print(l), mine = h !== (b?.h ?? ''), theirs = !!s && s.rev !== (b?.rev ?? 0), sh = theirs ? print(s.data) : '';
    if (!s) { if (l) p.push.push({ key: k, data: l, rev: 0 }); continue; } // 서버에 없으면 새로 올린다
    if (!theirs) { p.base[k] = b; if (mine) p.push.push({ key: k, data: l ?? null, rev: s.rev }); continue; }
    p.base[k] = { rev: s.rev, h: sh };
    if (sh === h) continue;
    if (!mine || !l) { if (s.data) p.set[k] = s.data; else if (l) p.drop.push(k); continue; } // 여기서 지웠어도 다른 기기가 고쳤으면 살린다
    if (!s.data) { p.push.push({ key: k, data: l, rev: s.rev }); continue; }
    const m = merge(k, l, s.data, !b), mh = print(m);
    if (mh !== h) p.set[k] = m;
    if (mh !== sh) p.push.push({ key: k, data: m, rev: s.rev });
  }
  return p;
}
/** 받은 것을 이 기기에 넣는다. 이 기기에만 있는 저장 기록(비밀 값)은 남긴다 */
export function apply(docs: Doc[], set: Docs, drop: string[]): { docs: Doc[] } & Partial<Set_> {
  /* 다른 기기에서 지운 규칙이라도, 아직 아무 데도 없는 최신 글이 비밀 값 때문에 여기만 있으면 그것만 남긴다 */
  let out = docs.flatMap(d => d.sample || !drop.includes('r:' + d.id) ? [d] : here(d.v[0]) ? [{ ...d, v: d.v.filter(here) }] : []); const { set: conf, ...rest } = set;
  for (const x of Object.values(rest) as Doc[]) { const old = out.find(d => d.id === x.id && !d.sample), d = { ...x, v: union(x.v, old?.v ?? []) }; out = old ? out.map(y => y === old ? d : y) : [...out, d]; }
  const mine = out.filter(d => !d.sample).sort((a, b) => b.v[0].at.localeCompare(a.v[0].at));
  return { docs: [...mine, ...out.filter(d => d.sample)], ...(conf as Set_ | undefined) };
}
/** 비밀 값 때문에 이 기기에만 있는 글이 든 규칙 */
export const onlyHere = (docs: Doc[]) => docs.filter(d => !d.sample && (local(d.name) || d.v.some(here)));
