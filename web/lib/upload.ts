/* 올린 파일에서 규칙 글을 꺼낸다. zip이면 풀어서 규칙 파일만 고른다 */
/* zip: 압축파일에서 나온 것. on: 처음부터 골라 둘지 */
export type Up = { name: string; text: string; zip?: boolean; on?: boolean };
const MAX = 1_000_000, MAX_ZIP = 30_000_000, MANY = 200;
/* 한국어 윈도우에서 만든 옛 파일(CP949)도 읽는다. 글이 아니면 null */
export function decode(b: Uint8Array): string | null {
  if (b.length >= 2 && ((b[0] === 0xff && b[1] === 0xfe) || (b[0] === 0xfe && b[1] === 0xff))) return new TextDecoder(b[0] === 0xff ? 'utf-16le' : 'utf-16be').decode(b);
  if (b.includes(0)) return null;
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { /* UTF-8이 아님 */ }
  try { return new TextDecoder('euc-kr', { fatal: true }).decode(b); } catch { return null; }
}
const JUNK = /(^|\/)(node_modules|\.git|__MACOSX|dist|build|\.next|vendor)\//, TEXT = /\.(md|mdc|markdown|txt)$|(^|\/)\.(cursorrules|windsurfrules|clinerules)$/i;
const RULE = /(^|\/)(agents|claude|gemini|skill|copilot-instructions)(\.local)?\.md$|\.mdc$|\.instructions\.md$|(^|\/)\.(claude|cursor|agents|github\/instructions)\/|rules$/i;
/* zip 안의 글 파일을 규칙 파일부터 보여 준다. 저장소를 통째로 묶었으면 README 같은 글은 골라 두지 않는다 */
export function choose(paths: string[]): { path: string; on: boolean }[] { const a = paths.filter(p => TEXT.test(p) && !JUNK.test(p)), r = a.filter(p => RULE.test(p)); return [...a.map(path => ({ path, on: !r.length || r.includes(path) }))].sort((x, y) => Number(y.on) - Number(x.on)); }
export async function readFiles(files: File[]): Promise<{ ok: Up[]; bad: string[] }> {
  const ok: Up[] = [], bad: string[] = [], add = (name: string, b: Uint8Array, more: Partial<Up> = {}) => { const t = b.length <= MAX ? decode(b) : null; if (t?.trim()) ok.push({ name, text: t.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), ...more }); else bad.push(name); };
  for (const f of files.slice(0, MANY)) {
    if (f.size > (/\.zip$/i.test(f.name) ? MAX_ZIP : MAX)) { bad.push(f.name); continue; }
    const b = new Uint8Array(await f.arrayBuffer());
    if (!(b[0] === 0x50 && b[1] === 0x4b && b[2] === 3)) { add(f.name, b); continue; }
    try {
      const { unzipSync } = await import('fflate'), names: string[] = []; unzipSync(b, { filter: x => { if (x.originalSize <= MAX) names.push(x.name); return false; } });
      const all = choose(names), want = new Map(all.slice(0, MANY).map(x => [x.path, x.on])); if (!want.size) { bad.push(f.name); continue; }
      bad.push(...all.slice(MANY).map(x => x.path));
      const got = unzipSync(b, { filter: x => want.has(x.name) && x.originalSize <= MAX }); for (const [n, on] of want) add(n, got[n], { zip: true, on });
    } catch { bad.push(f.name); }
  }
  return { ok, bad };
}
