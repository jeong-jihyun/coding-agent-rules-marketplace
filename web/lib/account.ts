'use client';
import { useSyncExternalStore } from 'react';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { get, onChange, putSynced, wipe } from './store';
import { apply, plan, print, toDocs, type Base, type Item, type Remote } from './sync';

// 공용 Supabase(다른 프로젝트와 로그인을 함께 쓴다). 공개 키는 화면에 드러나도 되는 값이고, 내 것만 보이게 막는 일은 DB 규칙이 한다.
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://vvnbwfkmjaxgwjfrrbvk.supabase.co';
const KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY || 'sb_publishable_euxWhCbSijGQmKVjqc5imQ_sxpbcxJ_';
const AUTH = 'rule-keeper.auth', CONSENT = '2026-12-31', BATCH = 20;
const LINK = 'rule-keeper:sync';

export interface Me { id: string; name: string; email: string; via: string }
/** step: out 로그인 전 / wait 확인 중 / consent 동의 전 / choose 이 기기의 자료를 어떻게 할지 / in 저장 중 */
export interface Account { step: 'out' | 'wait' | 'consent' | 'choose' | 'in'; me: Me | null; state: 'ok' | 'busy' | 'offline' | 'full' | 'device'; at: number }
let now: Account = { step: 'out', me: null, state: 'ok', at: 0 };
const OUT = now, subs = new Set<() => void>(), put = (x: Partial<Account>) => { now = { ...now, ...x }; subs.forEach(f => f()); };
export const useAccount = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => now, () => OUT);

let client: Promise<SupabaseClient> | null = null, started = false;
/** 로그인 도구는 필요한 사람에게만 내려받는다 */
export const sb = () => (client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(URL_, KEY, { auth: { flowType: 'pkce', storageKey: AUTH, detectSessionInUrl: true, persistSession: true, autoRefreshToken: true } })));
const VIA: Record<string, string> = { google: '구글', kakao: '카카오', 'custom:naver': '네이버', email: '이메일' };
const toMe = (u: User): Me => { const m = u.user_metadata ?? {}, n = [m.name, m.nickname, m.full_name, m.preferred_username].find(x => typeof x === 'string' && x.trim()); return { id: u.id, email: u.email ?? '', name: String(n ?? u.email?.split('@')[0] ?? '내 계정').slice(0, 30), via: VIA[u.app_metadata?.provider ?? ''] ?? '' }; };
const had = () => { try { return !!localStorage.getItem(AUTH); } catch { return false; } };
interface Link { user: string; docs: Base }
/* 마지막으로 맞춘 상태. 규칙과 같은 곳(이 브라우저)에 둔다 */
const link = (): Link | null => { try { const l = JSON.parse(localStorage.getItem(LINK) ?? 'null'); return l && typeof l.user === 'string' && l.docs ? l : null; } catch { return null; } };
const keep = (l: Link | null) => { try { if (l) localStorage.setItem(LINK, JSON.stringify(l)); else localStorage.removeItem(LINK); } catch { /* 저장이 막히면 다음에 처음부터 맞춘다 */ } };
const own = () => get().docs.some(d => !d.sample);

/** 앱을 켤 때 한 번. 로그인한 적이 없으면 아무것도 내려받지 않는다(force = 로그인 화면) */
export async function startAccount(force = false) {
  if (started || (!had() && !force)) return;
  started = true; put({ step: 'wait' });
  try { const c = await sb(); c.auth.onAuthStateChange((_, s) => { const u = s?.user; setTimeout(() => void enter(u ? toMe(u) : null), 0); }); }
  catch { started = false; client = null; put(had() ? { step: 'wait', state: 'offline' } : { step: 'out' }); }
}
async function enter(me: Me | null) {
  if (!me) return put(had() ? { step: 'wait', state: 'offline', me: null } : { step: 'out', state: 'ok', me: null }); // 연결이 끊겨 확인하지 못한 것은 로그아웃이 아니다
  if (now.me?.id === me.id && now.step !== 'wait' && now.step !== 'out') return;
  put({ me, step: 'wait', state: 'ok' }); await check();
}
export async function check() {
  const me = now.me; if (!me) return resume();
  const { data, error } = await (await sb()).from('rule_consents').select('version'), l = link(); if (now.me?.id !== me.id) return;
  const mine = l?.user === me.id;
  if (error) return put({ step: mine ? 'in' : 'wait', state: 'offline' });
  if (!data.length) { if (mine) keep({ user: me.id, docs: {} }); return put({ step: 'consent' }); }
  if (!mine && own()) return put({ step: 'choose' });
  if (!mine) keep({ user: me.id, docs: {} });
  put({ step: 'in' }); await sync();
}
async function resume() { try { const { data } = await (await sb()).auth.getSession(); if (data.session) await enter(toMe(data.session.user)); } catch { /* 아직 끊겨 있음 */ } }
export async function agree() { const { error } = await (await sb()).rpc('rule_agree', { p_version: CONSENT }); if (error) return false; await check(); return true; }
/** 이 기기에 있던 내 자료: 계정에 합치거나, 지우고 계정 것만 쓴다 */
export async function choose(join: boolean) { const me = now.me; if (!me) return; if (!join) wipe(); keep({ user: me.id, docs: {} }); put({ step: 'in' }); await sync(); }
export async function signOut(clear: boolean) {
  if (now.step === 'in') await sync();
  if (clear && now.step === 'in' && now.state !== 'ok') return false; // 아직 못 올린 것이 있으면 지우지 않는다
  put({ step: 'wait' }); if (clear) wipe(); keep(null); await (await sb()).auth.signOut({ scope: 'local' }); put({ step: 'out', me: null, state: 'ok', at: 0 }); return true;
}
/** 서버에 저장한 자료와 동의를 지우고 로그아웃한다. 이 기기의 자료는 그대로 둔다 */
export async function erase() { const { error } = await (await sb()).rpc('rule_erase'); if (error) return false; put({ step: 'wait' }); return signOut(false); }

