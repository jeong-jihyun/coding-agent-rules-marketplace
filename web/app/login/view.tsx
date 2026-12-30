'use client';
import type { Provider } from '@supabase/supabase-js';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { IconLink, Top } from '@/components/ui';
import { agree, check, choose, sb, signOut, startAccount, useAccount } from '@/lib/account';
import { say, useStore } from '@/lib/store';

const SOCIAL = [['kakao', 'kakao', '카카오로 로그인'], ['custom:naver', 'naver', '네이버로 로그인'], ['google', '', 'Google로 로그인']];
export function LoginView() {
  const a = useAccount(), go = useRouter(), [ready, setReady] = useState(false);
  useEffect(() => { void startAccount(true).finally(() => setReady(true)); }, []);
  useEffect(() => { if (a.step === 'in' && (a.at > 0 || (a.state !== 'ok' && a.state !== 'busy'))) { say('로그인했습니다'); go.replace('/settings'); } }, [a.step, a.at, a.state, go]);
  return <><Top title={a.step === 'consent' ? '저장 동의' : a.step === 'choose' ? '이 기기의 규칙' : '로그인'} left={<IconLink i="back" label="설정으로" href="/settings" />} /><div className="nar stack">
    {a.step === 'consent' ? <Consent /> : a.step === 'choose' ? <Choose /> : a.step === 'out' && ready ? <Form /> : <section className="card stack"><p role="status">{a.state === 'offline' ? '서버와 연결이 안 돼요. 인터넷 연결을 확인해 주세요.' : '계정을 확인하고 있어요.'}</p>{a.state === 'offline' && <button className="btn" onClick={() => void check()}>다시 연결하기</button>}</section>}</div></>;
}
function Form() {
  const [busy, setBusy] = useState(''), [err, setErr] = useState('');
  useEffect(() => { // 취소하거나 실패하면 주소에 까닭이 붙어 돌아온다
    const why = new URLSearchParams(location.search).get('error') ?? new URLSearchParams(location.hash.slice(1)).get('error');
    if (why) { setErr(why === 'access_denied' ? '로그인을 취소했어요. 다시 하려면 아래에서 골라 주세요.' : '로그인을 마치지 못했어요. 다시 하거나 다른 방법을 골라 주세요.'); history.replaceState(null, '', '/login'); }
    const back = (e: PageTransitionEvent) => { if (e.persisted) setBusy(''); }; addEventListener('pageshow', back); return () => removeEventListener('pageshow', back);
  }, []);
  const start = async (p: string) => { setBusy(p); setErr(''); try { const { error } = await (await sb()).auth.signInWithOAuth({ provider: p as Provider, options: { redirectTo: `${location.origin}/login` } }); if (error) throw error; } catch { setBusy(''); setErr('로그인 화면을 열지 못했어요. 다시 눌러 주세요.'); } };
  return <section className="card stack"><h2>폰과 PC에서 이어 쓰기</h2><p>저장한 규칙과 저장 기록, 점검 기준이 같은 계정의 다른 기기에도 보입니다.</p>{err && <p className="err" role="alert">{err}</p>}
    {SOCIAL.map(([id, c, t]) => <button key={id} className={`btn ${c}`} disabled={!!busy} onClick={() => void start(id)}>{busy === id ? '여는 중' : t}</button>)}
    <small>로그인하지 않아도 모든 기능을 쓸 수 있습니다. <Link className="u" href="/privacy">저장하는 정보 보기</Link></small></section>;
}
function Consent() {
  const { me } = useAccount(), [age, setAge] = useState(false), [ok, setOk] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  return <form className="card stack" onSubmit={async e => { e.preventDefault(); setBusy(true); setErr(''); if (!(await agree())) setErr('저장하지 못했어요. 연결을 확인하고 다시 눌러 주세요.'); setBusy(false); }}>
    <h2>{me?.name}님, 저장해도 될까요?</h2><ul className="how"><li><b>저장하는 것</b> 이메일, 이름, 저장한 규칙과 저장 기록, 점검 기준</li><li><b>쓰는 곳</b> 내 여러 기기에서 이어 쓰기</li><li><b>보관</b> 지울 때까지 Supabase 서울 서버</li><li>비밀 값이 있는 글은 올리지 않습니다</li></ul>
    <p>동의하지 않아도 로그인 없이 이 기기에서 모두 쓸 수 있습니다. <Link className="u" href="/privacy">자세히 보기</Link></p>
    <label className="ck"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} /><span>위 내용을 저장하는 데 동의합니다</span></label><label className="ck"><input type="checkbox" checked={age} onChange={e => setAge(e.target.checked)} /><span>만 14세 이상입니다</span></label>
    {err && <p className="err" role="alert">{err}</p>}<button className="btn pri" disabled={!ok || !age || busy}>동의하고 시작하기</button><button type="button" className="btn txt" disabled={busy} onClick={() => void signOut(false)}>동의하지 않고 로그아웃</button></form>;
}
function Choose() {
  const s = useStore(), [busy, setBusy] = useState(false), n = s.docs.filter(d => !d.sample).length, run = (join: boolean) => { setBusy(true); void choose(join).finally(() => setBusy(false)); };
  return <section className="card stack"><h2>이 기기에 규칙 {n}개가 있습니다</h2><p>내 계정에 합칠까요? 함께 쓰는 기기라서 내 규칙이 아니라면 지우고 시작하세요.</p><button className="btn pri" disabled={busy} onClick={() => run(true)}>내 계정에 합치기</button><button className="btn" disabled={busy} onClick={() => run(false)}>이 기기에서 지우고 계정 것만 쓰기</button><small>지우면 되살릴 수 없습니다. 필요하면 먼저 <Link className="u" href="/settings#backup">백업 파일</Link>을 받으세요.</small></section>;
}
