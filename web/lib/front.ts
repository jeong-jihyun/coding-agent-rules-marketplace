/* 파일 맨 위 --- 사이의 머리글(YAML)을 읽고 고친다 */
import { parseDocument, stringify, YAMLMap } from 'yaml';
export type Kind = 'rule' | 'skill';
export type Front = { raw: string; body: string; end: number; error: boolean; name: string; description: string; at: (k: string) => number };
export function front(text: string): Front | null {
  const m = text.match(/^---[ \t]*\n([\s\S]*?)(?:^|\n)---[ \t]*(?:\n|$)/); if (!m) return null;
  const raw = m[1], d = parseDocument(raw), rows = raw.split('\n'), map = d.contents instanceof YAMLMap;
  const error = d.errors.length > 0 || (!!raw.trim() && !map);
  const val = (k: string) => { if (!error) { const v = map ? d.get(k) : ''; return v == null ? '' : String(v).trimStart(); } return (rows.find(r => r.startsWith(k + ':')) ?? '').slice(k.length + 1).trim(); };
  return { raw, body: text.slice(m[0].length), end: m[0].replace(/\n$/, '').split('\n').length, error, name: val('name'), description: val('description'), at: k => { const i = rows.findIndex(r => r.startsWith(k + ':')); return i < 0 ? 0 : i + 1; } };
}
/* 다른 줄과 설명글(#)은 그대로 두고 한 칸만 바꾼다 */
export function setFront(text: string, key: 'name' | 'description', value: string): string {
  const f = front(text), v = value.replace(/\n/g, ' ');
  if (!f) { const o = { name: '', description: '', [key]: v }; return `---\n${stringify(o, { lineWidth: 0 })}---\n\n${text.trimStart()}`; }
  let raw: string;
  if (f.error) { const line = stringify({ [key]: v }, { lineWidth: 0 }).trimEnd(), rows = f.raw.split('\n'), i = rows.findIndex(r => r.startsWith(key + ':')); if (i < 0) rows.unshift(line); else rows[i] = line; raw = rows.join('\n') + '\n'; }
  else { const d = parseDocument(f.raw); d.set(key, d.createNode(v)); raw = d.toString({ lineWidth: 0 }); }
  return `---\n${raw.replace(/\n*$/, '\n')}---\n${f.body}`;
}
export const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64).replace(/-+$/, '');
/* 파일 이름이나 머리글로 스킬인지 알아본다. Cursor 규칙(globs, alwaysApply)은 스킬이 아니다 */
export function kindOf(text: string, file = ''): Kind {
  if (/^skill\.md$/i.test(file)) return 'skill';
  const f = front(text); return f && /^name:/m.test(f.raw) && !/^(globs|alwaysApply):/m.test(f.raw) ? 'skill' : 'rule';
}
