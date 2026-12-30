'use client';
import { defaultKeymap, history, historyKeymap, redo, undo } from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { yamlFrontmatter } from '@codemirror/lang-yaml';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { setDiagnostics } from '@codemirror/lint';
import { Compartment, EditorSelection, EditorState } from '@codemirror/state';
import { drawSelection, EditorView, keymap, lineNumbers, placeholder } from '@codemirror/view';
import { tags as t } from '@lezer/highlight';
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { fixes, type Finding } from '@/lib/core';
import { change, get, say, set, type } from '@/lib/store';
import { tidy } from '@/lib/tidy';
import { Line, type LineIcon } from './icons';

export type EditorHandle = { jump: (line: number, col?: number) => void; insert: (t: string) => void };
const SEV = { must: 'error', look: 'warning', note: 'info' } as const;
const look = HighlightStyle.define([{ tag: t.heading, fontWeight: '700' }, { tag: t.strong, fontWeight: '700' }, { tag: t.emphasis, fontStyle: 'italic' }, { tag: [t.monospace, t.url, t.link], color: '#4A31C9' }, { tag: [t.processingInstruction, t.contentSeparator], color: '#737284' }]);
const spelling = (on: boolean) => EditorView.contentAttributes.of({ spellcheck: String(on), lang: 'ko', autocorrect: 'off', autocapitalize: 'off', 'aria-label': '원문 편집' });

