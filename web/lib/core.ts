/* 점검과 변환 계산. AI를 쓰지 않고 정해진 기준으로만 판단한다. 화면과 시험이 함께 쓴다. */
import { front, slug, setFront, type Kind } from './front';
export type Level = 'must' | 'look' | 'note';
export type RuleId = 'secret' | 'conflict' | 'size' | 'dup' | 'vague' | 'empty' | 'cmd' | 'typo' | 'skill';
export type Off = Partial<Record<RuleId, boolean>>;
export type Fix = 'mask' | 'pick' | 'del' | 'edit' | 'append' | 'word' | 'name' | 'open';
export type Finding = { key: string; id: RuleId; title: string; level: Level; why: string; lines: number[]; fix?: Fix; kinds?: { k: string; lines: number[] }[]; word?: [string, string] };
export type Tool = { id: string; name: string; path: string; tip: string };

const NEG = /(말 것|마세요|말아|금지|않는다|않습니다|안 된다|don't|do not|never|avoid)/i;
const VAGUE = ['적절히','적절하게','적절한','깔끔하게','깔끔한','가능하면','가급적','되도록','최대한','좋은 코드','알아서','properly','clean code','as needed','if possible','best practices'];
const SECRET: [string, RegExp][] = [
  ['API 키', /\b(sk|pk|rk)[-_][A-Za-z0-9_-]{16,}/], ['GitHub 토큰', /\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/],
  ['AWS 키', /\bAKIA[0-9A-Z]{16}\b/], ['개인 키', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['비밀번호', /(password|passwd|비밀번호|secret|token)\s*[:=]\s*[^\s`'"<\[{$]{6,}/i],
  ['내부 주소', /\b(10\.\d{1,3}|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}(:\d+)?\b/]];
const GROUPS: [string, [string, RegExp][]][] = [
  ['패키지 도구', [['pnpm',/\bpnpm\b/i],['npm',/\bnpm\b/i],['yarn',/\byarn\b/i],['bun',/\bbun\b/i]]],
  ['들여쓰기', [['공백 2칸',/(공백|스페이스|space)s?\s*2|2\s*(칸|spaces?)/i],['공백 4칸',/(공백|스페이스|space)s?\s*4|4\s*(칸|spaces?)/i],['탭',/탭(으로|을| 문자)|\btabs?\b/i]]],
  ['주석 언어', [['한국어',/주석.*(한국어|한글)|(한국어|한글).*주석/],['영어',/주석.*영어|영어.*주석/]]]];
export const RULES: Record<RuleId, [string, Level, string]> = {
  secret:['비밀 정보','must','규칙 파일은 저장소에 함께 올라갑니다. 값은 지우고 이름만 남기세요.'],
  conflict:['서로 다른 지시','must','두 지시가 다르면 AI가 아무 쪽이나 고를 수 있습니다. 고르지 않은 쪽의 줄은 지워집니다.'],
  size:['너무 긴 파일','look',''],
  dup:['거의 같은 문장','look','같은 말이 두 번 있으면 읽는 양만 늘어납니다.'],
  vague:['모호한 표현','look','확인할 수 있는 말로 바꾸면 더 잘 지켜집니다.'],
  empty:['내용 없는 제목','note','아래에 규칙이 없습니다. 채우거나 지우세요.'],
  cmd:['실행 방법 없음','note','테스트나 빌드 명령을 적어 두면 AI가 스스로 확인할 수 있습니다.'],
  typo:['맞춤법','note','자주 틀리는 말입니다.'],
  skill:['스킬 머리글','must','']};
/* 뜻이 하나로 정해지는 틀린 말만 둔다 */
const TYPO: [RegExp, string][] = [[/됬/,'됐'],[/되요/,'돼요'],[/되서/,'돼서'],[/않된/,'안 된'],[/않되/,'안 되'],[/몇일/,'며칠'],[/(?<!지)금새/,'금세'],[/역활/,'역할'],[/할께/,'할게'],[/왠만/,'웬만'],[/웬지/,'왠지'],[/오랫만/,'오랜만'],[/있슴/,'있음'],[/없슴/,'없음'],[/어의없/,'어이없'],[/일일히/,'일일이'],[/깨끗히/,'깨끗이'],[/희안/,'희한'],[/설겆이/,'설거지'],[/([할될쓸볼갈올을])수 ?(있|없)/,'$1 수 $2']];
const norm = (s: string) => s.toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
const grams = (s: string) => { const n = norm(s), g = new Set<string>(); for (let i = 0; i < n.length - 1; i++) g.add(n.slice(i, i + 2)); return g; };
const same = (a: Set<string>, b: Set<string>) => { let k = 0; a.forEach(x => b.has(x) && k++); return 2 * k / (a.size + b.size); };
export function check(text: string, off: Off = {}, kind: Kind = 'rule'): Finding[] {
  const L = text.split('\n'), out: Finding[] = []; let fence = false; const fm = front(text), top = fm?.end ?? 0, seen: Record<string, number> = {};
  const info = L.map((t, i) => { const m = /^\s*(```|~~~)/.test(t); if (m) fence = !fence; return { i, t, code: fence || m || i < top, head: !fence && !m && i >= top && /^#{1,6}\s/.test(t), blank: !t.trim() }; });
  const add = (id: RuleId, lines: number[], extra: Partial<Finding> = {}) => { if (!off[id]) { const [title, level, why] = RULES[id]; const k = id + ':' + (lines.length ? '' : extra.title ?? '') + lines.map(n => norm(L[n] || '')).join('|'), c = seen[k] = (seen[k] ?? 0) + 1; out.push({ key: k + (c > 1 ? '#' + c : ''), id, title, level, why, lines, ...extra }); } };
  info.forEach(o => { for (const [name, re] of SECRET) if (re.test(o.t)) { add('secret', [o.i], { title: name + '로 보이는 값', fix: 'mask' }); break; } });
  const body = info.filter(o => !o.code && !o.head && !o.blank);
  for (const [name, opts] of GROUPS) {
    const found: [number, string][] = []; info.filter(o => !o.head && !o.blank && !NEG.test(o.t)).forEach(o => { const h = opts.filter(([, re]) => re.test(o.t)); if (h.length === 1) found.push([o.i, h[0][0]]); });
    const kinds = [...new Set(found.map(f => f[1]))];
    if (kinds.length > 1) add('conflict', kinds.map(k => found.find(f => f[1] === k)![0]), { title: name + ' 지시가 서로 달라요', fix: 'pick', kinds: kinds.map(k => ({ k, lines: found.filter(f => f[1] === k).map(f => f[0]) })) });
  }
  if (kind === 'skill') {
    const bad = (lines: number[], title: string, why: string, fix: Fix = 'open', level: Level = 'must') => add('skill', lines, { title, why, fix, level });
    if (!fm) bad([], '이름과 설명이 없어요', '스킬 파일은 맨 위에 이름과 설명이 꼭 있어야 합니다. AI는 이것만 먼저 읽고 스킬을 쓸지 정합니다.');
    else {
      const { name, description: d } = fm, a = fm.at('name'), b = fm.at('description');
      if (fm.error) bad([Math.max(b, 1)], '머리글을 읽을 수 없어요', '값에 콜론(:)이 있으면 따옴표로 감싸야 합니다. 편집기의 이름이나 설명 칸에서 고치면 알아서 감쌉니다.');
      if (!name) bad([a], '스킬 이름이 없어요', '영어 소문자, 숫자, 하이픈(-)으로 짓습니다.');
      else if (name.length > 64 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) bad([a], '쓸 수 없는 스킬 이름이에요', '영어 소문자, 숫자, 하이픈(-)만 64자까지 쓸 수 있고, 하이픈은 처음과 끝, 연달아 쓸 수 없습니다.', slug(name) ? 'name' : 'open');
      if (!d) bad([b], '스킬 설명이 없어요', '무엇을 하는지와 언제 쓰는지를 적습니다.');
      else if (d.length > 1024) bad([b], `설명이 ${d.length}자예요`, '1,024자까지 쓸 수 있습니다.');
      else if (d.length < 20) bad([b], '설명이 너무 짧아요', '무엇을 하는지와 언제 쓰는지를 함께 적어야 AI가 알맞은 때에 씁니다.', 'open', 'look');
    }
    if (L.length > 500) bad([], `${L.length}줄로 너무 길어요`, '공식 기준은 500줄 미만을 권합니다. 자세한 내용은 다른 파일로 나누세요.', 'open', 'look');
  }
  if (kind === 'rule' && L.length > 200) add('size', [], { title: `${L.length}줄로 너무 길어요`, why: 'Claude Code 공식 문서는 200줄 이하를 권합니다. 길수록 덜 지켜집니다.' });
  const bytes = new TextEncoder().encode(text).length;
  if (kind === 'rule' && bytes > 32768) add('size', [], { title: 'Codex가 뒷부분을 읽지 못할 수 있어요', level: 'must', why: 'Codex는 기본으로 규칙 파일을 합쳐 32KiB까지만 읽습니다.' });
  const G = body.filter(o => norm(o.t).length >= 8).slice(0, 1500).map(o => [o.i, grams(o.t)] as const), used = new Set<number>();
  G.forEach(([i, a], x) => { for (let y = x + 1; y < G.length; y++) { const [j, b] = G[y]; if (!used.has(j) && NEG.test(L[i]) === NEG.test(L[j]) && same(a, b) >= .68 && !out.some(f => f.id === 'conflict' && f.lines.includes(i) && f.lines.includes(j))) { used.add(j); add('dup', [i, j], { fix: 'del' }); } } });
  body.forEach(o => { const w = VAGUE.find(v => o.t.toLowerCase().includes(v)); if (w) add('vague', [o.i], { title: `모호한 표현: “${w}”`, fix: 'edit' }); });
  info.filter(o => !o.code).forEach(o => { const t = o.t.replace(/`[^`]*`/g, x => ' '.repeat(x.length)); for (const [re, to] of TYPO) { const m = t.match(re); if (m) { const good = m[0].replace(re, to); add('typo', [o.i], { title: `“${m[0]}” → “${good}”`, fix: 'word', word: [m[0], good] }); break; } } });
  info.forEach((o, k) => { if (!o.head) return; const n = info.slice(k + 1).find(v => !v.blank), d = (s: string) => s.match(/^#+/)![0].length; if (!n || (n.head && d(n.t) <= d(o.t))) add('empty', [o.i], { fix: 'del' }); });
  if (kind === 'rule' && text.trim() && !/(test|테스트|build|빌드|lint|린트)[^\n]*`|`[^`\n]*(test|build|lint)/i.test(text)) add('cmd', [], { fix: 'append' });
  const rank: Record<Level, number> = { must: 0, look: 1, note: 2 };
  return out.sort((a, b) => rank[a.level] - rank[b.level] || (a.lines[0] ?? 1e9) - (b.lines[0] ?? 1e9));
}
export const mask = (t: string) => SECRET.reduce((s, [n, re]) => s.replace(new RegExp(re.source, 'gi'), m => n === '비밀번호' ? m.split(/[:=]/)[0] + '= [환경 변수로 관리]' : '[환경 변수로 관리]'), t);
export const TOOLS: Tool[] = [
  { id: 'agents', name: 'Codex 등 공통', path: 'AGENTS.md', tip: '저장소 맨 위에 둡니다. 여러 도구가 함께 읽는 기본 파일입니다.' },
  { id: 'claude', name: 'Claude Code', path: 'CLAUDE.md', tip: '저장소 맨 위에 둡니다.' },
  { id: 'cursor', name: 'Cursor', path: '.cursor/rules/main.mdc', tip: '.cursor/rules 폴더에 둡니다.' },
  { id: 'copilot', name: 'GitHub Copilot', path: '.github/copilot-instructions.md', tip: '.github 폴더에 둡니다.' },
  { id: 'gemini', name: 'Gemini CLI', path: 'GEMINI.md', tip: '저장소 맨 위에 둡니다.' }];
export function convert(text: string, ids: string[]): (Tool & { body: string })[] {
  const t = text.trim() + '\n';
  return TOOLS.filter(x => ids.includes(x.id) && !(x.id === 'cursor' && ids.includes('agents'))).map(x => {
    let body = t, tip = x.tip;
    if (x.id === 'claude' && ids.includes('agents')) { body = '@AGENTS.md\n'; tip = '한 줄로 AGENTS.md를 불러옵니다. 앞으로 AGENTS.md만 고치면 됩니다.'; }
    if (x.id === 'cursor') body = '---\ndescription: 프로젝트 공통 규칙\nalwaysApply: true\n---\n\n' + t;
    return { ...x, body, tip };
  });
}

export const HINT: Record<RuleId, string> = { secret: '키, 토큰, 비밀번호, 내부 주소', conflict: 'pnpm과 npm처럼 어긋난 지시', size: '200줄 또는 32KiB 초과', dup: '두 번 적힌 같은 내용', vague: '“적절히”, “깔끔하게” 같은 말', empty: '아래가 빈 제목', cmd: '테스트, 빌드 명령이 없음', typo: '“됬다”, “몇일” 같은 말', skill: 'SKILL.md의 이름과 설명' };

/* 버튼 한 번으로 고치는 방법. 결과 화면과 편집기가 함께 쓴다 */
export function fixes(text: string, f: Finding): { name: string; msg: string; text: string }[] {
  const L = text.split('\n'), i = f.lines[0], last = f.lines.at(-1) ?? 0;
  const cut = (a: number[]) => L.filter((_, j) => !a.includes(j)).join('\n'), put = (t: string) => L.map((x, j) => j === i ? t : x).join('\n');
  if (f.kinds) return f.kinds.map(k => ({ name: `${k.k}만 남기기`, msg: `${k.k}만 남겼습니다`, text: cut(f.kinds!.filter(x => x.k !== k.k).flatMap(x => x.lines)) }));
  if (f.fix === 'mask') return [{ name: '값 지우기', msg: '값을 지웠습니다', text: put(mask(L[i])) }];
  if (f.fix === 'del') return [{ name: `${last + 1}번 줄 지우기`, msg: `${last + 1}번 줄을 지웠습니다`, text: cut([last]) }];
  if (f.fix === 'word') return [{ name: `“${f.word![1]}”로 바꾸기`, msg: '맞춤법을 고쳤습니다', text: put(L[i].split('`').map((x, j) => j % 2 ? x : x.replaceAll(f.word![0], f.word![1])).join('`')) }];
  if (f.fix === 'name') { const n = slug(front(text)?.name ?? ''); return [{ name: `“${n}”로 바꾸기`, msg: '이름을 바꿨습니다', text: setFront(text, 'name', n) }]; }
  return [];
}
/* 스킬은 도구마다 두는 폴더만 다르고 내용은 같다 */
export const SKILL_DIRS: [string, string][] = [['Claude Code', '.claude/skills'], ['Codex 등 공통', '.agents/skills']];
