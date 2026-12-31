# Rule Keeper

AI 코딩 도구의 규칙 파일(CLAUDE.md, AGENTS.md, Cursor 규칙 등)과 스킬 파일(SKILL.md)을 점검하고, 고치고, 도구에 맞는 파일로 바꾸는 웹앱입니다. (PRJ-0252)

**바로 쓰기: https://rule-keeper.vercel.app** · [사용 방법](https://rule-keeper.vercel.app/guide)

![Rule Keeper](web/public/img/og.jpg)

## 할 수 있는 일
| 기능 | 내용 |
|---|---|
| 점검 | 어긋난 지시, 비밀 정보, 겹친 문장, 모호한 표현 등 10가지 기준. 줄 번호와 이유를 함께 보여 줌 |
| 고치기 | 버튼 한 번으로 고치고, 달라진 줄을 비교하고, 언제든 되돌리기 |
| 편집기 | 마크다운 원문과 미리보기, 문제를 줄과 칸으로 알려 주는 콘솔 |
| 변환 | AGENTS.md, CLAUDE.md, Cursor, Copilot, Gemini용 파일과 zip |
| 저장 | 규칙마다 최근 20개 버전과 메모, 백업 파일, 로그인하면 여러 기기에서 이어 쓰기 |
| 기본 규칙 | 바로 쓰는 규칙과 스킬 67개 |

정해진 기준으로만 점검하고 AI를 쓰지 않습니다. 점검은 브라우저 안에서 하며, 로그인하고 동의했을 때만 저장한 규칙을 계정에 올립니다.

## 실행
```bash
cd web
npm install
npm run dev      # http://localhost:3000
npm test         # 자동 시험
npm run build
```

## 폴더
| 위치 | 내용 |
|---|---|
| `web/` | 앱(Next.js, React, TypeScript) |
| `docs/` | [지금 설계서(v2.0)](docs/PRJ-0252_설계서_v2.0.md), [인수인계](docs/인수인계.md), 처음 설계서(v1) |
| `prototype/` | 개발 전에 승인받은 시안 |

기본 규칙 가운데 10개는 [github/awesome-copilot](https://github.com/github/awesome-copilot)(MIT)에서 가져왔습니다. 허가문은 `web/content/public/LICENSE`에 있습니다.
