export const SAMPLE = `# 쇼핑몰 프로젝트 규칙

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
const API = SAMPLE.replace('쇼핑몰 프로젝트', '사내 API').replace(/\n- 결제 시험 키.*/, '').replace(/\n\n## 배포$/, '');
export const SAMPLE_DOCS = [
  { id: 'sample-api', name: '사내 API 규칙', sample: true, v: [{ at: '', t: API }] },
  { id: 'sample-blog', name: '블로그 글쓰기 규칙', sample: true, v: [{ at: '', t: '# 블로그 규칙\n\n- 글은 한국어로 쓴다.\n- 제목은 30자 이하로 쓴다.\n- 올리기 전에 `npm run build`로 확인한다.' }] },
];
