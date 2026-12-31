'use client';
import { useSyncExternalStore } from 'react';
import { convert, parseGlobs, scopeOf, stemOf, type Out } from './convert';
import { check, type Off } from './core';
import { front, kindOf, type Kind } from './front';
import { SAMPLE, SAMPLE_DOCS } from './sample';
import { merge } from './backup';
import type { Up } from './upload';

/* m: 저장할 때 적은 메모 */
export type Version = { at: string; t: string; m?: string };
export type Doc = { id: string; name: string; sample?: boolean; cat?: string; src?: string; kind?: Kind; globs?: string; stem?: string; v: Version[] };
/* 고친 기록 한 칸. text와 skip은 고치기 바로 전 모습 */
export type Step = { at: string; msg: string; text: string; skip: string[] };
/* 저장하지 않고 닫은 글. 하나만 남겨 이어 쓸 수 있게 한다 */
export type Lost = { at: string } & Pick<State, 'base' | 'hist' | 'text' | 'kind' | 'skip' | 'total' | 'docId' | 'scoped' | 'globs' | 'stem'>;
export type State = { lost: Lost | null; backup: string; base: string; hist: Step[]; text: string; kind: Kind; spell: boolean; done: boolean; skip: string[]; total: number; docId: string | null; scoped: boolean; globs: string; stem: string; tools: string[]; file: string; met: boolean; off: Off; docs: Doc[] };
type Toast = { msg: string; back?: () => void } | null;

export const MAX_VERSIONS = 20;
const KEY = 'rule-keeper:v1';
const INIT: State = { lost: null, backup: '', base: '', hist: [], text: '', kind: 'rule', spell: true, done: false, skip: [], total: 0, docId: null, scoped: false, globs: '', stem: '', tools: ['agents', 'claude'], file: 'agents', met: true, off: {}, docs: SAMPLE_DOCS };
let state = INIT, toast: Toast = null, loaded = false, timer: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());

/* 처음 글(base)이 없던 때 저장한 것은 지금 글을 처음 글로 본다 */
function read(raw: string | null) {
  if (!raw) return;
  /* 기본 규칙은 저장하지 않고 앱에 든 것을 쓴다. 지운 것만 gone에 적는다 */
  try { const { gone = [], ...s } = JSON.parse(raw); if (s && Array.isArray(s.docs) && typeof s.text === 'string') state = { ...INIT, met: false, base: s.text, ...s, docs: [...s.docs.filter((d: Doc) => d && !d.sample && typeof d.id === 'string' && typeof d.name === 'string' && Array.isArray(d.v) && typeof d.v[0]?.t === 'string'), ...SAMPLE_DOCS.filter(d => !gone.includes(d.id))] }; } catch { /* 망가진 저장값은 버리고 처음 상태로 */ }
}
function subscribe(f: () => void) {
  subs.add(f);
  if (!loaded) {
    loaded = true; state = { ...state, met: false }; // 처음 온 사람에게만 안내를 보여 준다
    try { read(localStorage.getItem(KEY)); } catch { /* 저장을 막은 브라우저 */ }
    /* 다른 탭에서 저장하면 이 탭도 맞춘다 */
    addEventListener('storage', e => { if (e.key === KEY) { read(e.newValue); emit(); } });
    queueMicrotask(emit);
  }
  return () => { subs.delete(f); };
}
export const gone = (s: State) => SAMPLE_DOCS.filter(d => !s.docs.some(x => x.id === d.id)).map(d => d.id);
export function set(p: Partial<State>): boolean {
  state = { ...state, ...p }; let ok = true;
  try { localStorage.setItem(KEY, JSON.stringify({ ...state, docs: state.docs.filter(d => !d.sample), gone: gone(state) })); } catch { ok = false; }
  emit(); return ok;
}
export const get = () => state;
/* 규칙이나 설정이 바뀌면 알려 준다(계정과 맞추기용) */
export function onChange(f: () => void) { let was = state; const g = () => { const s = state, moved = s.docs !== was.docs || s.off !== was.off || s.tools !== was.tools || s.spell !== was.spell; was = s; if (moved) f(); }; return subscribe(g); }
/* 다른 기기에서 온 것을 넣는다. 지금 쓰는 글은 건드리지 않는다 */
export const putSynced = (p: Partial<State> & { docs: Doc[] }) => set({ ...p, docId: p.docs.some(d => d.id === state.docId) ? state.docId : null });
/* 이 기기에서 내 규칙과 쓰던 글을 모두 지운다 */
export const wipe = () => { toast = null; set({ ...INIT, met: state.met }); };
/* 이 기기에 저장한 것을 읽었는지. 읽기 전에는 목록이 바뀌므로 누르지 못하게 한다 */
export const ready = (s: State) => s !== INIT;
export const useStore = () => useSyncExternalStore(subscribe, () => state, () => INIT);
export const useToast = () => useSyncExternalStore(subscribe, () => toast, () => null);

