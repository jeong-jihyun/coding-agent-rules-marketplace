/* 편집기 콘솔의 '실행'. 점검에 문법 검사를 더해 줄과 칸 순서로 돌려준다 */
import { parseAllDocuments } from 'yaml';
import { check, RULES, type Finding, type Level, type Off } from './core';
import { front, type Kind } from './front';
export type Msg = { line: number; col: number; level: Level; code: string; msg: string; why: string };
/* 닫히지 않은 코드 칸과, 칸 안의 깨진 JSON·YAML */
function syntax(text: string): Msg[] {
  const L = text.split('\n'), out: Msg[] = []; let open: { i: number; mark: string; lang: string } | null = null;
  for (let i = 0; i < L.length; i++) {
    const m = L[i].match(/^\s*(?:[-*+]\s+|\d+[.)]\s+|>\s*)?(`{3,}|~{3,})\s*([\w-]*)(.*)$/); if (!m) continue;
    if (!open) { if (m[1][0] === '`' && m[3].includes('`')) continue; open = { i, mark: m[1], lang: m[2].toLowerCase() }; continue; }
    if (m[1][0] !== open.mark[0] || m[1].length < open.mark.length || m[2] || m[3].trim()) continue;
    const body = L.slice(open.i + 1, i), a = open.i + 1; let e: { line: number; col: number; msg: string } | null = null;
    if (body.join('').trim() && !/\.\.\.|…|\{\{|<[a-z가-힣_-]+>/i.test(body.join('\n'))) {
      if (open.lang === 'json') { try { JSON.parse(body.join('\n')); } catch (x) { e = where(x as Error, body); } }
      else if (open.lang === 'yaml' || open.lang === 'yml') { const x = parseAllDocuments(body.join('\n')).flatMap(d => 'errors' in d ? d.errors : [])[0]; if (x) e = { line: (x.linePos?.[0].line ?? 1) - 1, col: x.linePos?.[0].col ?? 1, msg: 'YAML' }; }
    }
    if (e) out.push({ line: Math.min(a + e.line, i - 1), col: e.col, level: 'look', code: '문법', msg: `코드 칸의 ${e.msg} 문법이 맞지 않아요`, why: '그대로 복사해 쓰면 오류가 납니다. 쉼표, 따옴표, 괄호, 들여쓰기를 확인하세요.' });
    open = null;
  }
  if (open) out.push({ line: open.i, col: L[open.i].search(/[`~]/) + 1, level: 'must', code: '문법', msg: '코드 칸이 닫히지 않았어요', why: `여기서부터 끝까지 모두 코드로 읽힙니다. 끝나는 곳에 ${open.mark}를 넣으세요.` });
  return out;
}
/* 브라우저마다 오류 글이 달라, 자리를 알 수 없으면 yaml로 한 번 더 찾는다(JSON은 YAML의 한 갈래다) */
function where(x: Error, body: string[]) {
  const p = x.message.match(/position (\d+)/), lc = x.message.match(/line (\d+) column (\d+)/);
  if (lc) return { line: Number(lc[1]) - 1, col: Number(lc[2]), msg: 'JSON' };
  if (p) { const b = body.join('\n').slice(0, Number(p[1])).split('\n'); return { line: b.length - 1, col: b.at(-1)!.length + 1, msg: 'JSON' }; }
  const y = parseAllDocuments(body.join('\n')).flatMap(d => 'errors' in d ? d.errors : [])[0]; return { line: (y?.linePos?.[0].line ?? 1) - 1, col: y?.linePos?.[0].col ?? 1, msg: 'JSON' };
}
/* 규칙 파일 머리글. globs의 별표는 Cursor가 따옴표 없이 쓰는 모양이라 오류로 보지 않는다 */
function header(text: string, kind: Kind): Msg[] {
  if (kind === 'skill') return []; const f = front(text); if (!f?.error) return [];
  const e = parseAllDocuments(f.raw.replace(/^(globs:[ \t]*)(.+)$/m, (_, a: string, b: string) => a + JSON.stringify(b))).flatMap(d => 'errors' in d ? d.errors : [])[0];
  return e ? [{ line: e.linePos?.[0].line ?? 1, col: e.linePos?.[0].col ?? 1, level: 'must', code: '머리글', msg: '맨 위 머리글을 읽을 수 없어요', why: '이름: 값 모양인지, 따옴표와 들여쓰기가 맞는지 확인하세요.' }] : [];
}
const fromFinding = (f: Finding, L: string[]): Msg[] => (f.lines.length ? f.lines : [L.length - 1]).map((i, n) => ({ line: i, col: Math.max((L[i] ?? '').search(/[^\s\-*+#>]/), 0) + 1, level: f.level, code: RULES[f.id][0], msg: f.title + (n ? ' (같은 문제)' : ''), why: f.why }));
export function compile(text: string, off: Off, kind: Kind, skip: string[] = []): Msg[] {
  if (!text.trim()) return []; const L = text.split('\n');
  return [...syntax(text), ...header(text, kind), ...check(text, off, kind).filter(f => !skip.includes(f.key)).flatMap(f => fromFinding(f, L))].sort((a, b) => a.line - b.line || a.col - b.col);
}
