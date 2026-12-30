import type { Metadata } from 'next';
import { IconLink, Top } from '@/components/ui';
export const metadata: Metadata = { title: '저장하는 정보' };
const L: [string, string[]][] = [
  ['로그인하지 않으면', ['규칙과 저장 기록은 쓰고 있는 기기의 브라우저에만 저장되고 서버로 보내지 않습니다.']],
  ['로그인하면 저장하는 것', ['계정: 이메일, 이름(별명), 프로필 사진 주소, 로그인 방법과 시각', '저장한 규칙과 스킬: 이름, 글, 저장 기록과 메모, 적용할 파일', '점검 기준(직접 정한 말 포함)과 쓰는 도구 설정', '키나 비밀번호로 보이는 값이 있는 글은 올리지 않습니다. 정해진 모양으로 찾기 때문에 놓칠 수 있으니 직접 확인해 주세요.', '저장하지 않은 글과 고친 기록은 올리지 않습니다.', '여러 기기에서 이어 쓰는 데에만 씁니다.']],
  ['보관하는 곳과 기간', ['Supabase의 서울 지역 서버에 보관하고, 화면은 Vercel이 보여 줍니다. 두 곳은 저장과 전송만 맡습니다.', '지우거나 동의를 거둘 때까지 보관합니다. 광고에 쓰거나 팔지 않습니다.', '본인만 자기 규칙을 읽고 고칠 수 있습니다.']],
  ['지우고 싶을 때', ['설정의 ‘계정에 저장한 규칙 지우기’를 누르면 규칙과 동의 내역을 바로 지웁니다.', '로그인 계정은 같은 운영자의 다른 서비스와 함께 써서 남아 있습니다. 계정까지 지우려면 아래로 알려 주세요.']],
  ['그 밖에', ['만 14세 미만은 로그인할 수 없습니다. 로그인 없이 쓸 수 있습니다.', '내 정보를 보거나, 고치거나, 지우거나, 쓰지 말라고 요청할 수 있습니다.']]];
export default function Page() {
  return <main><Top title="저장하는 정보" left={<IconLink i="back" label="설정으로" href="/settings" />} /><div className="nar stack">{L.map(([t, x]) => <section className="card stack" key={t}><h2>{t}</h2><ul className="how">{x.map(y => <li key={y}>{y}</li>)}</ul></section>)}<section className="card stack"><h2>문의</h2><p>운영자 정지현, <a className="u" href="mailto:mujuk73@gmail.com">mujuk73@gmail.com</a></p><small>2026년 12월 31일부터 적용</small></section></div></main>;
}
