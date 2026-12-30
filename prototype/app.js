{
const $ = (q, r = document) => r.querySelector(q), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* 선 아이콘(탭·버튼)과 채운 아이콘(타일·선택된 탭) */
const ic = {
 drawer: '<rect x="4" y="3.500" width="16" height="17" rx="3.500"/><path d="M8 8.500h8M8 12h8M8 15.500h5"/>', check: '<rect x="4.500" y="4.500" width="15" height="16" rx="3.500"/><path d="M9 3v3M15 3v3M8.800 13.200l2.300 2.300 4.200-4.600"/>',
 convert: '<path d="M4 8.500h15l-4-4M20 15.500H5l4 4"/>', setup: '<path d="M12 2.800l8 4.600v9.200l-8 4.600-8-4.600V7.400z"/><circle cx="12" cy="12" r="3"/>',
 back: '<path d="M15 4l-8 8 8 8"/>', plus: '<path d="M12 4v16M4 12h16"/>', next: '<path d="M9 5l7 7-7 7"/>', down: '<path d="M6 9l6 6 6-6"/>',
 star: '<path d="M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z"/>', file: '<path d="M6 3h8l5 5v13H6zM14 3v5h5"/>' };
const fi = {
 secret: '<path d="M8 11a5 5 0 1 1 4.600 5H12l-1.500 1.500H9V19H7.500v1.500H4V17l4.300-4.300A5 5 0 0 1 8 11zm6-2.500a1.400 1.400 0 1 0 0 .01z"/>', conflict: '<path d="M11 21v-7L5.500 8.500V11h-2V4h7v2H7l5 5 5-5h-3.500V4h7v7h-2V8.500L13 14v7z"/>',
 size: '<path d="M5 3h14v3.500H5zM5 8.500h14V12H5zM5 14h14v3H5zM5 19h8v2H5z"/>', dup: '<path d="M8 3h11a2 2 0 0 1 2 2v11h-3V8a2 2 0 0 0-2-2H8zM5 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z"/>',
 vague: '<path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-6l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm3 5.200v2.300h2.300V9.200zm3.900 0v2.300h2.300V9.200zm3.900 0v2.300H17V9.200z"/>', empty: '<path d="M4 4h16v5H4zM4 11h2.500v2H4zM4 15h2.500v2H4zM9 11h11v2H9zM9 15h7v2H9z" fill-rule="evenodd"/>',
 cmd: '<path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm2 4v2l2.500 2L6 14v2l5-3.200v-1.600zm6 6.500V16h6v-1.500z" fill-rule="evenodd"/>', doc: '<path d="M7 2h7l6 6v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm2 9v1.800h7V11zm0 4v1.800h7V15z" fill-rule="evenodd"/>' };
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ic[k]}</svg>`, tile = (k, c) => `<span class="tile ${c}"><svg class="fill" viewBox="0 0 24 24" aria-hidden="true">${fi[k]}</svg></span>`;
const TABS = [['drawer', '내 규칙'], ['check', '점검'], ['convert', '변환'], ['setup', '설정']];
/* 사진: ChatGPT로 만든 그림. img 폴더에 둔다 */
const pic = (k, c = '') => `<img class="${c}" src="img/rk-${k}.webp" alt="">`;
const numPic = (k, body) => `<div class="num np">${pic(k)}<div>${body}</div></div>`;
const SAMPLE = `# 쇼핑몰 프로젝트 규칙

## 기본
- Next.js 15와 TypeScript를 사용한다.
- 패키지 설치는 pnpm으로 한다.
- 코드는 깔끔하게 작성한다.
- 들여쓰기는 공백 2칸을 쓴다.

## 화면
- 버튼은 components/Button.tsx를 재사용한다.
- 새 버튼을 직접 만들지 말 것.
- 폰 390px과 PC 1440px에서 가로 스크롤이 없어야 한다.

## 서버
- 데이터는 서버 컴포넌트에서 불러온다.
- 오류는 적절히 처리한다.
- 결제 시험 키: sk-test-EXAMPLE1234567890abcd

