const LINE = {
 drawer: '<rect x="4" y="3.500" width="16" height="17" rx="3.500"/><path d="M8 8.500h8M8 12h8M8 15.500h5"/>', check: '<rect x="4.500" y="4.500" width="15" height="16" rx="3.500"/><path d="M9 3v3M15 3v3M8.800 13.200l2.300 2.300 4.200-4.600"/>',
 convert: '<path d="M4 8.500h15l-4-4M20 15.500H5l4 4"/>', setup: '<path d="M12 2.800l8 4.600v9.200l-8 4.600-8-4.600V7.400z"/><circle cx="12" cy="12" r="3"/>',
 up: '<path d="M12 16V4M7 9l5-5 5 5M5 15v3.500a1.500 1.500 0 0 0 1.500 1.500h11a1.500 1.500 0 0 0 1.500-1.500V15"/>', paste: '<rect x="5" y="5" width="14" height="16" rx="2.500"/><path d="M9 5V3.500h6V5M9 11h6M9 15h4"/>',
 back: '<path d="M15 4l-8 8 8 8"/>', plus: '<path d="M12 4v16M4 12h16"/>', next: '<path d="M9 5l7 7-7 7"/>', down: '<path d="M6 9l6 6 6-6"/>',
 undo: '<path d="M9 6L4.500 10.500 9 15M5 10.500h9a5 5 0 0 1 0 10h-3"/>', redo: '<path d="M15 6l4.500 4.500L15 15M19 10.500h-9a5 5 0 0 0 0 10h3"/>', head: '<path d="M6 5v14M18 5v14M6 12h12"/>', bold: '<path d="M7 5h6a3.500 3.500 0 0 1 0 7H7zM7 12h7a3.500 3.500 0 0 1 0 7H7z"/>', list: '<path d="M9.500 6.500H20M9.500 12H20M9.500 17.500H20M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01"/>', code: '<path d="M8.500 7L3.500 12l5 5M15.500 7l5 5-5 5"/>', link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
 star: '<path d="M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z"/>', file: '<path d="M6 3h8l5 5v13H6zM14 3v5h5"/>' } as const;
const FILL = {
 secret: '<path d="M8 11a5 5 0 1 1 4.600 5H12l-1.500 1.500H9V19H7.500v1.500H4V17l4.300-4.300A5 5 0 0 1 8 11zm6-2.500a1.400 1.400 0 1 0 0 .01z"/>', conflict: '<path d="M11 21v-7L5.500 8.500V11h-2V4h7v2H7l5 5 5-5h-3.500V4h7v7h-2V8.500L13 14v7z"/>',
 size: '<path d="M5 3h14v3.500H5zM5 8.500h14V12H5zM5 14h14v3H5zM5 19h8v2H5z"/>', dup: '<path d="M8 3h11a2 2 0 0 1 2 2v11h-3V8a2 2 0 0 0-2-2H8zM5 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z"/>',
 vague: '<path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-6l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm3 5.200v2.300h2.300V9.200zm3.900 0v2.300h2.300V9.200zm3.900 0v2.300H17V9.200z"/>', empty: '<path d="M4 4h16v5H4zM4 11h2.500v2H4zM4 15h2.500v2H4zM9 11h11v2H9zM9 15h7v2H9z" fill-rule="evenodd"/>',
 cmd: '<path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm2 4v2l2.500 2L6 14v2l5-3.200v-1.600zm6 6.500V16h6v-1.500z" fill-rule="evenodd"/>', typo: '<path d="M3 17L7.500 5h2L14 17h-2.300l-1-2.800H6.300l-1 2.800zM7 12.200h3L8.500 8zM13.500 19.500l1.500-1.500 2 2 4-4.200 1.500 1.500-5.500 5.700z" fill-rule="evenodd"/>', skill: '<path d="M4 20l1-4.500L15.500 5l3.500 3.500L8.500 19zM17 3.500l1-1a1.500 1.500 0 0 1 2 0L21.500 4a1.500 1.500 0 0 1 0 2l-1 1z"/>', doc: '<path d="M7 2h7l6 6v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm2 9v1.800h7V11zm0 4v1.800h7V15z" fill-rule="evenodd"/>' } as const;
export type LineIcon = keyof typeof LINE;
export type FillIcon = keyof typeof FILL;
/* 아이콘 글자는 이 파일에 적힌 고정값이라 안전하다 */
export const Line = ({ i }: { i: LineIcon }) => <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: LINE[i] }} />;
export const Fill = ({ i }: { i: FillIcon }) => <svg className="fill" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: FILL[i] }} />;
export const Tile = ({ i, c }: { i: FillIcon; c: string }) => <span className={`tile ${c}`}><Fill i={i} /></span>;
