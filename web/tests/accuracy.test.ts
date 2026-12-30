/* 점검 정확도. 앞은 찾아야 하는 것, 뒤는 찾으면 안 되는 것 */
import { expect, test } from 'vitest';
import { check, mask, type RuleId } from '../lib/core';
const has = (id: RuleId, t: string) => check(t).some(f => f.id === id);
const HIT: [RuleId, string][] = [
  ['conflict', '- pnpm을 사용한다.\n- 새 패키지는 `npm install`로 넣는다.'], ['conflict', '- Use pnpm for everything.\n\n```\nyarn install\n```'], ['conflict', '- 패키지 도구는 yarn만 쓴다.\n- 시험은 bun test로 돌린다.'],
  ['conflict', '- 들여쓰기는 공백 2칸\n- 들여쓰기는 탭으로 한다.'], ['conflict', '- Indent with 2 spaces.\n- Always use tabs for indentation.'], ['conflict', '- 주석은 한국어로 쓴다.\n- 코드 주석은 영어로 작성한다.'],
  ['conflict', '- 커밋 메시지는 한글로 쓴다.\n- 커밋 메시지는 영어로 쓴다.'], ['conflict', '- 답변은 한국어로 한다.\n- Always respond in English.'], ['conflict', '- 문자열은 작은따옴표를 쓴다.\n- 문자열은 큰따옴표로 감싼다.'],
  ['conflict', '- 화면 상태 관리는 Redux 라이브러리를 사용한다.\n- 화면 상태 관리는 Redux 라이브러리를 사용하지 말 것.'], ['conflict', '- Commit directly to the main branch.\n- Never commit directly to the main branch.'],
  ['dup', '- 버튼은 공통 컴포넌트를 재사용한다.\n- 버튼은 공통 컴포넌트를 재사용하세요.'], ['dup', '- 커밋 전에 시험을 모두 실행한다.\n- 시험은 커밋 전에 모두 실행합니다.'], ['dup', '- Run all tests before committing.\n- Before committing, run all the tests.'],
  ['vague', '- 코드는 깔끔하게 쓴다.'], ['vague', '- 오류를 적절하게 처리한다.'], ['vague', '- 되도록 짧게 쓴다.'], ['vague', '- Write clean code.'], ['vague', '- Follow best practices.'], ['vague', '- Handle errors properly.'], ['vague', '- Be helpful and accurate.'], ['vague', '- 예외를 잘 처리한다.'],
  ['secret', '키는 sk-abc123def456ghi789jkl'], ['secret', 'token: ghp_abcdefghij0123456789ABCD'], ['secret', '비밀번호: hunter2024!'], ['secret', 'DB: postgres://admin:s3cr3tpw@db.internal:5432/app'], ['secret', '슬랙 xoxb-1234567890-abcdefghij'], ['secret', '- 서버는 192.168.10.24:8080'], ['secret', 'AKIAIOSFODNN7ABCDEFG'],
  ['empty', '## 배포\n\n## 시험\n- 가'], ['empty', '# 규칙\n- 가\n## 끝'], ['size', '- 가\n'.repeat(201)], ['cmd', '- 화면은 작게 나눈다.']];
const MISS: [RuleId, string][] = [
  ['conflict', '- pnpm을 쓴다.\n- npm 패키지는 새로 만들지 않는다.\n- npm 레지스트리에 배포한다.'], ['conflict', '- Use pnpm.\n- Do not use npm.'], ['conflict', '- Use `pnpm`.\n- Published npm packages live in packages/.'], ['conflict', '- pnpm install 또는 npm install을 쓴다.\n- pnpm을 쓴다.'], ['conflict', '- npm install -g pnpm\n- pnpm install'],
  ['conflict', '- 파이썬 들여쓰기는 공백 4칸\n- 들여쓰기는 공백 2칸'], ['conflict', '- 화면의 탭은 네 개로 한다.\n- 들여쓰기는 공백 2칸'], ['conflict', '- 주석은 한국어로 쓴다.\n- 화면 글은 영어도 지원한다.'], ['conflict', '- 화면에 보이는 문자열은 큰따옴표를 쓴다.\n- 나머지는 작은따옴표를 쓴다.'], ['conflict', '- 새 버튼을 만들지 말 것.\n- 새 화면을 만들면 시험을 추가한다.'],
  ['dup', '- `src/api/` - 서버 코드 모음\n- `src/web/` - 화면 코드 모음'], ['dup', '| 가 | 나 | 다 |\n| 가 | 나 | 라 |'], ['dup', '- `pnpm test:unit` - 시험을 실행한다\n- `pnpm test:e2e` - 시험을 실행한다'], ['dup', '예시:\n- 가\n\n예시:\n- 나'], ['dup', '- 화면 파일은 app 폴더에 둔다.\n- 시험 파일은 tests 폴더에 둔다.'],
  ['vague', '- 확인되면 저장이 되도록 한다.'], ['vague', '- 읽기가 불가능하면 이유를 적는다.'], ['vague', '- 적절한 로그 단계(`warn`, `error`)를 고른다.'], ['vague', '- Restart the server as needed.'], ['vague', '- Look up best practices in the docs.'],
  ['secret', 'qpdf --password=mypassword in.pdf'], ['secret', 'password: string'], ['secret', 'API_KEY=your-api-key-here-123'], ['secret', 'token = getToken(user1)'], ['secret', '- sk-learn-style-estimator-interface를 따른다'], ['secret', 'postgres://user:password@localhost/db'], ['secret', '비밀번호: 8자 이상으로 받는다'],
  ['empty', '# 규칙\n## 화면\n- 가'], ['size', '- 가\n'.repeat(200)], ['cmd', '- 끝나면 `npm run build`를 실행한다.'], ['cmd', '```\npnpm test\n```']];
test.each(HIT)('찾는다 %s: %s', (id, t) => expect(has(id, t)).toBe(true));
test.each(MISS)('찾지 않는다 %s: %s', (id, t) => expect(has(id, t)).toBe(false));
test('비밀 값은 지우면 다시 걸리지 않고 이름은 남는다', () => { for (const [id, t] of HIT) if (id === 'secret') { const m = mask(t); expect([t, has('secret', m)]).toEqual([t, false]); } expect(mask('비밀번호: hunter2024!')).toBe('비밀번호: [환경 변수로 관리]'); expect(mask('postgres://admin:s3cr3tpw@db')).toBe('postgres://admin:[환경 변수로 관리]@db'); });