## 작업 방법
- 새 패키지는 npm install로 추가한다.
- 화면에서 버튼은 components/Button.tsx를 재사용한다.
- 커밋 전에 바뀐 파일을 먼저 보여 준다.

## 배포`;
const old = SAMPLE.replace(/\n- 결제 시험 키.*/, '').replace(/\n\n## 배포$/, '');
let S = { page: 'drawer', all: false, demo: true, text: '', done: false, skip: [], total: 0, level: '', raw: false, sel: '', showDoc: false, tools: ['agents', 'claude'], file: 'agents', off: {}, user: '', docId: null, open: null,
  docs: [{ id: 2, name: '사내 API 규칙', v: [{ at: '12월 26일', t: old }, { at: '12월 20일', t: old.split('\n').slice(0, 12).join('\n') }] }, { id: 1, name: '블로그 글쓰기 규칙', v: [{ at: '12월 28일', t: '# 블로그 규칙\n\n- 글은 한국어로 쓴다.\n- 제목은 30자 이하로 쓴다.\n- 올리기 전에 `npm run build`로 확인한다.' }] }] };
let undo = null, hit = [], editing = '';
const finds = () => Core.check(S.text, S.off).filter(f => !S.skip.includes(f.key));
const cls = { must: 'm', look: 'l', note: 'n' }, LV = [['must', '꼭 고치기'], ['look', '살펴보기'], ['note', '참고']];
const by = F => LV.map(([l]) => F.filter(f => f.level === l).length);
const bar = (F, total) => { const n = by(F), t = Math.max(total, F.length, 1); return `<div class="bar" role="img" aria-label="${LV.map(([, t], i) => `${t} ${n[i]}`).join(', ')}, 처리함 ${t - F.length}">${n.map((x, i) => x ? `<i class="${'mln'[i]}" style="width:${x / t * 100}%"></i>` : '').join('')}</div>`; };
const top = (title, left, right) => `<div class="top3">${left || '<span></span>'}<h1>${title}</h1>${right || '<span></span>'}</div>`;
const icb = (i, label, attr) => `<button class="icb" aria-label="${label}" ${attr}>${svg(i)}</button>`;
const link = (i, t, sub, attr) => `<button class="lk" ${attr}>${i}<span><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span>${svg('next')}</button>`;
const gauge = (v, max) => { const r = 100, len = Math.PI * r, p = Math.min(v / max, 1); return `<div class="gauge"><svg viewBox="0 0 240 132" role="img" aria-label="${v}줄, 권장 ${max}줄 이하"><path class="g0" d="M20 120a100 100 0 0 1 200 0"/><path class="g1" d="M20 120a100 100 0 0 1 200 0" stroke-dasharray="${Math.max(p * len, 1)} ${len}"/></svg><div><b class="big">${v}</b><span>줄</span></div><p><span>0</span><span>권장 ${max}줄 이하</span></p></div>`; };

const HINT = { secret: '키, 토큰, 비밀번호, 내부 주소', conflict: 'pnpm과 npm처럼 어긋난 지시', size: '200줄 또는 32KiB 초과', dup: '두 번 적힌 같은 내용', vague: '“적절히”, “깔끔하게” 같은 말', empty: '아래가 빈 제목', cmd: '테스트, 빌드 명령이 없음' };
const V = {
drawer: () => {
  const d = S.docs.find(x => x.id === S.open);
  if (d) { const n = d.v[0].t.split('\n').length; return top(esc(d.name), icb('back', '내 규칙으로', 'data-a="back"')) + `<div class="cols"><div class="stack"><section class="card">${gauge(n, 200)}</section><button class="btn pri" data-ver="0">점검하고 고치기</button><button class="btn txt" data-a="del">규칙 지우기</button></div><section class="card"><h2>저장 기록</h2>${d.v.map((v, i) => { const F = Core.check(v.t, S.off); return `<button class="mrow" data-ver="${i}"><span class="ro"><b>${v.at}${i ? '' : ' · 최신'}</b><b>${F.length ? F.length + '가지' : '문제 없음'}</b></span>${bar(F, F.length || 1)}<small>${v.t.split('\n').length}줄</small></button>`; }).join('')}</section></div>`; }
  const all = S.docs.map(x => Core.check(x.v[0].t, S.off)), shown = S.all ? S.docs : S.docs.slice(0, 3);
  const steps = [['check', '점검', '겹치거나 어긋난 곳을 찾아요', '줄 번호와 이유를 함께 보여 줍니다', 'data-a="sample"'], ['done', '고치기', '버튼 한 번으로 고쳐요', '잘못 눌러도 되돌릴 수 있습니다', 'data-a="new"'], ['convert', '변환', '도구에 맞는 파일로 바꿔요', 'Claude Code, Codex, Cursor 등 5가지', 'data-go="convert"']];
  return `<section class="sec"><div class="st"><h2>내 규칙${S.demo ? ' <i class="demo">예시</i>' : ''}</h2>${S.docs.length > 3 ? `<button class="tx" data-a="all">${S.all ? '접기' : '모두 보기'}</button>` : '<button class="tx" data-a="new">새로 점검</button>'}</div>${S.docs.length ? `<div class="grid3">${shown.map(x => { const F = all[S.docs.indexOf(x)], n = by(F); return `<button class="pc" data-doc="${x.id}"><span class="ph0">${pic(F.length ? 'rule' : 'done')}<em class="${F.length ? 'm' : 'g'}">${F.length ? `확인할 것 ${F.length}` : '문제 없음'}</em></span><b>${esc(x.name)}</b><small>${F.length ? LV.map(([, t], i) => n[i] ? `${t} ${n[i]}` : '').filter(Boolean).join(' · ') : '바로 쓸 수 있어요'}</small><small>${x.v[0].at} 저장 · ${x.v[0].t.split('\n').length}줄</small>${F.length ? bar(F, F.length) : ''}</button>`; }).join('')}${S.docs.length < 3 ? `<button class="pc" data-a="new"><span class="ph0">${pic('empty')}</span><b>새 규칙 점검하기</b><small>CLAUDE.md나 AGENTS.md를 붙여넣으세요</small></button>` : ''}</div>` : `<div class="empty">${pic('empty')}<h3>저장한 규칙이 없어요</h3><button class="btn pri" data-a="new">규칙 점검하기</button></div>`}</section>
<section class="sec"><div class="st"><h2>이렇게 씁니다</h2><button class="tx" data-a="sample">예시로 해 보기</button></div><div class="grid3 rows">${steps.map(([k, t, b, d, at]) => `<button class="pc" ${at}><span class="ph0">${pic(k)}</span><span class="tb"><small class="cat">${t}</small><b>${b}</b><small>${d}</small></span></button>`).join('')}</div></section>
<section class="sec"><div class="st"><h2>이런 것을 찾아요</h2><button class="tx" data-go="setup">기준 바꾸기</button></div><div class="box">${Object.entries(Core.RULES).map(([k, r]) => `<div><svg class="fill" viewBox="0 0 24 24" aria-hidden="true">${fi[k]}</svg><b>${r[0]}</b><small>${HINT[k]}</small></div>`).join('')}<div><svg class="fill" viewBox="0 0 24 24" aria-hidden="true">${fi.doc}</svg><b>기기 안에서 점검</b><small>글을 밖으로 보내지 않아요</small></div></div></section>
<section class="sec"><div class="st"><h2>만들 수 있는 파일</h2></div><div class="chips">${Core.TOOLS.map(t => `<button data-pick="${t.id}">${t.path.split('/').pop()}</button>`).join('')}</div></section>`;
},

check: () => {
  if (!S.done) return top('규칙 점검', icb('back', '내 규칙으로', 'data-go="drawer"')) + `<div class="cols"><section class="card stack"><label for="t-check"><b>규칙 붙여넣기</b></label><textarea id="t-check" rows="11" placeholder="CLAUDE.md나 AGENTS.md 내용">${esc(S.text)}</textarea><button class="btn pri" data-a="run">점검하기</button></section><section class="card">${link(tile('vague', 'l'), '예시로 해 보기', '문제가 섞인 규칙을 넣어 드려요', 'data-a="sample"')}${link(tile('doc', 'n'), '파일 열기', '.md, .mdc, .txt', 'data-a="file"')}</section></div>`;
  const F = finds(), n = by(F), shown = S.level ? F.filter(f => f.level === S.level) : F, L = S.text.split('\n'), mark = {}, doc = S.docs.find(d => d.id === S.docId);
  [...F].reverse().forEach(f => f.lines.forEach(i => mark[i] = cls[f.level]));
  const kinds = [...new Set(shown.map(f => f.id))], sel = shown.some(f => f.key === S.sel) ? S.sel : shown[0]?.key, did = Math.max(S.total - F.length, 0);
  return top('점검 결과', icb('back', '새로 점검', 'data-a="new"'), '<button class="tx" data-a="save">저장</button>') + `${numPic(F.length ? 'check' : 'done', `<span>${esc(doc ? doc.name : L[0].replace(/^#+\s*/, '') || '새 규칙')}</span><b class="big">${F.length}</b><span>${F.length ? '확인할 것' : '문제를 찾지 못했어요'}</span>`)}
<div class="work ${S.showDoc ? 'doc-on' : ''}"><div class="left"><section class="card"><div class="kv3">${LV.map(([l, t], i) => `<button data-lv="${l}" aria-pressed="${S.level === l}"><span><i class="dot ${cls[l]}"></i>${t}</span><b>${n[i]}</b></button>`).join('')}</div>${bar(F, S.total)}${did ? `<small class="at">${did}가지 처리함</small>` : ''}</section>
<button class="btn only-s" data-a="doc">${S.showDoc ? '찾은 문제 보기' : '규칙 글 보기'}</button>
<div class="lists">${kinds.map(k => { const G = shown.filter(f => f.id === k), c = cls[G[0].level]; return `<section class="card"><div class="hd">${tile(k, c)}<span>${Core.RULES[k][0]}</span><em>${G.length}곳</em></div>${G.map(f => one(f, L, f.key === sel)).join('')}</section>`; }).join('') || `<section class="card empty">${tile('cmd', 'n')}<h2>${F.length ? '이 종류는 없어요' : '이제 변환하면 됩니다'}</h2>${F.length ? '<button class="btn" data-lv="">전체 보기</button>' : '<p>규칙 내용이 맞는지는 직접 확인하세요.</p>'}</section>`}</div>
<button class="btn ${n[0] ? '' : 'pri'} cv" data-go="convert">도구별 파일로 변환</button></div>
<section class="card pane"><div class="ro ph"><b>규칙 글</b><button class="tx" data-a="raw">${S.raw ? '다 고쳤어요' : '직접 고치기'}</button></div>${S.raw ? `<textarea id="t-raw" rows="20" aria-label="규칙 글 고치기">${esc(S.text)}</textarea>` : `<div class="doc" tabindex="0" aria-label="줄 번호가 있는 규칙 글">${L.map((t, i) => `<div class="ln ${mark[i] || ''} ${hit.includes(i) ? 'hit' : ''}" id="l${i}"><i>${i + 1}</i><span>${esc(t) || ' '}</span></div>`).join('')}</div>`}</section></div>`;
},

convert: () => {
  if (!S.text.trim()) return top('변환') + `<div class="card empty">${pic('empty')}<h2>변환할 규칙이 없어요</h2><p>먼저 규칙을 점검하거나 저장한 규칙을 여세요.</p><button class="btn pri" data-go="check">규칙 점검하기</button></div>`;
  const out = Core.convert(S.text, S.tools), f = out.find(o => o.id === S.file) || out[0], must = by(finds())[0];
  return top('변환', icb('back', '점검 결과로', 'data-go="check"')) + numPic('convert', `<span>만들 파일</span><b class="big">${out.length}</b>`) + `${must ? `<section class="card" style="margin-bottom:14px">${link(tile('conflict', 'm'), `꼭 고칠 것이 ${must}가지 남았어요`, '고치고 변환하는 것이 좋습니다', 'data-go="check"')}</section>` : ''}
<div class="cols"><section class="card"><h2>쓰는 도구</h2>${Core.TOOLS.map(t => `<label class="sw"><span><b>${t.name}</b><small>${t.id === 'cursor' && S.tools.includes('agents') ? 'AGENTS.md를 그대로 읽어요' : t.path}</small></span><input type="checkbox" role="switch" data-tool="${t.id}" ${S.tools.includes(t.id) ? 'checked' : ''}></label>`).join('')}</section>
<section class="card stack">${f ? `<div class="tabs">${out.map(o => `<button data-file="${o.id}" aria-pressed="${o.id === f.id}">${o.path.split('/').pop()}</button>`).join('')}</div><p><b>${f.path}</b><small>${f.tip}</small></p><pre tabindex="0">${esc(f.body)}</pre><button class="btn pri" data-a="down">모두 내려받기</button><button class="btn" data-a="copy">이 파일 복사하기</button>` : '<p>도구를 하나 이상 고르세요.</p>'}</section></div>`;
},

setup: () => top('설정') + `<div class="cols"><section class="card"><h2>점검 기준</h2>${Object.entries(Core.RULES).map(([k, r]) => `<label class="sw">${tile(k, cls[r[1]])}<span><b>${r[0]}</b><small>${HINT[k]}</small></span><input type="checkbox" role="switch" data-off="${k}" ${S.off[k] ? '' : 'checked'}></label>`).join('')}</section>
<div class="stack"><section class="card stack"><h2>계정</h2><p>${S.user ? S.user + ' 계정으로 로그인했습니다.' : '로그인하지 않았습니다. 규칙은 이 기기에만 저장됩니다.'}</p><button class="btn ${S.user ? '' : 'pri'}" data-a="${S.user ? 'logout' : 'login'}">${S.user ? '로그아웃' : '로그인'}</button></section><section class="card stack"><h2>알아 두세요</h2><p>정해진 기준으로 글자를 비교합니다. AI를 쓰지 않아 무료이고, 글을 밖으로 보내지 않습니다.</p><p>모든 문제를 찾는다고 보장하지 않으며, 규칙을 고쳐도 AI 결과가 꼭 좋아지는 것은 아닙니다.</p></section></div></div>` };

function one(f, L, on) {
  const k = esc(f.key), B = (x, t, more = '', p = 1) => `<button class="btn sm ${p ? 'pri' : ''}" data-fix="${x}" data-k="${k}" ${more}>${t}</button>`, b = [];
  if (f.fix === 'mask') b.push(B('mask', '값 지우기')); if (f.fix === 'edit') b.push(B('edit', '문장 고치기')); if (f.fix === 'append') b.push(B('append', '명령 적기'));
  if (f.fix === 'pick') f.kinds.forEach(x => b.push(B('pick', x.k + '만 남기기', `data-kind="${x.k}"`))); if (f.fix === 'del') b.push(B('del', `${f.lines.at(-1) + 1}번 줄 지우기`));
  b.push(B('skip', '그대로 두기', '', 0));
  const val = f.fix === 'append' ? `- 작업을 마치면 \`${(S.text.match(/\b(pnpm|yarn|bun)\b/i) || ['npm'])[0].toLowerCase()} run build\`로 확인한다.` : L[f.lines[0]];
  return `<div class="one ${on ? 'on' : ''}"><button class="oh" data-sel="${k}" aria-expanded="${on}"><b>${esc(f.title)}</b>${svg('down')}</button>${on ? `${f.lines.map(i => `<button class="q" data-line="${i}"><small>${i + 1}번 줄</small>${esc(L[i].trim())}</button>`).join('')}<p>${esc(f.why)}</p>${editing === f.key ? `<textarea id="t-line" rows="3" aria-label="고칠 문장">${esc(val)}</textarea><div class="btns"><button class="btn sm pri" data-fix="ok" data-k="${k}">바꾸기</button><button class="btn sm" data-fix="no">취소</button></div>` : `<div class="btns">${b.join('')}</div>`}` : ''}</div>`;
}
const tabs = p => TABS.map(([k, t]) => `<button data-go="${k}" ${p === k ? 'aria-current="page"' : ''}>${svg(k)}${t}</button>`).join('');
function draw(up) {
  $('#nav').innerHTML = tabs(S.page); const w = $('#who1'); w.textContent = S.user ? S.user + ' 로그인됨' : '로그인'; w.dataset.a = S.user ? 'none' : 'login';
  $('#hero').hidden = S.page !== 'drawer' || !!S.open; $('.site').classList.toggle('off', $('#hero').hidden);
  $('#main').innerHTML = V[S.page](); if (up) scrollTo(0, 0);
}
let tm; function toast(m, back) { const t = $('#toast'); undo = back || null; t.innerHTML = `<span>${esc(m)}</span>${back ? '<button data-a="undo">되돌리기</button>' : ''}`; t.style.paddingRight = back ? '' : '18px'; t.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => t.classList.remove('on'), 5000); }
const change = (msg, fn) => { const b = { text: S.text, skip: [...S.skip], docs: structuredClone(S.docs), docId: S.docId, open: S.open }; fn(); editing = ''; hit = []; draw(); toast(msg, () => { Object.assign(S, b); draw(); }); };
const go = p => { S.page = p; if (p !== 'drawer') S.open = null; if (location.hash.slice(1) !== p) location.hash = p; draw(true); };
const load = (t, id = null) => { S.text = t.replace(/\r\n?/g, '\n'); S.docId = id; S.done = true; S.skip = []; S.total = Core.check(S.text, S.off).length; S.level = ''; S.sel = ''; S.showDoc = false; S.raw = false; editing = ''; hit = []; go('check'); };
const dropLines = a => { const L = S.text.split('\n'); S.text = L.filter((_, i) => !a.includes(i)).join('\n'); };
const act = {
  run() { const t = $('#t-check').value; if (!t.trim()) return toast('규칙 글을 먼저 넣어 주세요'); load(t); },
  sample() { load(SAMPLE); }, all() { S.all = !S.all; draw(); }, new() { S.text = ''; S.done = false; S.docId = null; go('check'); },
  file() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.md,.mdc,.txt'; i.onchange = async () => { const f = i.files[0]; if (!f) return; if (f.size > 1e6) return toast('1MB보다 작은 글 파일을 골라 주세요'); load(await f.text()); }; i.click(); },
  raw() { if (S.raw) S.text = $('#t-raw').value; S.raw = !S.raw; draw(); }, doc() { S.showDoc = !S.showDoc; draw(); },
  save() { const d = S.docs.find(x => x.id === S.docId); $('#saveName').value = d ? d.name : (S.text.match(/^#\s+(.+)/m)?.[1] || '새 규칙').slice(0, 40); $('#saveNote').textContent = d ? '이전 내용은 저장 기록에 남습니다.' : S.user ? '모든 기기에서 볼 수 있습니다.' : '로그인 전이라 이 기기에만 저장됩니다.'; $('#save').showModal(); },
  login() { $('#login').showModal(); }, logout() { S.user = ''; draw(); toast('로그아웃했습니다'); }, none() { go('setup'); },
  async copy() { const f = Core.convert(S.text, S.tools).find(o => o.id === S.file) || Core.convert(S.text, S.tools)[0]; try { await navigator.clipboard.writeText(f.body); toast(f.path + ' 내용을 복사했습니다'); } catch { toast('복사가 막혀 있어요. 글을 길게 눌러 복사하세요'); } },
  down() { toast('시안에서는 내려받기가 되지 않습니다. 실제 앱에서 zip 하나로 받습니다'); },
  back() { S.open = null; draw(true); }, del() { const d = S.docs.find(x => x.id === S.open); change(`“${d.name}”을 지웠습니다`, () => { S.docs = S.docs.filter(x => x !== d); S.open = null; if (S.docId === d.id) S.docId = null; }); },
  undo() { const u = undo; $('#toast').classList.remove('on'); undo = null; u && u(); } };
function fix(b) {
  const k = b.dataset.k, m = b.dataset.fix, f = finds().find(x => x.key === k);
  if (m === 'no') { editing = ''; return draw(); }
  if (m === 'edit' || m === 'append') { editing = k; draw(); return $('#t-line').focus(); }
  if (m === 'skip') return change('이번 점검에서는 그대로 둡니다', () => S.skip.push(k));
  if (m === 'mask') return change('값을 지웠습니다', () => { const L = S.text.split('\n'); L[f.lines[0]] = Core.mask(L[f.lines[0]]); S.text = L.join('\n'); });
  if (m === 'del') return change(`${f.lines.at(-1) + 1}번 줄을 지웠습니다`, () => dropLines([f.lines.at(-1)]));
  if (m === 'pick') return change(`${b.dataset.kind}만 남겼습니다`, () => dropLines(f.kinds.filter(x => x.k !== b.dataset.kind).flatMap(x => x.lines)));
  if (m === 'ok') { const v = $('#t-line').value; return change('문장을 바꿨습니다', () => { const L = S.text.split('\n'); f.lines.length ? L[f.lines[0]] = v : L.push('', '## 확인 방법', v); S.text = L.join('\n'); }); }
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('x' in d) return b.closest('dialog').close();
  if (d.login) { S.user = d.login; $('#login').close(); draw(); return toast(d.login + ' 로그인 화면은 실제 앱에서 열립니다'); }
  if (d.go) return go(d.go); if (d.fix) return fix(b); if (d.a) return act[d.a]();
  if ('lv' in d) { S.level = S.level === d.lv ? '' : d.lv; return draw(); }
  if (d.sel) { S.sel = S.sel === d.sel ? '-' : d.sel; editing = ''; return draw(); }
  if (d.line) { hit = [+d.line]; S.showDoc = true; S.raw = false; const y = scrollY; draw(); const el = $('#l' + d.line), box = el.parentNode; box.scrollTop = el.offsetTop - box.clientHeight / 2; if (matchMedia('(min-width:760px)').matches) scrollTo(0, y); else el.scrollIntoView({ block: 'center' }); return; }
  if (d.pick) { S.tools = [...new Set([...S.tools, d.pick])]; S.file = d.pick; return go('convert'); }
  if (d.file) { S.file = d.file; return draw(); }
  if (d.doc) { S.open = +d.doc; S.page = 'drawer'; location.hash = 'drawer'; return draw(true); }
  if (d.ver) { const x = S.docs.find(o => o.id === S.open); return load(x.v[+d.ver].t, x.id); }
});
document.addEventListener('change', e => { const d = e.target.dataset; if (d.tool) { S.tools = Core.TOOLS.map(t => t.id).filter(i => i === d.tool ? e.target.checked : S.tools.includes(i)); if (e.target.checked) S.file = d.tool; draw(); $(`#main [data-tool=${d.tool}]`).focus(); } if (d.off) S.off[d.off] = !e.target.checked; });
document.addEventListener('input', e => { const i = e.target.id; if (i === 't-check') { S.text = e.target.value; S.done = false; S.docId = null; } if (i === 't-raw') S.text = e.target.value; });
$('#saveForm').addEventListener('submit', () => { const n = $('#saveName').value.trim() || '새 규칙', now = new Date(), at = `${now.getMonth() + 1}월 ${now.getDate()}일`; change('저장했습니다', () => { let d = S.docs.find(x => x.id === S.docId); if (d) { d.name = n; d.v.unshift({ at, t: S.text }); S.docs = [d, ...S.docs.filter(x => x !== d)]; } else { d = { id: Date.now(), name: n, v: [{ at, t: S.text }] }; S.docs.unshift(d); S.docId = d.id; } }); });
addEventListener('hashchange', () => { const p = location.hash.slice(1); if (V[p] && p !== S.page) go(p); });
const start = d => { if (d && d.docs) S = { ...S, ...d }; else if (V[location.hash.slice(1)]) S.page = location.hash.slice(1); draw(); };
window.claude?.hot?.snapshot(() => S);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
