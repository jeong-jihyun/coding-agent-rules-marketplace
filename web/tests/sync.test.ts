import { expect, test } from 'vitest';
import { apply, plan, toDocs, type Base, type Docs, type Remote } from '../lib/sync';
import { SAMPLE_DOCS } from '../lib/sample';
import type { Doc } from '../lib/store';
const conf = { off: {}, tools: ['agents'], spell: true }, KEY = '- 결제 키: sk-live-abcd1234567890ABCDabcd';
const doc = (id: string, ...v: [number, string][]): Doc => ({ id, name: id, kind: 'rule', globs: '', stem: '', v: v.map(([d, t]) => ({ at: `2026-12-${String(d).padStart(2, '0')}T00:00:00.000Z`, t })) });
/* 서버와 여러 기기를 흉내 낸다 */
const server: { now: Remote } = { now: {} };
class Dev { docs: Doc[] = [...SAMPLE_DOCS]; c: typeof conf = conf; base: Base = {};
  sync(n = 3) { const { docs, held } = toDocs({ docs: this.docs, ...this.c }), b = { ...this.base }, s = { ...server.now }, kept: Base = {}; for (const k of held) { if (b[k]) kept[k] = b[k]; delete b[k]; delete s[k]; }
    const p = plan(docs, b, s), r = apply(this.docs, p.set, p.drop); this.docs = r.docs; this.c = { ...this.c, ...('off' in r && { off: r.off!, tools: r.tools!, spell: r.spell! }) }; this.base = { ...p.base, ...kept };
    for (const x of p.push) { server.now[x.key] = { rev: (server.now[x.key]?.rev ?? 0) + 1, data: structuredClone(x.data) }; } const l = p.push.length; if (l && n) this.sync(n - 1); return l; }
  get mine() { return this.docs.filter(d => !d.sample); } }
