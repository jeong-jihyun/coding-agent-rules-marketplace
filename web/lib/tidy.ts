import { front } from './front';
/* 마크다운 모양만 맞춘다. 문장, 코드 블록, 머리글은 건드리지 않는다 */
export function tidy(text: string): string {
  const f = front(text), top = f ? text.slice(0, text.length - f.body.length).trimEnd() + '\n\n' : '', out: string[] = [], levels: [number, number][] = [];
  let fence = '', list = false, first = true;
  for (const raw of (f ? f.body : text).split('\n')) {
    const m = raw.match(/^\s*(`{3,}|~{3,})/);
    if (fence) { out.push(raw); if (m && m[1][0] === fence[0] && m[1].length >= fence.length && !raw.trim().slice(m[1].length)) fence = ''; continue; }
    if (m) { fence = m[1]; out.push(raw); first = false; continue; }
    let t = raw.replace(/[ \t]+$/, s => /\S/.test(raw) && s.startsWith('  ') ? '  ' : '');
    if (!t) { if (out.length && out.at(-1) !== '') out.push(''); continue; }
    const deep = /^( {4,}|\t)/.test(t);
    if (!deep) list = /^\s*([-*+]|\d+[.)])\s/.test(t) || (list && /^\s/.test(t));
    if (!/^\s*([-*_])(\s*\1){2,}\s*$/.test(t) && (!deep || list)) t = t.replace(/^(\s*)[*+](\s+)(?=\S)/, '$1-$2');
    if (first || /^##/.test(t)) t = t.replace(/^(#{1,6})(?=[^#\s!])/, '$1 ');
    const h = t.match(/^(#{1,6})(\s+.*)$/);
    if (h) {
      const l = h[1].length; while (levels.length && levels.at(-1)![0] >= l) levels.pop();
      const n = levels.length ? levels.at(-1)![1] + 1 : l; levels.push([l, n]); t = '#'.repeat(n) + ' ' + h[2].trim();
      if (out.length && out.at(-1) !== '') out.push('');
    }
    out.push(t); first = false;
  }
  while (out.at(-1) === '') out.pop();
  return top + out.map((t, i) => t.endsWith('  ') && !fence && !out[i + 1] ? t.trimEnd() : t).join('\n') + (out.length ? '\n' : '');
}
