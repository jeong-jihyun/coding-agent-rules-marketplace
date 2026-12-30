'use client';
import { useSyncExternalStore } from 'react';
import { check, convert, type Off } from './core';
import { front, kindOf, type Kind } from './front';
import { SAMPLE_DOCS } from './sample';

export type Version = { at: string; t: string };
export type Doc = { id: string; name: string; sample?: boolean; kind?: Kind; v: Version[] };
export type State = { text: string; kind: Kind; spell: boolean; done: boolean; skip: string[]; total: number; docId: string | null; tools: string[]; file: string; off: Off; docs: Doc[] };
type Toast = { msg: string; back?: () => void } | null;

const KEY = 'rule-keeper:v1', MAX_VERSIONS = 20;
const INIT: State = { text: '', kind: 'rule', spell: true, done: false, skip: [], total: 0, docId: null, tools: ['agents', 'claude'], file: 'agents', off: {}, docs: SAMPLE_DOCS };
let state = INIT, toast: Toast = null, loaded = false, timer: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());

function read(raw: string | null) {
  if (!raw) return;
  try { const s = JSON.parse(raw); if (s && Array.isArray(s.docs) && typeof s.text === 'string') state = { ...INIT, ...s }; } catch { /* 망가진 저장값은 버리고 처음 상태로 */ }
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
/* 바꾸고, 5초 동안 되돌릴 수 있게 한다 */
export function change(msg: string, p: Partial<State>) {
  const { text, skip, docs, docId, kind } = state, before = { text, skip, docs, docId, kind };
  if (set(p)) say(msg, () => set(before)); else say('이 브라우저에 저장할 수 없어요. 저장 공간이나 비공개 창인지 확인하세요');
}
export const findings = (s: State) => check(s.text, s.off, s.kind).filter(f => !s.skip.includes(f.key));
export function open(t: string, docId: string | null = null, file = '') { const text = t.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), kind = state.docs.find(d => d.id === docId)?.kind ?? kindOf(text, file); toast = null; set({ text, kind, docId, done: true, skip: [], total: check(text, state.off, kind).length }); }
export const reset = () => set({ text: '', kind: 'rule', done: false, docId: null, skip: [], total: 0 });
export function save(name: string) {
  const v = { at: new Date().toISOString(), t: state.text }, old = state.docs.find(d => d.id === state.docId && !d.sample);
  const doc: Doc = old ? { ...old, name, kind: state.kind, v: [v, ...old.v].slice(0, MAX_VERSIONS) } : { id: crypto.randomUUID(), name, kind: state.kind, v: [v] };
  change('저장했습니다', { docs: [doc, ...state.docs.filter(d => d.id !== doc.id)], docId: doc.id });
}
export const files = (s: State): { id: string; path: string; tip: string; body: string; dir?: string }[] => s.kind === 'skill'
  ? [{ id: 'skill', path: 'SKILL.md', tip: '스킬 이름과 같은 폴더를 만들어 안에 둡니다.', body: s.text.trim() + '\n', dir: front(s.text)?.name || '스킬-이름' }] : convert(s.text, s.tools);
export const day = (at: string) => at ? new Date(at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }) + ' 저장' : '예시 규칙';
export const nameOf = (s: State) => s.docs.find(d => d.id === s.docId)?.name ?? ((s.kind === 'skill' && front(s.text)?.name) || (front(s.text)?.body ?? s.text).trimStart().split('\n')[0].replace(/^(#+|[-*+]|\d+[.)])\s*/, '').slice(0, 40) || (s.kind === 'skill' ? '새 스킬' : '새 규칙'));
