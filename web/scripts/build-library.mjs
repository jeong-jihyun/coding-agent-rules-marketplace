// 기본 규칙 모음을 만든다: node scripts/build-library.mjs
// content/ko.md는 직접 쓴 것, content/public은 공개 저장소에서 가져온 것(PUBLIC에 적은 것만 넣는다)
import { readFileSync, writeFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../content/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const LEAD = ['lib-agent-basic', 'lib-nextjs', 'skill-debug', 'lib-order', 'lib-review', 'skill-meeting'];
const PUBLIC = {
  'csharp-ko.instructions.md': ['tech', 'C# 코드 작성 규칙'], 'swift-swiftui-swiftdata.instructions.md': ['tech', 'Swift·SwiftUI 규칙 (영문)'], 'godot-4-gdscript.instructions.md': ['tech', 'Godot 4 게임 규칙 (영문)'],
  'ansible.instructions.md': ['tech', 'Ansible 서버 설정 규칙 (영문)'], 'nodejs-javascript-vitest.instructions.md': ['tech', 'Node.js·Vitest 규칙 (영문)'], 'playwright-python.instructions.md': ['work', 'Playwright 화면 시험 규칙 (영문)'],
  'conventional-commit.skill.md': ['skill', '커밋 형식 맞추기 (영문)'], 'create-readme.skill.md': ['skill', 'README 만들기 (영문)'], 'create-architectural-decision-record.skill.md': ['skill', '설계 결정 기록 (영문)'], 'documentation-writer.skill.md': ['skill', '기술 문서 쓰기 (영문)'],
};
const own = read('ko.md').split(/^=== /m).slice(1).map(x => { const i = x.indexOf('\n'), [id, cat, name, globs] = x.slice(0, i).split('|').map(s => s.trim()); return { id, cat, name, globs, t: x.slice(i + 1).trimEnd() }; });
const pub = Object.entries(PUBLIC).map(([f, [cat, name]]) => {
  let t = read('public/' + f), globs = ''; const skill = f.endsWith('.skill.md'), base = f.replace(/\.(skill|instructions)\.md$/, '');
  if (!skill) { const m = t.match(/^---\n([\s\S]*?)\n---\n/); globs = m?.[1].match(/^applyTo:\s*['"]?(.*?)['"]?$/m)?.[1] ?? ''; if (globs === '**') globs = ''; t = t.slice(m?.[0].length ?? 0); }
  return { id: 'pub-' + base, cat, name, globs, t: t.trim(), src: `https://github.com/github/awesome-copilot/blob/main/${skill ? `skills/${base}/SKILL.md` : `instructions/${f}`}` };
});
const all = [...own, ...pub].sort((a, b) => (LEAD.indexOf(a.id) + 1 || 99) - (LEAD.indexOf(b.id) + 1 || 99));
writeFileSync(new URL('../lib/library.json', import.meta.url), JSON.stringify(all, null, 0) + '\n');
console.log(all.length, '개');
