/* 규칙 하나를 도구별 파일로 바꾼다. 형식 근거는 각 도구의 공식 문서(docs/인수인계.md) */
import { stringify } from 'yaml';
import { front, slug } from './front';
export type Tool = { id: string; name: string; path: string; tip: string };
export type Out = { id: string; path: string; tip: string; body: string };
export const TOOLS: Tool[] = [
  { id: 'agents', name: 'Codex 등 공통', path: 'AGENTS.md', tip: '저장소 맨 위에 둡니다. 여러 도구가 함께 읽는 기본 파일입니다.' },
  { id: 'claude', name: 'Claude Code', path: 'CLAUDE.md', tip: '저장소 맨 위에 둡니다.' },
  { id: 'cursor', name: 'Cursor', path: '.cursor/rules/main.mdc', tip: '.cursor/rules 폴더에 둡니다.' },
  { id: 'copilot', name: 'GitHub Copilot', path: '.github/copilot-instructions.md', tip: '.github 폴더에 둡니다.' },
  { id: 'gemini', name: 'Gemini CLI', path: 'GEMINI.md', tip: '저장소 맨 위에 둡니다.' }];

/* 쉼표나 줄바꿈으로 나눈 파일 모양. {a,b} 안의 쉼표는 나누지 않는다 */
export function parseGlobs(s: string): string[] {
  const out: string[] = []; let d = 0, x = '';
  for (const c of s + ',') { if (c === '{') d++; if (c === '}') d = Math.max(d - 1, 0); if ((c === ',' && !d) || c === '\n') { out.push(x); x = ''; } else x += c; }
  if (x) out.push(...x.replace(/,$/, '').split(','));
  return [...new Set(out.map(t => t.trim().replace(/^["']|["']$/g, '').replace(/\\/g, '/').replace(/^\.?\/+/, '')).filter(Boolean))];
}
/* 붙여넣은 글이 이미 특정 파일용이면(Cursor globs, Claude paths, Copilot applyTo) 그 범위를 읽는다 */
export function scopeOf(text: string): string {
  const f = front(text); if (!f) return '';
  const R = f.raw.split('\n'), i = R.findIndex(r => /^(globs|paths|applyTo):/.test(r)); if (i < 0) return '';
  const v = R[i].replace(/^\w+:\s*/, '').trim(), items: string[] = [];
  if (v) items.push(...parseGlobs(v.replace(/^\[|\]$/g, ''))); else for (let j = i + 1; /^\s*-\s+/.test(R[j] ?? ''); j++) items.push(...parseGlobs(R[j].replace(/^\s*-\s+/, '')));
  return items.filter(g => g !== '**' && g !== '**/*').join(', ');
}
/* 모든 모양이 함께 들어 있는 폴더. 없으면 빈 글 */
export function folderOf(globs: string[]): string {
  const P = globs.map(g => { const s = g.split('/'), i = s.findIndex(x => /[*?[\]{}!]/.test(x)); return s.slice(0, i < 0 ? s.length - 1 : i); }), out: string[] = [];
  for (let i = 0; P.length && P.every(p => p[i] && p[i] === P[0][i]); i++) out.push(P[0][i]); return out.join('/');
}
const head = (o: object, body: string) => `---\n${stringify(o, { lineWidth: 0 })}---\n\n${body}`;
export type Scope = { globs: string[]; stem: string };
export const stemOf = (text: string) => { const f = front(text); return slug((f?.body ?? text).match(/^#\s+(.+)$/m)?.[1] ?? '') || 'rules'; };

export function convert(text: string, ids: string[], scope: Scope = { globs: [], stem: 'rules' }): { out: Out[]; none: Tool[] } {
  const f = front(text), t = (f?.body ?? text).trim() + '\n', { globs, stem } = scope, on = TOOLS.filter(x => ids.includes(x.id)), agents = ids.includes('agents');
  const title = f?.description || t.match(/^#+\s+(.+)$/m)?.[1]?.trim() || '프로젝트 규칙';
  if (!globs.length) return { none: [], out: on.filter(x => !(x.id === 'cursor' && agents)).map(({ id, path, tip }) => {
    if (id === 'claude' && agents) return { id, path, body: '@AGENTS.md\n', tip: '한 줄로 AGENTS.md를 불러옵니다. 앞으로 AGENTS.md만 고치면 됩니다.' };
    if (id === 'gemini' && agents) return { id, path, body: '@./AGENTS.md\n', tip: '한 줄로 AGENTS.md를 불러옵니다. 앞으로 AGENTS.md만 고치면 됩니다.' };
    return { id, path, tip, body: id === 'cursor' ? head({ description: title, alwaysApply: true }, t) : t };
  }) };
  const dir = folderOf(globs), none: Tool[] = [], out: Out[] = [];
  for (const x of on) {
    if (x.id === 'agents' || x.id === 'gemini') { if (dir) out.push({ id: x.id, path: `${dir}/${x.path}`, body: t, tip: `${dir} 폴더 안을 다룰 때 읽습니다. 파일 종류까지는 나누지 못합니다.` }); else none.push(x); }
    else if (x.id === 'claude') out.push({ id: x.id, path: `.claude/rules/${stem}.md`, body: head({ paths: globs }, t), tip: '정한 파일을 다룰 때만 읽습니다.' });
    /* Cursor 문서는 globs를 따옴표 없이 쉼표로 적는다 */
    else if (x.id === 'cursor') out.push({ id: x.id, path: `.cursor/rules/${stem}.mdc`, body: `---\n${stringify({ description: title }, { lineWidth: 0 })}globs: ${globs.join(', ')}\nalwaysApply: false\n---\n\n${t}`, tip: '정한 파일을 다룰 때만 읽습니다.' });
    else out.push({ id: x.id, path: `.github/instructions/${stem}.instructions.md`, body: `---\napplyTo: ${JSON.stringify(globs.join(','))}\n---\n\n${t}`, tip: '정한 파일을 다룰 때만 읽습니다.' });
  }
  return { out, none };
}
/* 스킬은 도구마다 두는 폴더만 다르고 내용은 같다 */
export const SKILL_DIRS: [string, string][] = [['Claude Code', '.claude/skills'], ['Codex 등 공통', '.agents/skills']];