export function say(msg: string, back?: () => void) { toast = { msg, back }; emit(); clearTimeout(timer); timer = setTimeout(() => { toast = null; emit(); }, 5000); }
export function undo() { const b = toast?.back; toast = null; emit(); b?.(); }
const MAX_STEPS = 50, MAX_CHARS = 600_000, TYPED = '직접 고쳤습니다';
/* 기록이 저장 공간을 다 쓰지 않게 오래된 것부터 버린다. 처음 글(base)은 따로 남는다 */
function push(msg: string): Step[] {
  const h = [...state.hist, { at: new Date().toISOString(), msg, text: state.text, skip: state.skip }].slice(-MAX_STEPS);
  let n = h.reduce((a, x) => a + x.text.length, 0); while (h.length > 1 && n > MAX_CHARS) n -= h.shift()!.text.length; return h;
}
/* 바꾸고, 5초 동안 바로 되돌릴 수 있게 한다. 그 뒤에는 고친 내용 화면에서 되돌린다 */
export function change(msg: string, p: Partial<State>) {
  const { base, text, skip, docs, docId, kind, hist, scoped, globs, stem } = state, before = { base, text, skip, docs, docId, kind, hist, scoped, globs, stem, ...(p.off && { off: state.off }) };
  const step = (p.text !== undefined && p.text !== text) || (p.skip && p.skip !== skip);
  const ok = set(step && !p.hist ? { ...p, hist: push(msg) } : p); say(ok ? msg : '이 브라우저에 저장하지 못했어요. 창을 닫기 전에 파일로 내려받아 두세요', () => set(before));
}
/* 직접 쓴 것은 이어서 쓰는 동안 한 칸으로 모은다 */
export function type(text: string) {
  if (text === state.text) return;
  if (!state.text && !state.hist.length) { set({ text, done: true }); return; }
  set({ text, done: true, ...(state.hist.at(-1)?.msg !== TYPED && { hist: push(TYPED) }) });
}
/* i번째 고치기 바로 전으로 돌아간다 */
export function rewind(i: number) { const h = state.hist[i]; if (h) change('되돌렸습니다', { text: h.text, skip: h.skip, hist: state.hist.slice(0, i) }); }
export const findings = (s: State) => check(s.text, s.off, s.kind).filter(f => !s.skip.includes(f.key));
/* 저장한 적 없는 글이면 버리지 않고 따로 둔다 */
export const unsaved = (s: State) => !!s.text.trim() && s.text !== SAMPLE && !s.docs.some(d => d.v.some(v => v.t === s.text));
/* 지운 기본 규칙을 다시 넣는다 */
export const refill = () => change('기본 규칙을 다시 넣었습니다', { docs: [...state.docs.filter(d => !d.sample), ...SAMPLE_DOCS] });
function keep(next: string): { lost: Lost } | null {
  if (next === state.text || !unsaved(state)) return null;
  const { base, hist, text, kind, skip, total, docId, scoped, globs, stem } = state; return { lost: { at: new Date().toISOString(), base, hist, text, kind, skip, total, docId, scoped, globs, stem } };
}
const kept = () => say('저장하지 않은 글을 따로 두었습니다', resume);
export function resume() { const l = state.lost; if (!l) return; const { at: _, ...p } = l; set({ lost: null, ...keep(l.text), ...p, docId: state.docs.some(d => d.id === l.docId) ? l.docId : null, done: true }); }
export function open(t: string, docId: string | null = null, file = '') { const text = t.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), d = state.docs.find(x => x.id === docId), kind = d?.kind ?? kindOf(text, file), g = kind === 'skill' ? '' : d?.globs || scopeOf(text); toast = null; const lost = keep(text); set({ ...lost, text, base: text, hist: [], scoped: !!g, globs: g, stem: d?.stem ?? '', kind, docId, done: true, skip: [], total: check(text, state.off, kind).length }); if (lost) kept(); }
export function reset() { const lost = keep(''); set({ ...lost, text: '', base: '', hist: [], scoped: false, globs: '', stem: '', kind: 'rule', done: false, docId: null, skip: [], total: 0 }); if (lost) kept(); }
const from = (d?: Doc) => d?.src ? { src: d.src } : {};
export const MAX_MEMO = 60;
const noted = (v: Version, m: string): Version => ({ at: v.at, t: v.t, ...(m && { m }) });
/* 저장 기록에 적은 메모를 바꾼다 */
export const remark = (d: Doc, v: Version, memo: string) => { const m = memo.trim().slice(0, MAX_MEMO); if (m !== (v.m ?? '')) change(m ? '메모를 저장했습니다' : '메모를 지웠습니다', { docs: state.docs.map(x => x.id === d.id ? { ...x, v: x.v.map(y => y.at === v.at && y.t === v.t ? noted(y, m) : y) } : x) }); };
/* 글이 그대로면 저장 기록을 늘리지 않고 메모만 바꾼다 */
export function save(name: string, memo = '') {
  const m = memo.trim().slice(0, MAX_MEMO), v: Version = { at: new Date().toISOString(), t: state.text, ...(m && { m }) }, old = state.docs.find(d => d.id === state.docId && !d.sample), meta = { name, kind: state.kind, globs: state.scoped ? state.globs : '', stem: state.stem };
  const doc: Doc = old ? { ...old, ...meta, v: old.v[0].t === v.t ? [noted(old.v[0], m), ...old.v.slice(1)] : [v, ...old.v].slice(0, MAX_VERSIONS) } : { id: crypto.randomUUID(), ...meta, ...from(state.docs.find(d => d.id === state.docId)), v: [v] };
  change('저장했습니다', { docs: [doc, ...state.docs.filter(d => d.id !== doc.id)], docId: doc.id });
  /* 저장 공간이 모자랄 때 브라우저가 먼저 지우지 않게 부탁한다 */
  void navigator.storage?.persist?.().catch(() => {});
}
export const rename = (d: Doc, name: string) => { if (name && name !== d.name) change('이름을 바꿨습니다', { docs: state.docs.map(x => x.id === d.id ? { ...x, name } : x) }); };
export function copy(d: Doc) { const n: Doc = { id: crypto.randomUUID(), name: d.sample ? d.name : `${d.name.slice(0, 37)} 사본`, ...from(d), kind: d.kind, globs: d.globs, stem: d.stem, v: [{ at: new Date().toISOString(), t: d.v[0].t }] }; change(d.sample ? '내 규칙으로 저장했습니다' : '복제했습니다', { docs: [n, ...state.docs] }); return n.id; }
/* 옛 글을 최신으로 다시 저장한다. 그 사이 기록은 지우지 않는다 */
export function restore(d: Doc, v: Version) {
  const doc = { ...d, v: [{ at: new Date().toISOString(), t: v.t, m: `${when(v.at)} 글로 되돌림` }, ...d.v].slice(0, MAX_VERSIONS) }, same = state.docId === d.id && !unsaved(state);
  change('그때 글로 되돌렸습니다', { docs: [doc, ...state.docs.filter(x => x.id !== d.id)], ...(same && { text: v.t, base: v.t, hist: [], skip: [] }) });
}
export function load(raw: string) {
  const r = merge(state.docs, raw); if (typeof r === 'string') return say(r);
  if (!r.added && !r.changed) return say('이미 모두 있는 규칙입니다'); change([r.added && `${r.added}개를 불러왔습니다`, r.changed && `${r.changed}개에 기록을 더했습니다`].filter(Boolean).join(', '), { docs: r.docs });
}
export const stem = (s: State) => s.stem || stemOf(s.text);
export function files(s: State) {
  if (s.kind !== 'skill') return convert(s.text, s.tools, { globs: s.scoped ? parseGlobs(s.globs) : [], stem: stem(s) });
  const dir = front(s.text)?.name || '스킬-이름'; return { none: [], out: [{ id: 'skill', path: `${dir}/SKILL.md`, tip: '이 폴더를 통째로 도구의 스킬 폴더에 넣습니다.', body: s.text.trim() + '\n' }] as Out[] };
}
export const day = (at: string) => at ? new Date(at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }) + ' 저장' : '기본 규칙';
export const when = (at: string) => at ? new Date(at).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '기본 규칙';
const title = (text: string, kind: Kind, file = '') => (kind === 'skill' && front(text)?.name) || (front(text)?.body ?? text).trimStart().split('\n')[0].replace(/^(#+|[-*+]|\d+[.)])\s*/, '').slice(0, 40).trim() || file.split('/').pop()?.slice(0, 40) || (kind === 'skill' ? '새 스킬' : '새 규칙');
export const nameOf = (s: State) => s.docs.find(d => d.id === s.docId)?.name ?? title(s.text, s.kind);
/* 올린 파일을 내 규칙에 저장한다. 똑같은 글이 이미 있으면 건너뛴다 */
export function addFiles(ups: Up[], bad: number): string[] {
  const at = new Date().toISOString(), had = new Set(state.docs.filter(d => !d.sample).map(d => d.v[0].t)), docs: Doc[] = []; let same = 0;
  for (const { name, text } of ups) { if (had.has(text)) { same++; continue; } had.add(text); const kind = kindOf(text, name); docs.push({ id: crypto.randomUUID(), name: title(text, kind, name), kind, globs: kind === 'skill' ? '' : scopeOf(text), stem: '', v: [{ at, t: text }] }); }
  const skip = [same && `이미 있는 ${same}개`, bad && `읽을 수 없는 ${bad}개`].filter(Boolean).join(', ');
  if (docs.length) change(`${docs.length}개를 올렸습니다${skip ? ` (${skip} 제외)` : ''}`, { docs: [...docs, ...state.docs] }); else say(same ? '이미 올린 파일입니다' : '읽을 수 있는 규칙 파일이 없어요. .md, .mdc, .txt나 zip을 골라 주세요');
  return docs.map(d => d.id);
}
/* 고친 기록을 비우고 지금 글을 처음 글로 삼는다. 비밀 값까지 지우는 것이라 되돌리기를 주지 않는다 */
export function clear() { set({ base: state.text, hist: [] }); say('기록을 비웠습니다'); }
