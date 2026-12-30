// 시험용 로그인·저장 서버. 운영과 같은 SQL을 메모리 Postgres에서 돌린다. /authorize?provider=이름을 부르면 바로 이름@test.kr로 로그인된 것으로 돌려보낸다
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
const db = new PGlite(), ids = {};
await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$; grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;`);
await db.exec(readFileSync(new URL('../supabase/001_rule_sync.sql', import.meta.url), 'utf8'));
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), user = email => ({ id: ids[email], aud: 'authenticated', role: 'authenticated', email, app_metadata: { provider: 'email' }, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' });
const session = email => { const exp = Math.floor(Date.now() / 1000) + 3600; return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: ids[email], email, exp, role: 'authenticated' })}.${b64('x')}`, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r-' + email, user: user(email) }; };
let line = Promise.resolve();
createServer((q, r) => {
  let body = ''; q.on('data', c => (body += c)); q.on('end', () => { line = line.then(async () => {
    const u = new URL(q.url, 'http://x'), send = (code, o) => { r.writeHead(code, { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'content-type': 'application/json' }); r.end(o === undefined ? '' : JSON.stringify(o)); };
    if (q.method === 'OPTIONS') return send(200); const j = body ? JSON.parse(body) : {}, p = u.pathname; let uid = ''; try { uid = JSON.parse(Buffer.from((q.headers.authorization ?? '').split('.')[1], 'base64url')).sub ?? ''; } catch { /* 로그인 전 */ }
    try {
      if (p.endsWith('/authorize')) { const to = new URL(u.searchParams.get('redirect_to')); to.searchParams.set('code', u.searchParams.get('provider')); r.writeHead(302, { location: to.href }); return r.end(); }
      if (p.endsWith('/token')) { const e = j.auth_code ? j.auth_code.replace(/\W/g, '') + '@test.kr' : j.refresh_token.slice(2); if (!ids[e]) { ids[e] = crypto.randomUUID(); await db.query('insert into auth.users values ($1)', [ids[e]]); } return send(200, session(e)); }
      if (p.endsWith('/user')) return send(200, user(Object.keys(ids).find(k => ids[k] === uid))); if (p.endsWith('/logout')) return send(204);
      await db.exec(`reset role; select set_config('test.uid', '${uid}', false); set role ${uid ? 'authenticated' : 'anon'}`);
      const t = p.split('/').pop();
      if (p.includes('/rpc/')) { const k = Object.keys(j)[0], x = await db.query(`select * from public.${t}(${k ? '$1' : ''})`, k ? [typeof j[k] === 'string' ? j[k] : JSON.stringify(j[k])] : []); return send(200, t === 'rule_put' ? x.rows : null); }
      const keys = u.searchParams.get('key')?.match(/^in\.\((.*)\)$/)?.[1].split(',').map(s => s.replace(/"/g, '')), x = await db.query(`select ${u.searchParams.get('select')} from public.${t} ${keys ? 'where key = any($1)' : ''} ${t === 'rule_data' ? 'order by key' : ''} offset ${+(u.searchParams.get('offset') ?? 0)} limit ${+(u.searchParams.get('limit') ?? 1000)}`, keys ? [keys] : []);
      send(200, x.rows);
    } catch (e) { send(400, { code: e.code ?? 'x', message: e.message }); } finally { await db.exec('reset role').catch(() => {}); }
  }); });
}).listen(54399, () => console.log('fake ready'));