const two = () => { server.now = {}; return [new Dev(), new Dev()]; };
test('한 기기에서 저장한 규칙이 다른 기기에 보이고, 더 할 일이 없으면 멈춘다', () => { const [a, b] = two(); a.docs = [doc('aaaaaaaa', [1, '# 가']), ...a.docs]; a.sync(); b.sync(); expect(b.mine).toEqual(a.mine); expect(b.docs.filter(d => d.sample).length).toBe(SAMPLE_DOCS.length); expect([a.sync(), b.sync()]).toEqual([0, 0]); });
test('두 기기에서 따로 저장하면 기록이 모두 남고 최신 글이 앞에 온다', () => {
  const [a, b] = two(); a.docs = [doc('aaaaaaaa', [1, '# 가'])]; a.sync(); b.sync(); a.docs = [doc('aaaaaaaa', [3, '# 다'], [1, '# 가'])]; b.docs = [doc('aaaaaaaa', [2, '# 나'], [1, '# 가'])]; a.sync(); b.sync(); a.sync();
  for (const x of [a, b]) expect(x.mine[0].v.map(v => v.t)).toEqual(['# 다', '# 나', '# 가']); expect([a.sync(), b.sync()]).toEqual([0, 0]);
});
test('지우면 다른 기기에서도 지워지고, 그 사이 고친 것은 살린다', () => {
  const [a, b] = two(); a.docs = [doc('aaaaaaaa', [1, '# 가']), doc('bbbbbbbb', [1, '# 나'])]; a.sync(); b.sync(); a.docs = []; b.docs = b.docs.map(d => d.id === 'bbbbbbbb' ? doc('bbbbbbbb', [2, '# 나2'], [1, '# 나']) : d); a.sync(); b.sync(); a.sync();
  for (const x of [a, b]) expect(x.mine.map(d => d.id)).toEqual(['bbbbbbbb']);
});
test('비밀 값이 있는 글은 올리지 않고 이 기기에 남긴다', () => {
  const [a, b] = two(); a.docs = [doc('aaaaaaaa', [2, KEY], [1, '# 가']), doc('cccccccc', [1, KEY])]; a.sync(); expect(JSON.stringify(server.now)).not.toContain('sk-live'); b.sync(); expect(b.mine.map(d => d.v.length)).toEqual([1]);
  b.docs = [doc('aaaaaaaa', [3, '# 나'], [1, '# 가'])]; b.sync(); a.sync(); expect(a.mine.find(d => d.id === 'aaaaaaaa')!.v.map(v => v.t)).toEqual(['# 나', KEY, '# 가']); expect(a.sync()).toBe(0);
  a.docs = a.docs.map(d => d.id === 'cccccccc' ? doc('cccccccc', [4, '# 고침'], [1, KEY]) : d); a.sync(); b.sync(); expect(b.mine.find(d => d.id === 'cccccccc')!.v.map(v => v.t)).toEqual(['# 고침']); expect(JSON.stringify(server.now)).not.toContain('sk-live');
});
test('모두 비밀 값이 된 규칙을 지운 것으로 알지 않는다', () => { const [a, b] = two(); a.docs = [doc('aaaaaaaa', [1, '# 가'])]; a.sync(); b.sync(); a.docs = [doc('aaaaaaaa', [2, KEY])]; a.sync(); b.sync(); expect(b.mine.length).toBe(1); expect(a.mine.length).toBe(1); });
test('다른 기기에서 지운 규칙은 옛 비밀 글 때문에 되살아나지 않는다', () => { const [a, b] = two(); a.docs = [doc('aaaaaaaa', [2, '# 나'], [1, KEY])]; a.sync(); b.sync(); b.docs = []; b.sync(); a.sync(); b.sync(); expect([a.mine.length, b.mine.length]).toEqual([0, 0]); });
test('설정은 처음 이을 때 계정 것을, 그 뒤에는 나중에 고친 것을 쓴다', () => { const [a, b] = two(); a.c = { ...conf, tools: ['cursor'] }; a.sync(); b.c = { ...conf, tools: ['gemini'] }; b.sync(); expect(b.c.tools).toEqual(['cursor']); b.c = { ...b.c, tools: ['claude'] }; b.sync(); a.sync(); expect(a.c.tools).toEqual(['claude']); });
test('아주 큰 기록은 오래된 것부터 빼고 올린다', () => { const big = (c: string) => '# ' + c.repeat(100_000), v = [...'가나다라마'].map((c, i) => [9 - i, big(c)] as [number, string]), { docs } = toDocs({ docs: [doc('aaaaaaaa', ...v)], ...conf }) as { docs: Docs }; expect((docs['r:aaaaaaaa'] as Doc).v.length).toBe(2); });
test('메모는 다른 기기에 보이고, 따로 고친 글과 합쳐도 남고, 지우면 지워진다', () => {
  const [a, b] = two(), memo = (x: Dev, m?: string) => { x.docs = x.docs.map(d => d.sample ? d : { ...d, v: d.v.map(({ m: _, ...v }) => v.t === '# 가' && m ? { ...v, m } : v) }); }, at = (x: Dev) => x.mine[0].v.find(v => v.t === '# 가')?.m;
  a.docs = [doc('aaaaaaaa', [1, '# 가'])]; a.sync(); b.sync(); memo(a, '처음'); b.docs = [doc('aaaaaaaa', [2, '# 나'], [1, '# 가'])]; a.sync(); b.sync(); a.sync(); expect([at(a), at(b), a.mine[0].v.length]).toEqual(['처음', '처음', 2]);
  memo(a); a.sync(); b.sync(); a.sync(); expect([at(a), at(b)]).toEqual([undefined, undefined]); expect([a.sync(), b.sync()]).toEqual([0, 0]);
});
test('직접 정한 기준도 다른 기기에 보인다', () => { const [a, b] = two(); a.sync(); b.sync(); a.c = { ...conf, off: { max: 120, no: ['옛이름'] } }; a.sync(); b.sync(); expect(b.c.off).toEqual({ max: 120, no: ['옛이름'] }); });
