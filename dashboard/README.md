# Bot Build Dashboard

`bot-build` 스킬의 Q1~Q4 흐름을 웹 위저드로 실행하는 Next.js 대시보드입니다.

## 실행

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000`을 열고 5단계를 진행합니다.

## 검증

```bash
npm test
npm run lint
npm run build
npm run e2e
```

`검증 생성` 버튼은 실제 Claude/launchd를 호출하지 않고 `outputs/{date}/bot-design/`에 봇 설계서, 운영 매뉴얼, 런타임 매니페스트, settings patch preview, launchd preview를 생성하고 파일 내용을 검증합니다. `실제 배포` 버튼은 사전검사 통과 후에만 `claude -p`로 `bot-build` 스킬 배포 프롬프트를 실행합니다.

E2E 검증은 Playwright Chromium으로 프리셋 선택, 라우팅 툴팁, 권한 입력, 검증 생성, 산출물 파일 내용을 한 번에 확인합니다.

## 선행 조건

- Claude Code CLI
- `~/.claude/skills/bot-build` 스킬 링크
- `~/.claude/channels/discord/.env`의 `DISCORD_BOT_TOKEN`
- `~/.claude/channels/discord/access.json` allowlist 설정
