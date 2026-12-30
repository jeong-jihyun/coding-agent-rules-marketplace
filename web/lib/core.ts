/* 점검과 변환 계산. AI를 쓰지 않고 정해진 기준으로만 판단한다. 화면과 시험이 함께 쓴다. */
import { front, slug, setFront, type Kind } from './front';
export type Level = 'must' | 'look' | 'note';
export type RuleId = 'secret' | 'conflict' | 'size' | 'dup' | 'vague' | 'empty' | 'cmd' | 'typo' | 'skill' | 'ban';
/* 점검 기준. 끈 것과, 직접 정한 줄 수(max), 더한 모호한 말(more), 뺀 모호한 말(less), 쓰지 않을 말(no) */
export type Off = Partial<Record<RuleId, boolean>> & { max?: number; more?: string[]; less?: string[]; no?: string[] };
export const MAX_LINES = 200;
export type Fix = 'mask' | 'pick' | 'del' | 'edit' | 'append' | 'word' | 'name' | 'open';
export type Finding = { key: string; id: RuleId; title: string; level: Level; why: string; lines: number[]; fix?: Fix; kinds?: { k: string; lines: number[] }[]; word?: [string, string] };

const NEG = /(말 ?것|마세요|말아|마라|금지|않는다|않습니다|않기|안 된다|안 됩니다|\bdon't\b|\bdo not\b|\bnever\b|\bavoid\b|\bmust not\b)/i;
/* 확인할 수 없는 말. 코드나 예를 함께 적은 줄은 이미 구체적이므로 넘어간다 */
const VAGUE: [string, RegExp][] = [['적절히', /적절(히|하게|한)/], ['깔끔하게', /깔끔(하게|한)/], ['가능하면', /(?<!불)가능하면/], ['가급적', /가급적/], ['되도록', /(?<![이가] )(?<=^|[\s,])되도록(?=\s)/], ['최대한', /최대한/], ['좋은 코드', /좋은 코드/], ['알아서', /알아서/], ['잘 처리', /잘 (처리|작성|정리|관리)/],
  ['clean code', /\bclean(, \w+,?)?( and \w+)? code\b/i], ['follow best practices', /\b(follow|use|apply)( the)?( \w+)? best practices\b/i], ['properly', /\b(properly|appropriately|as appropriate|when appropriate)\b/i], ['if possible', /\bif possible\b/i], ['be careful', /\bbe (helpful|careful|accurate|concise)\b/i]];
export const VAGUE_WORDS = VAGUE.map(v => v[0]);
/* 직접 정한 말. 영어는 낱말 단위로, 한국어는 조사가 붙어도 찾는다 */
const own = (w: string) => new RegExp((/^\w/.test(w) ? '(?<![A-Za-z0-9_])' : '') + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+') + (/\w$/.test(w) ? '(?![A-Za-z0-9_])' : ''), 'i');
const HOLD = /^['"]?(my|your|test|example|sample|change|password|passwd|secret|token|dummy|fake|x{3}|\*|\.{3}|todo|process\.|os\.|env)/i;
const SECRET: [string, RegExp][] = [
  ['API 키', /\b(sk|pk|rk)[-_](?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{16,}/], ['GitHub 토큰', /\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/],
  ['AWS 키', /\bAKIA[0-9A-Z]{16}\b/], ['구글 키', /\bAIza[A-Za-z0-9_-]{35}/], ['슬랙 토큰', /\bxox[abeoprs]-[A-Za-z0-9-]{10,}/], ['로그인 토큰', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]*/],
  ['개인 키', /-----BEGIN [A-Z ]*PRIVATE KEY-----/], ['접속 비밀번호', /\b[a-z][a-z0-9+]*:\/\/[^\s:/@]+:[^\s@/]{3,}@/i],
  ['비밀번호', /(password|passwd|비밀번호|암호|secret|token|api[-_ ]?key)\s*[:=]\s*['"]?(?=[^\s`'"<\[{$()가-힣]*\d)[^\s`'"<\[{$()가-힣]{6,}/i],
  ['내부 주소', /\b(10\.\d{1,3}|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}(:\d+)?\b/]];
export const hasSecret = (t: string) => t.split('\n').some(x => !!secretIn(x));
const secretIn = (t: string) => SECRET.find(([n, re]) => { const m = t.match(re); if (!m) return false; if (n === '비밀번호') return !HOLD.test(m[0].replace(/^[^:=]*[:=]\s*/, '')); return n !== '접속 비밀번호' || !HOLD.test(m[0].split(':').at(-1)!); })?.[0];
/* 이름만 나온 줄(npm 패키지 등)은 빼고, 그 도구로 실행하거나 쓰라고 한 줄만 본다 */
const pm = (x: string) => new RegExp(`\\b${x}\\s+(install|i|ci|add|remove|run|test|exec|dlx|build|dev|start|lint)\\b|\\b(use|using|prefer|with)\\s+[\`*]*${x}\\b(?![\`*]*\\s+(packages?|modules?|registry|scripts?|workspaces?))|\\b${x}[\`*]*\\s?(으로|로|을|를|만)(?=\\s)`, 'i');
const LANG = /python|파이썬|java|자바|\bgo\b|rust|\bjs\b|\bts\b|yaml|html|css|sql|kotlin|\.\w{2,4}\b/i;
/* [이름, 이 줄이 볼 만한 줄인가, 고를 수 있는 것들] */
const GROUPS: [string, (t: string) => boolean, [string, RegExp][]][] = [
  ['패키지 도구', t => !/(-g|--global)\b|publish|registry|배포|게시|레지스트리|\bcd\s|\bor\b|또는|이나 /i.test(t), ['pnpm', 'npm', 'yarn', 'bun'].map(x => [x, pm(x)])],
  ['들여쓰기', t => /들여쓰|indent/i.test(t) && !LANG.test(t), [['공백 2칸',/(공백|스페이스|space)s?\s*2|2\s*(칸|spaces?)|two spaces/i],['공백 4칸',/(공백|스페이스|space)s?\s*4|4\s*(칸|spaces?)|four spaces/i],['탭',/탭|\btabs?\b/i]]],
  ['따옴표', t => !LANG.test(t) && !/otherwise|그 외|나머지|경우|때는/i.test(t), [['작은따옴표',/작은 ?따옴표|single quotes?/i],['큰따옴표',/큰 ?따옴표|double quotes?/i]]],
  ...(['주석', '커밋', '답변'] as const).map((w, i): [string, (t: string) => boolean, [string, RegExp][]] => [w + ' 언어', t => [/주석|\bcomments?\b/i, /커밋|\bcommit/i, /답변|응답|대답|\b(respond|reply|answer)\b/i][i].test(t), [['한국어', /한국어|한글|\bin korean\b/i], ['영어', /영어|영문|\bin english\b/i]]])];
/* 뜻이 하나로 정해지는 틀린 말만 둔다 */
const TYPO: [RegExp, string][] = [[/됬/,'됐'],[/되요/,'돼요'],[/되서/,'돼서'],[/않된/,'안 된'],[/않되/,'안 되'],[/몇일/,'며칠'],[/(?<!지)금새/,'금세'],[/역활/,'역할'],[/할께/,'할게'],[/왠만/,'웬만'],[/웬지/,'왠지'],[/오랫만/,'오랜만'],[/있슴/,'있음'],[/없슴/,'없음'],[/어의없/,'어이없'],[/일일히/,'일일이'],[/깨끗히/,'깨끗이'],[/희안/,'희한'],[/설겆이/,'설거지'],[/([할될쓸볼갈올을])수 ?(있|없)/,'$1 수 $2']];
export const RULES: Record<RuleId, [string, Level, string]> = {
  secret:['비밀 정보','must','규칙 파일은 저장소에 함께 올라갑니다. 값은 지우고 이름만 남기세요.'],
  conflict:['서로 다른 지시','must','두 지시가 다르면 AI가 아무 쪽이나 고를 수 있습니다. 고르지 않은 쪽의 줄은 지워집니다.'],
  size:['너무 긴 파일','look',''],
  dup:['거의 같은 문장','look','같은 말이 두 번 있으면 읽는 양만 늘어납니다.'],
  vague:['모호한 표현','look','확인할 수 있는 말로 바꾸면 더 잘 지켜집니다.'],
  empty:['내용 없는 제목','note','아래에 규칙이 없습니다. 채우거나 지우세요.'],
  cmd:['실행 방법 없음','note','테스트나 빌드 명령을 적어 두면 AI가 스스로 확인할 수 있습니다.'],
  typo:['맞춤법','note','자주 틀리는 말입니다.'],
  skill:['스킬 머리글','must',''],
  ban:['쓰지 않을 말','look','설정에서 쓰지 않기로 정한 말입니다.']};
const norm = (s: string) => s.toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
const STOP = new Set('a an the to of in on for and or is are be with when it this that you your as at by from 것 수 때 등 및 한다 합니다 하세요 반드시 항상 꼭 말 않는다 않습니다 금지 not do dont never avoid always must should'.split(' '));
/* 문장을 낱말로 나눈다. 조사와 어미를 떼고, 경로·명령·숫자는 따로 모은다 */
function words(t: string) {
  const w = new Set<string>(), code = new Set<string>();
  for (const x of t.toLowerCase().replace(/don't/g, 'dont').match(/[a-z0-9_./$@:#<>=-]+|[가-힣]+/g) ?? []) {
    if (/[가-힣]/.test(x)) { const k = x.replace(/(합니다|한다|하세요|하기|하지|할|해야|된다|됩니다)$/, '').replace(/(에서는|에서|으로|에게|은|는|이|가|을|를|에|의|로|와|과|도|만|지)$/, m => x.length > m.length + 1 ? '' : m); if (k && !STOP.has(k)) w.add(k); continue; }
    const k = x.replace(/^[.:#<>=-]+|[.:#<>=-]+$/g, ''); if (!k || STOP.has(k)) continue;
    if (/[\d_/$@=]|\w[.:]\w/.test(k)) code.add(k); w.add(k);
  }
  (t.match(/`[^`]+`/g) ?? []).forEach(x => code.add(x.slice(1, -1).toLowerCase())); return { w, code };
}
const alike = (a: ReturnType<typeof words>, b: ReturnType<typeof words>) => { if (a.code.size !== b.code.size || [...a.code].some(x => !b.code.has(x))) return 0; let k = 0; a.w.forEach(x => b.w.has(x) && k++); return 2 * k / (a.w.size + b.w.size); };
export const lineCount = (t: string) => t.replace(/\n+$/, '').split('\n').length;
export function check(text: string, off: Off = {}, kind: Kind = 'rule'): Finding[] {
  const L = text.split('\n'), N = lineCount(text), out: Finding[] = []; let fence = false; const fm = front(text), top = fm?.end ?? 0, seen: Record<string, number> = {};
  const info = L.map((t, i) => { const m = /^\s*(```|~~~)/.test(t); if (m) fence = !fence; return { i, t, code: fence || m || i < top, head: !fence && !m && i >= top && /^#{1,6}\s/.test(t), blank: !t.trim() }; });
  const add = (id: RuleId, lines: number[], extra: Partial<Finding> = {}) => { if (!off[id]) { const [title, level, why] = RULES[id]; const k = id + ':' + (lines.length ? '' : extra.title ?? '') + lines.map(n => norm(L[n] || '')).join('|'), c = seen[k] = (seen[k] ?? 0) + 1; out.push({ key: k + (c > 1 ? '#' + c : ''), id, title, level, why, lines, ...extra }); } };
  info.forEach(o => { const n = secretIn(o.t); if (n) add('secret', [o.i], { title: n + '로 보이는 값', fix: 'mask', ...(n === '내부 주소' && { level: 'look' as Level }) }); });
  const body = info.filter(o => !o.code && !o.head && !o.blank);
  for (const [name, fit, opts] of GROUPS) {
    const found: [number, string][] = []; info.filter(o => !o.head && !o.blank && o.i >= top && !NEG.test(o.t) && fit(o.t)).forEach(o => { const h = opts.filter(([, re]) => re.test(o.t)); if (h.length === 1) found.push([o.i, h[0][0]]); });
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
    if (N > 500) bad([], `${N}줄로 너무 길어요`, '공식 기준은 500줄 미만을 권합니다. 자세한 내용은 다른 파일로 나누세요.', 'open', 'look');
  }
  const max = off.max ?? MAX_LINES;
  if (kind === 'rule' && N > max) add('size', [], { title: `${N}줄로 너무 길어요`, why: max === MAX_LINES ? 'Claude Code 공식 문서는 200줄 이하를 권합니다. 길수록 덜 지켜집니다.' : `설정에서 정한 ${max}줄을 넘었습니다. 길수록 덜 지켜집니다.` });
  const bytes = new TextEncoder().encode(text).length;
  if (kind === 'rule' && bytes > 32768) add('size', [], { title: 'Codex가 뒷부분을 읽지 못할 수 있어요', level: 'must', why: 'Codex는 기본으로 규칙 파일을 합쳐 32KiB까지만 읽습니다.' });
  /* 표, 주석, 짧은 줄은 비교하지 않는다. 경로나 명령이 다르면 다른 지시다 */
  const G = body.filter(o => !/^\s*(\||<!--)/.test(o.t)).slice(0, 1500).map(o => ({ i: o.i, neg: NEG.test(o.t), ...words(o.t) })).filter(o => o.w.size >= 3), used = new Set<number>();
  G.forEach((a, x) => { for (let y = x + 1; y < G.length; y++) { const b = G[y]; if (used.has(b.i) || Math.min(a.w.size, b.w.size) / Math.max(a.w.size, b.w.size) < .55 || alike(a, b) < .75 || out.some(f => f.id === 'conflict' && f.lines.includes(a.i) && f.lines.includes(b.i))) continue; used.add(b.i);
    if (a.neg === b.neg) add('dup', [a.i, b.i], { fix: 'del' });
    else add('conflict', [a.i, b.i], { title: '하라는 말과 하지 말라는 말이 함께 있어요', fix: 'pick', kinds: [a, b].map(v => ({ k: `${v.i + 1}번 줄`, lines: [v.i] })) }); } });
  const more = (off.more ?? []).map(own), ban = (off.no ?? []).map(w => [w, own(w)] as const), less = off.less ?? [], vague = VAGUE.filter(v => !less.includes(v[0])).map(v => v[1]);
  if (ban.length) info.forEach(o => ban.forEach(([w, re]) => { if (re.test(o.t)) add('ban', [o.i], { title: `쓰지 않을 말: “${w}”`, fix: 'edit' }); }));
  body.forEach(o => { const w = more.map(v => o.t.match(v)?.[0]).find(Boolean); if (w) return add('vague', [o.i], { title: `모호한 표현: “${w}”`, fix: 'edit' }); if (o.t.length > 160 || /`|\(|예:|e\.g\.|: /.test(o.t.replace(/^\s*[-*+]\s+\*\*[^*]+\*\*:?/, ''))) return; const x = vague.map(v => o.t.match(v)?.[0].trim()).find(Boolean); if (x) add('vague', [o.i], { title: `모호한 표현: “${x}”`, fix: 'edit' }); });
  info.filter(o => !o.code).forEach(o => { const t = o.t.replace(/`[^`]*`/g, x => ' '.repeat(x.length)); for (const [re, to] of TYPO) { const m = t.match(re); if (m) { const good = m[0].replace(re, to); add('typo', [o.i], { title: `“${m[0]}” → “${good}”`, fix: 'word', word: [m[0], good] }); break; } } });
  info.forEach((o, k) => { if (!o.head) return; const n = info.slice(k + 1).find(v => !v.blank), d = (s: string) => s.match(/^#+/)![0].length; if (!n || (n.head && d(n.t) <= d(o.t))) add('empty', [o.i], { fix: 'del' }); });
  if (kind === 'rule' && text.trim() && !/(test|테스트|build|빌드|lint|린트)[^\n]*`|`[^`\n]*(test|build|lint)|`(npx tsc|tsc|npx|psql|make|pytest|ruff|cargo|npm run|pnpm run|yarn run)\s[^`\n]+`|^\s*\$?\s*(pnpm|npm|yarn|bun|npx|make|cargo|go|pytest|uv|dotnet|mvn|\.?\/?gradlew?)\b[^\n]*(test|build|lint|check|$)/im.test(text)) add('cmd', [], { fix: 'append' });
  const rank: Record<Level, number> = { must: 0, look: 1, note: 2 };
  return out.sort((a, b) => rank[a.level] - rank[b.level] || (a.lines[0] ?? 1e9) - (b.lines[0] ?? 1e9));
}
export const mask = (t: string) => SECRET.reduce((s, [n, re]) => s.replace(new RegExp(re.source, 'gi'), m => n === '비밀번호' ? m.replace(/([:=]\s*).*/, '$1[환경 변수로 관리]') : n === '접속 비밀번호' ? m.replace(/:[^:@]*@$/, ':[환경 변수로 관리]@') : '[환경 변수로 관리]'), t);
export const HINT: Record<RuleId, string> = { secret: '키, 토큰, 비밀번호, 접속 주소', conflict: '도구, 들여쓰기, 따옴표, 언어, 하라와 하지 마라', size: '200줄 또는 32KiB 초과', dup: '두 번 적힌 같은 내용', vague: '“적절히”, “깔끔하게” 같은 말', empty: '아래가 빈 제목', cmd: '테스트, 빌드 명령이 없음', typo: '“됬다”, “몇일” 같은 말', skill: 'SKILL.md의 이름과 설명', ban: '옛 이름처럼 직접 정한 말' };
export const hint = (k: RuleId, off: Off) => k === 'size' ? `${off.max ?? MAX_LINES}줄 또는 32KiB 초과` : k === 'ban' ? off.no?.length ? `직접 정한 말 ${off.no.length}개` : '아직 정한 말이 없어요' : k === 'vague' && off.more?.length ? `기본 말과 직접 더한 말 ${off.more.length}개` : HINT[k];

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

/* 고를 필요 없이 한 가지로만 고칠 수 있는 문제 */
export const auto = (text: string, F: Finding[]) => F.filter(f => f.id !== 'conflict' && fixes(text, f).length === 1);
/* 고른 문제를 차례로 고친다. 줄이 지워지면 번호가 바뀌므로 고칠 때마다 다시 찾는다. 똑같은 줄은 뒤에서부터 지운다 */
export function fixAll(text: string, keys: string[], off: Off = {}, kind: Kind = 'rule'): string {
  const left = new Set(keys); let t = text;
  while (left.size) { const f = check(t, off, kind).reverse().find(x => left.has(x.key)); if (!f) break; left.delete(f.key); t = fixes(t, f)[0]?.text ?? t; }
  return t;
}
