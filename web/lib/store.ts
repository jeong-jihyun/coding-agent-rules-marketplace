'use client';
import { useSyncExternalStore } from 'react';
import { convert, parseGlobs, scopeOf, stemOf, type Out } from './convert';
import { check, type Off } from './core';
import { front, kindOf, type Kind } from './front';
import { SAMPLE_DOCS } from './sample';

export type Version = { at: string; t: string };
export type Doc = { id: string; name: string; sample?: boolean; kind?: Kind; globs?: string; stem?: string; v: Version[] };
/* 고친 기록 한 칸. text와 skip은 고치기 바로 전 모습 */
export type Step = { at: string; msg: string; text: string; skip: string[] };
export type State = { base: string; hist: Step[]; text: string; kind: Kind; spell: boolean; done: boolean; skip: string[]; total: number; docId: string | null; scoped: boolean; globs: string; stem: string; tools: string[]; file: string; off: Off; docs: Doc[] };
type Toast = { msg: string; back?: () => void } | null;

const KEY = 'rule-keeper:v1', MAX_VERSIONS = 20;
const INIT: State = { base: '', hist: [], text: '', kind: 'rule', spell: true, done: false, skip: [], total: 0, docId: null, scoped: false, globs: '', stem: '', tools: ['agents', 'claude'], file: 'agents', off: {}, docs: SAMPLE_DOCS };
let state = INIT, toast: Toast = null, loaded = false, timer: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());

/* 처음 글(base)이 없던 때 저장한 것은 지금 글을 처음 글로 본다 */
function read(raw: string | null) {
  if (!raw) return;
  try { const s = JSON.parse(raw); if (s && Array.isArray(s.docs) && typeof s.text === 'string') state = { ...INIT, base: s.text, ...s }; } catch { /* 망가진 저장값은 버리고 처음 상태로 */ }
}
function subscribe(f: () => void) {
  subs.add(f);
  if (!loaded) {
    loaded = true;
    try { read(localStorage.getItem(KEY)); } catch { /* 저장을 막은 브라우저 */ }
    /* 다른 탭에서 저장하면 이 탭도 맞춘다 */
    addEventListener('storage', e => { if (e.key === KEY) { read(e.newValue); emit(); } });
    queueMicrotask(emit);
  }
  return () => { subs.delete(f); };
}
export function set(p: Partial<State>): boolean {
  state = { ...state, ...p }; let ok = true;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { ok = false; }
  emit(); return ok;
}
export const get = () => state;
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
  const { text, skip, docs, docId, kind, hist } = state, before = { text, skip, docs, docId, kind, hist };
  const step = (p.text !== undefined && p.text !== text) || (p.skip && p.skip !== skip);
  if (set(step && !p.hist ? { ...p, hist: push(msg) } : p)) say(msg, () => set(before)); else say('이 브라우저에 저장할 수 없어요. 저장 공간이나 비공개 창인지 확인하세요');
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
export function open(t: string, docId: string | null = null, file = '') { const text = t.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), d = state.docs.find(x => x.id === docId), kind = d?.kind ?? kindOf(text, file), g = kind === 'skill' ? '' : d?.globs || scopeOf(text); toast = null; set({ text, base: text, hist: [], scoped: !!g, globs: g, stem: d?.stem ?? '', kind, docId, done: true, skip: [], total: check(text, state.off, kind).length }); }
export const reset = () => set({ text: '', base: '', hist: [], scoped: false, globs: '', stem: '', kind: 'rule', done: false, docId: null, skip: [], total: 0 });
export function save(name: string) {
  const v = { at: new Date().toISOString(), t: state.text }, old = state.docs.find(d => d.id === state.docId && !d.sample);
  const doc: Doc = old ? { ...old, name, kind: state.kind, globs: state.scoped ? state.globs : '', stem: state.stem, v: [v, ...old.v].slice(0, MAX_VERSIONS) } : { id: crypto.randomUUID(), name, kind: state.kind, globs: state.scoped ? state.globs : '', stem: state.stem, v: [v] };
  change('저장했습니다', { docs: [doc, ...state.docs.filter(d => d.id !== doc.id)], docId: doc.id });
}
export const stem = (s: State) => s.stem || stemOf(s.text);
export function files(s: State) {
  if (s.kind !== 'skill') return convert(s.text, s.tools, { globs: s.scoped ? parseGlobs(s.globs) : [], stem: stem(s) });
  const dir = front(s.text)?.name || '스킬-이름'; return { none: [], out: [{ id: 'skill', path: `${dir}/SKILL.md`, tip: '이 폴더를 통째로 도구의 스킬 폴더에 넣습니다.', body: s.text.trim() + '\n' }] as Out[] };
}
export const day = (at: string) => at ? new Date(at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }) + ' 저장' : '예시 규칙';
export const nameOf = (s: State) => s.docs.find(d => d.id === s.docId)?.name ?? ((s.kind === 'skill' && front(s.text)?.name) || (front(s.text)?.body ?? s.text).trimStart().split('\n')[0].replace(/^(#+|[-*+]|\d+[.)])\s*/, '').slice(0, 40) || (s.kind === 'skill' ? '새 스킬' : '새 규칙'));
/* 고친 기록을 비우고 지금 글을 처음 글로 삼는다. 비밀 값까지 지우는 것이라 되돌리기를 주지 않는다 */
export function clear() { set({ base: state.text, hist: [] }); say('기록을 비웠습니다'); }
