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
/* 기본으로 들어 있는 규칙. content/에서 scripts/build-library.mjs로 만든다 */
import LIB from './library.json';
import type { Doc } from './store';
export const CATS = [['tech', '기술'], ['work', '작업'], ['skill', '스킬'], ['biz', '업무']] as const;
export const SAMPLE_DOCS: Doc[] = (LIB as { id: string; cat: string; name: string; globs: string; t: string; src?: string }[]).map(({ id, cat, name, globs, t, src }) => ({ id, name, sample: true, cat, globs, kind: cat === 'skill' ? 'skill' : 'rule', ...(src && { src }), v: [{ at: '', t }] }));