/* 고른 글의 앞뒤에 기호를 붙이거나 뗀다 */
const wrap = (v: EditorView, m: string) => v.dispatch(v.state.changeByRange(r => {
  const d = v.state.doc, n = m.length, x = d.sliceString(r.from, r.to);
  if (d.sliceString(r.from - n, r.from) === m && d.sliceString(r.to, r.to + n) === m) return { changes: [{ from: r.from - n, to: r.from }, { from: r.to, to: r.to + n }], range: EditorSelection.range(r.from - n, r.to - n) };
  return { changes: { from: r.from, to: r.to, insert: m + x + m }, range: EditorSelection.range(r.from + n, r.to + n) };
}));
/* 고른 줄들의 머리를 바꾼다 */
const lines = (v: EditorView, f: (s: string, all: string[]) => string) => {
  const { from, to } = v.state.selection.main, a = v.state.doc.lineAt(from).number, b = v.state.doc.lineAt(to).number, L = Array.from({ length: b - a + 1 }, (_, i) => v.state.doc.line(a + i)), all = L.map(l => l.text);
  v.dispatch({ changes: L.map(l => ({ from: l.from, to: l.to, insert: f(l.text, all) })), selection: { anchor: L[0].from + f(all[0], all).length } });
};
const TOOLS: [LineIcon, string, (v: EditorView) => void][] = [
  ['undo', '되돌리기', undo], ['redo', '다시 하기', redo],
  ['head', '제목', v => lines(v, s => { const h = s.match(/^(#{1,6})\s+/); return !h ? '## ' + s : h[1].length < 3 ? '### ' + s.slice(h[0].length) : s.slice(h[0].length); })],
  ['bold', '굵게', v => wrap(v, '**')],
  ['list', '목록', v => lines(v, (s, all) => all.every(x => /^\s*- /.test(x)) ? s.replace(/^(\s*)- /, '$1') : /^\s*- /.test(s) ? s : s.replace(/^(\s*)/, '$1- '))],
  ['code', '코드', v => { const r = v.state.selection.main, x = v.state.sliceDoc(r.from, r.to); if (x.includes('\n')) v.dispatch({ changes: { from: r.from, to: r.to, insert: '```\n' + x + '\n```' } }); else wrap(v, '`'); }],
  ['link', '링크', v => { const r = v.state.selection.main, x = v.state.sliceDoc(r.from, r.to) || '이름'; v.dispatch({ changes: { from: r.from, to: r.to, insert: `[${x}](https://)` }, selection: { anchor: r.from + x.length + 11 } }); }]];

export default function Editor({ ref, run, text, F, spell, at }: { ref: Ref<EditorHandle>; run: () => void; text: string; F: Finding[]; spell: boolean; at: string }) {
  const box = useRef<HTMLDivElement>(null), view = useRef<EditorView>(null), sp = useRef(new Compartment()), go = useRef(run); useEffect(() => { go.current = run; });
  useEffect(() => {
    const v = view.current = new EditorView({ parent: box.current!, state: EditorState.create({ doc: get().text, extensions: [
      lineNumbers(), history(), drawSelection(), EditorView.lineWrapping, keymap.of([{ key: 'Mod-Enter', run: () => { go.current(); return true; } }, { key: 'Mod-b', run: x => { wrap(x, '**'); return true; } }, ...defaultKeymap, ...historyKeymap]),
      yamlFrontmatter({ content: markdown({ base: markdownLanguage }) }), syntaxHighlighting(look), placeholder('여기에 쓰거나 붙여넣으세요'), sp.current.of(spelling(get().spell)),
      EditorView.scrollMargins.of(x => x.scrollDOM.scrollHeight > x.scrollDOM.clientHeight + 1 ? null : { top: 130, bottom: 100 }),
      EditorView.updateListener.of(u => { if (u.docChanged) { const n = u.state.doc.toString(); type(n); } })] }) });
    return () => { v.destroy(); view.current = null; };
  }, []);
  /* 밖에서 고친 글(이름 칸, 고치기 버튼, 되돌리기)을 달라진 부분만 옮긴다 */
  useEffect(() => {
    const v = view.current, old = v?.state.doc.toString(); if (!v || old === undefined || old === text) return;
    let a = 0, b = 0; const m = Math.min(old.length, text.length);
    while (a < m && old[a] === text[a]) a++; while (b < m - a && old[old.length - 1 - b] === text[text.length - 1 - b]) b++;
    v.dispatch({ changes: { from: a, to: old.length - b, insert: text.slice(a, text.length - b) } });
  }, [text]);
  useEffect(() => {
    const v = view.current; if (!v || v.state.doc.toString() !== at) return;
    v.dispatch(setDiagnostics(v.state, F.flatMap(f => f.lines.filter(i => i < v.state.doc.lines).map(i => { const l = v.state.doc.line(i + 1); return { from: l.from, to: l.to, severity: SEV[f.level], message: `${f.title}. ${f.why}`, actions: fixes(at, f).map(x => ({ name: x.name, apply: () => change(x.msg, { text: x.text }) })) }; })).sort((a, b) => a.from - b.from)));
  }, [F, at]);
  useEffect(() => { view.current?.dispatch({ effects: sp.current.reconfigure(spelling(spell)) }); }, [spell]);
  useImperativeHandle(ref, () => ({ insert: t => { const v = view.current; if (v) { v.dispatch(v.state.replaceSelection(t.replace(/\r\n?/g, '\n')), { scrollIntoView: true }); v.focus(); } }, jump: (i, col) => { const v = view.current; if (!v) return; const l = v.state.doc.line(Math.min(i + 1, v.state.doc.lines)); v.dispatch({ selection: { anchor: Math.min(l.from + (col ? col - 1 : 0), l.to), head: l.to }, effects: EditorView.scrollIntoView(l.from, { y: 'center' }) }); v.focus(); } }));
  const clean = () => { const n = tidy(get().text); if (n.trimEnd() === get().text.trimEnd()) return say('이미 잘 정리되어 있어요'); change('모양을 정리했습니다', { text: n }); };
  return <><div className="tools" role="toolbar" aria-label="편집 도구"><button className="tx run" title="Ctrl+Enter" onClick={run}>▶ 실행</button><button className="tx" onClick={clean}>모양 정리</button>{TOOLS.map(([i, n, f]) => <button key={n} className="icb" aria-label={n} title={n} onMouseDown={e => e.preventDefault()} onClick={() => { const v = view.current; if (v) { f(v); v.focus(); } }}><Line i={i} /></button>)}<button className="tx" aria-pressed={spell} onClick={() => { set({ spell: !spell }); say(spell ? '맞춤법 표시를 껐습니다' : '맞춤법 표시를 켰습니다'); }}>맞춤법 {spell ? '켬' : '끔'}</button></div><div className="cmw" ref={box} /></>;
}