/* 같은 브라우저의 다른 탭과 겹치지 않게 차례를 지킨다 */
const alone = async (f: () => Promise<void>): Promise<void> => { if (navigator.locks) await navigator.locks.request('rule-keeper-sync', () => f()); else await f(); };
let running: Promise<void> | null = null, again = false, timer: ReturnType<typeof setTimeout> | undefined;
/** 서버와 맞추기. 겹쳐 부르면 끝난 뒤 한 번 더 한다 */
export function sync(): Promise<void> {
  if (running) { again = true; return running; }
  return (running = alone(run).catch(() => put({ state: 'offline' })).finally(() => { running = null; if (again) { again = false; void sync(); } }));
}
type Row = { key: string; rev: number; data?: Item | null };
async function run(retry = 3): Promise<void> {
  const me = now.me, l = link(), ok = () => now.me?.id === me?.id && now.step === 'in'; if (!me || !ok() || l?.user !== me.id) return;
  put({ state: 'busy' }); const c = await sb(), server: Remote = {}, need: string[] = [];
  for (let from = 0; ; from += 1000) { // 먼저 번호만 훑고, 달라진 칸만 내용을 받는다
    const { data, error } = await c.from('rule_data').select('key,rev').order('key').range(from, from + 999); if (error) return put({ state: 'offline' });
    for (const r of data as Row[]) { server[r.key] = { rev: r.rev, data: null }; if (r.rev !== l.docs[r.key]?.rev) need.push(r.key); }
    if (data.length < 1000) break;
  }
  if (!Object.keys(server).length && Object.keys(l.docs).length) { const { data, error } = await c.from('rule_consents').select('version'); if (error) return put({ state: 'offline' }); if (!data.length) { keep({ user: me.id, docs: {} }); return put({ step: 'consent', state: 'ok' }); } }
  for (let i = 0; i < need.length; i += BATCH) { const { data, error } = await c.from('rule_data').select('key,rev,data').in('key', need.slice(i, i + BATCH)); if (error) return put({ state: 'offline' }); for (const r of data as Row[]) server[r.key] = { rev: r.rev, data: r.data ?? null }; }
  if (!ok()) return;
  const { docs, held } = toDocs(get()), base = { ...l.docs }, kept: Base = {};
  for (const k of held) { if (base[k]) kept[k] = base[k]; delete base[k]; delete server[k]; }
  const p = plan(docs, base, server); Object.assign(p.base, kept);
  if ((Object.keys(p.set).length || p.drop.length) && !putSynced(apply(get().docs, p.set, p.drop))) return put({ state: 'device' });
  keep({ user: me.id, docs: p.base });
  let stale = false, fail: Account['state'] = 'ok';
  for (let i = 0; i < p.push.length; i += BATCH) {
    if (!ok()) return; const part = p.push.slice(i, i + BATCH), { data, error } = await c.rpc('rule_put', { p_items: part });
    if (error) { fail = /RULE_FULL/.test(error.message) || error.code === '23514' ? 'full' : 'offline'; break; }
    for (const r of data as { key: string; rev: number | null }[]) { if (r.rev === null) stale = true; else p.base[r.key] = { rev: r.rev, h: print(part.find(x => x.key === r.key)!.data) }; }
    keep({ user: me.id, docs: p.base });
  }
  if (stale && retry > 0) return run(retry - 1);
  put({ state: stale ? 'offline' : fail, at: Date.now() });
}
/** 무엇을 고치면 잠시 뒤 올리고, 화면으로 돌아오면 다른 기기 것을 받는다 */
export function watch() {
  const off = onChange(() => { if (now.step !== 'in') return; clearTimeout(timer); timer = setTimeout(() => void sync(), 1200); });
  const back = () => { if (now.step === 'in') { clearTimeout(timer); void sync(); } else if (now.step === 'wait' && document.visibilityState === 'visible') void (started ? check() : startAccount()); };
  document.addEventListener('visibilitychange', back); addEventListener('online', back);
  return () => { off(); document.removeEventListener('visibilitychange', back); removeEventListener('online', back); };
}
