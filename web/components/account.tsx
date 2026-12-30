'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { erase, signOut, sync, useAccount } from '@/lib/account';
import { say, useStore, when } from '@/lib/store';
import { onlyHere } from '@/lib/sync';
import { Line, Tile } from './icons';

const ST = { ok: ['맞춤', 'ok'], busy: ['맞추는 중', ''], offline: ['연결 안 됨', 'bad'], full: ['공간 부족', 'bad'], device: ['기기 공간 부족', 'bad'] } as const;
export function AccountCard() {
  const a = useAccount(), s = useStore(), out = useRef<HTMLDialogElement>(null), del = useRef<HTMLDialogElement>(null), [busy, setBusy] = useState(false), here = onlyHere(s.docs).length;
  if (a.step !== 'in') return <section className="card"><Link className="lk" href="/login"><Tile i="doc" c="n" /><span><b>{a.step === 'out' ? '로그인' : a.step === 'wait' ? '계정을 확인하고 있어요' : '저장을 시작해 주세요'}</b><small>{a.step === 'out' ? '폰과 PC에서 같은 규칙을 이어 쓰기' : a.state === 'offline' ? '인터넷 연결을 확인해 주세요' : '눌러서 이어 가기'}</small></span><Line i="next" /></Link></section>;
  const leave = async (clear: boolean) => { setBusy(true); const ok = await signOut(clear); setBusy(false); if (ok) { out.current?.close(); say('로그아웃했습니다'); } else say('아직 올리지 못한 규칙이 있어요. 연결을 확인해 주세요'); };
  return <section className="card stack"><div className="ro"><h2>내 계정</h2><span className={`stx ${ST[a.state][1]}`} role="status">{ST[a.state][0]}</span></div>
    <p><b>{a.me?.name}</b><small>{[a.me?.via, a.me?.email].filter(Boolean).join(' · ')}</small>{a.at > 0 && <small>{when(new Date(a.at).toISOString())}에 맞춤</small>}</p>
    {a.state === 'full' && <p className="note">계정의 저장 공간이 가득 찼어요. 쓰지 않는 규칙을 지워 주세요.</p>}{a.state === 'device' && <p className="note">이 브라우저의 저장 공간이 모자라 받지 못했어요. 쓰지 않는 규칙을 지워 주세요.</p>}
    {here > 0 && <p className="note">비밀 값이 있는 글은 올리지 않았어요. 규칙 {here}개에 이 기기에만 있는 글이 있습니다.</p>}
    <div className="two"><button className="btn" disabled={a.state === 'busy'} onClick={() => void sync()}>지금 맞추기</button><button className="btn" onClick={() => out.current?.showModal()}>로그아웃</button></div><button className="btn txt" onClick={() => del.current?.showModal()}>계정에 저장한 규칙 지우기</button>
    <dialog ref={out} aria-labelledby="lo"><div className="stack"><h2 id="lo">로그아웃</h2><p>이 기기에 있는 규칙은 어떻게 할까요? 계정에 저장한 규칙은 그대로 있습니다.</p>{here > 0 && <p className="note">이 기기에만 있는 글은 지우면 되살릴 수 없습니다.</p>}<button className="btn pri" disabled={busy} onClick={() => void leave(false)}>이 기기에 남기기</button><button className="btn" disabled={busy} onClick={() => void leave(true)}>이 기기에서 지우기</button><button className="btn txt" onClick={() => out.current?.close()}>닫기</button></div></dialog>
    <dialog ref={del} aria-labelledby="er"><div className="stack"><h2 id="er">계정의 규칙을 지울까요?</h2><p>계정에 저장한 규칙과 동의 내역을 지우고 로그아웃합니다. 되돌릴 수 없습니다. 이 기기의 규칙은 남습니다.</p><button className="btn" disabled={busy} onClick={async () => { setBusy(true); const ok = await erase(); setBusy(false); del.current?.close(); say(ok ? '계정의 규칙을 지웠습니다' : '지우지 못했어요. 연결을 확인해 주세요'); }}>지우기</button><button className="btn pri" onClick={() => del.current?.close()}>그대로 두기</button></div></dialog></section>;
}
