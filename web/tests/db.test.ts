import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, expect, test } from 'vitest';

// 운영 DB에 넣을 규칙을 시험용 Postgres에서 그대로 돌려 본다
const db = new PGlite(), A = '00000000-0000-4000-8000-0000000000aa', B = '00000000-0000-4000-8000-0000000000bb', M = 'r:00000000-0000-4000-8000-000000000001';
beforeAll(async () => {
  await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users (id uuid primary key); insert into auth.users values ('${A}'), ('${B}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$; grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;`);
  await db.exec(readFileSync(new URL('../supabase/001_rule_sync.sql', import.meta.url), 'utf8'));
}, 60000);
const as = async <T,>(uid: string | null, q: string, p: unknown[] = []) => { await db.exec(`reset role; select set_config('test.uid', '${uid ?? ''}', false); set role ${uid ? 'authenticated' : 'anon'}`); try { return (await db.query<T>(q, p)).rows; } finally { await db.exec('reset role'); } };
const put = (u: string | null, items: unknown[]) => as<{ key: string; rev: number | null }>(u, 'select * from public.rule_put($1::jsonb)', [JSON.stringify(items)]);

test('동의하기 전과 로그인 전에는 저장할 수 없다', async () => { await expect(put(A, [{ key: M, data: {}, rev: 0 }])).rejects.toThrow('RULE_CONSENT'); await expect(put(null, [])).rejects.toThrow('permission denied'); await expect(as(null, 'select * from public.rule_data')).rejects.toThrow('permission denied'); });
test('저장하고, 번호가 다르면 덮어쓰지 않는다', async () => {
  await as(A, `select public.rule_agree('t')`); expect(await put(A, [{ key: M, data: { n: 1 }, rev: 0 }, { key: 'set', data: { s: 1 }, rev: 0 }])).toEqual([{ key: M, rev: 1 }, { key: 'set', rev: 1 }]);
  expect(await put(A, [{ key: M, data: { n: 2 }, rev: 1 }])).toEqual([{ key: M, rev: 2 }]); expect(await put(A, [{ key: M, data: { n: 3 }, rev: 1 }])).toEqual([{ key: M, rev: null }]); expect(await put(A, [{ key: M, data: { n: 3 }, rev: 0 }])).toEqual([{ key: M, rev: null }]);
});
test('남의 것은 보이지 않고 표에 직접 쓸 수 없다', async () => { expect(await as(B, 'select * from public.rule_data')).toEqual([]); expect((await as(A, 'select * from public.rule_data')).length).toBe(2); await expect(as(A, `insert into public.rule_data (owner, key) values ('${A}', 'set')`)).rejects.toThrow('permission denied'); await expect(as(A, 'delete from public.rule_data')).rejects.toThrow('permission denied'); });
test('이상한 이름과 너무 큰 것은 막는다', async () => { await expect(put(A, [{ key: 'x', data: {}, rev: 0 }])).rejects.toThrow(); await expect(put(A, [{ key: M, data: 'a'.repeat(1000001), rev: 2 }])).rejects.toThrow(); });
test('지움 표시와 전부 지우기는 내 것만', async () => {
  await as(B, `select public.rule_agree('t')`); await put(B, [{ key: 'set', data: { b: 1 }, rev: 0 }]); await put(A, [{ key: M, data: null, rev: 2 }]); expect(await as(A, `select data, rev from public.rule_data where key = '${M}'`)).toEqual([{ data: null, rev: 3 }]);
  await as(A, 'select public.rule_erase()'); expect(await as(A, 'select * from public.rule_data')).toEqual([]); expect((await as(B, 'select * from public.rule_data')).length).toBe(1);
});
