---
name: bot-build
description: |
  Discord Channels 연결된 봇을 **"내 업무 비서"** 로 발전시키는 인터랙티브 설계 스킬.
  3 질문 (페르소나·업무·권한) → 봇 페르소나 카드 + 우선 가동 에이전트 3개 + 승인 정책 + 필요 MCP 매트릭스 + 비서 구축 문서 자동 도출.

  자동 호출 트리거:
  - "나만의 봇 구축" / "내 봇 구축" / "내 봇 만들기"
  - "AI 비서 구축" / "마케팅 비서 시작"
  - "디스코드 봇 사용법" / "봇 운영 가이드"
  - "봇 페르소나 정하기" / "내 비서 설계 시작"

  선행: Discord Channels 셋업 완료 (`discord-channels-setup` 스킬)

  산출물:
  - ① `outputs/{YYYY-MM-DD}/bot-design/{date}-my-bot-spec.md`
  - ② `~/.claude/channels/discord/OPERATIONS.md`
  - ③ (옵션) `agents/AI-비서-아키텍처.md`
  - ④ `.claude/settings.json` 권한 패치
  - ⑤ `~/Library/LaunchAgents/` launchd plist
---

# 내 봇 구축 (Discord Channels 비서 설계)

<instructions>
5-PHASE 흐름으로 봇 비서를 설계하고 설치한다.
각 STEP 은 순서대로 실행. 사용자 확인이 필요한 게이트에서 잠깐 멈추고 y/n 을 받는다.
프리셋(A~H) 선택 시 STEP 4 로 즉시 점프. 자유 설계(Z) 선택 시 STEP 1~3 순서대로 진행.
</instructions>

---

## STEP -1 · Pre-flight 체크 (시작 멘트 전 필수 자동 실행)

`preflight.md` 를 Read 하여 4가지 체크(symlink · 토큰 · chatId · dmPolicy)를 순서대로 실행한다.
모두 통과하면 `✅ Pre-flight 체크리스트 통과 (4/4)` 출력 후 아래로 진행.

---

## 🎬 시작 멘트

5-PHASE 구조(기획→제안→MCP→설치→채널연동)와 프리셋 라인업(A~H + Z)을 표 형태로 안내한다.
소요 시간 · 산출물 5종 · 공통 기본 기능(매일 07:00 알림)을 포함한다.
마지막에 `시작할까요? (y / n)` 로 확인.

---

## STEP 0 · Discord ↔ Claude 양방향 연결 점검

<checks>
```bash
# 1. 봇 토큰
ls ~/.claude/channels/discord/.env 2>/dev/null && echo "✅ 토큰 OK" || echo "❌ 없음"

# 2. access 정책
python3 -c "import json,pathlib; d=json.loads(pathlib.Path.home().joinpath('.claude/channels/discord/access.json').read_text()); print('dmPolicy:', d.get('dmPolicy'))"

# 3. --channels 세션
ps aux | grep "claude --channels" | grep -v grep | awk '{print "✅ PID", $2}' || echo "❌ 세션 없음"
```

4번 — 양방향 도구 5개 노출 여부는 현재 세션 도구 목록에서 직접 확인:
`mcp__plugin_discord_discord__reply / react / edit_message / fetch_messages / download_attachment`
</checks>

5개 도구가 모두 보이면 양방향 연결 정상. 하나라도 없으면:
- 세션 없음 → `claude --channels plugin:discord@claude-plugins-official` 새 터미널에서 재시작
- 토큰 없음 → `discord-channels-setup` 스킬 호출

`→ STEP 0.5 인벤토리 스캔 진행할까요? (y)` 로 확인.

---

## STEP 0.5 · 자동 인벤토리 스캔

다음 5가지를 자동 스캔하고 표로 출력:
1. OS / 셸 / 작업 디렉토리
2. Discord 봇 상태 (토큰 길이만 · 값 노출 X · 정책 · 페어링 수)
3. 에이전트 인벤토리 (`find agents -name "*.md" | wc -l`)
4. 스킬 인벤토리 (`find skills -name "SKILL.md" | wc -l` + `~/.claude/skills/`)
5. 활성 MCP (현재 세션 도구 prefix 목록)

`계속 (y) / 인벤토리만 박제 (skip)` — skip 은 STEP 5.5 로 점프.

---

## STEP 0.7 · 프리셋 선택 또는 자유 설계

`presets.md` 를 Read 하여 A~H 프리셋 목록을 표시한다.
각 프리셋마다 한 줄 요약(매일/매주/즉시 업무 + 활용 MCP + 적합 대상)을 보여준다.

```
답변 (A / B / C / D / E / F / G / H / Z) :
```

- **A~H** → `presets.md` 에서 해당 프리셋 Q1~Q4 값 자동 채움 → **STEP 4 점프**
- **Z** → STEP 1 (Q1 인터뷰) 진행

---

## STEP 1 · Q1 · 봇 페르소나

사용자에게 질문:
> "봇은 누구의 비서이고, 말투는 어떻게? (예: 나 한 명 · 부하직원 톤 · 한국어)"

답변에서 추출: 비서 대상 / 톤 / 언어 / 길이 기본값 / 강조 표현
추출 결과를 표로 확인받고 `(y) / 수정 (n)`.

---

## STEP 2 · Q2 · 업무 3개

사용자에게 질문:
> "1주일 동안 봇이 대신해줬으면 하는 일 3개? (매일 / 매주 / 즉시 알림)"

각 업무마다 자동 도출: 트리거 · 필요 MCP · 호출 도구 · 출력 채널 · 기존 에이전트 매핑
(`presets.md` 의 MCP 키워드 매핑 + 에이전트 매핑 표 참조)

미설치 MCP 발견 시: `⚠️ {MCP명} 미설치 → mcp설치 스킬 호출`

도출 결과(업무 3개 · 트리거 · MCP · 에이전트) 확인받고 `(y) / 수정 (n)`.

---

## STEP 3 · Q3 · 권한 정책

사용자에게 질문:
> "어디까지 알아서 해도 되고, 뭐는 물어봐야 해? (자동 OK / 승인 필요 / 금지)"

답변을 MCP 도구 prefix 단위로 매핑:
- 자동 OK → `allow` (settings.json)
- 승인 필요 → 권한 릴레이 (폰 ✅/❌)
- 금지 → `deny` (settings.json)

⚠️ 위험 도구(예산 변경 · 발송 · 삭제)는 자동 OK 에서 제외 권고.

결과 표 확인받고 `(y) / 수정 (n)`.

---

## STEP 3.5 · Q4 · 채널 라우팅 (선택)

> "DM 1개로 통합 (A) / 채널별 기능 분리 (B) / 하이브리드 (C) / skip"

- **A / skip** → 다음 STEP 진행
- **B / C** → `access.json` 의 groups 에서 등록된 채널 ID 자동 추출, 매칭 안 되면 사용자에게 ID 요청
  - 라우팅 표 작성 후 `marketing-os/CLAUDE.md` 말미에 `## Discord 채널 라우팅` 섹션 자동 패치
  - ⚠️ 소프트 라우팅 한계 90% — 위험 작업은 Q3 deny 로 보강

결과 확인받고 `(y) / 수정 (n) / skip`.

---

## STEP 4 · 종합 분석 + 비서 구축 문서 도출

Q1~Q4 (또는 프리셋 자동 채움) 를 종합하여 다음을 도출:
1. **봇 페르소나 카드** — 이름 · 대상 · 톤 · 언어 · 길이 · 시그니처 어구
2. **우선 가동 에이전트 3개** — 트리거 · MCP · 산출물 · 에이전트 매핑 · 즉시/1주/1개월 분류
3. **승인 정책 표** — 자동/승인/금지 도구 prefix
4. **채널 라우팅 표** (Q4 옵션 B/C 시만)
5. **필요 MCP 매트릭스** — 활성/미설치 구분
6. **구현 우선순위** — 오늘 / 1주 / 1개월

---

## STEP 5 · 산출물 저장

저장 위치: `outputs/{YYYY-MM-DD}/bot-design/{date}-my-bot-spec.md`

추가 저장 옵션:
- A. 로컬 파일만 (기본)
- B. + 노션 페이지 (Notion MCP 활성 시)
- C. + Discord DM 으로 "비서 설계 완료" 푸시
- D. + Gmail Draft

`templates/my-bot-spec.md` 를 Read 하여 Q1~Q4 분석 결과로 채운 뒤 저장.

---

## STEP 5.5 · 추가 산출물 박제

```
A. OPERATIONS.md 만 (필수 추천)
B. OPERATIONS.md + AI-비서-아키텍처.md
C. + Notion 미러링

답변 (A / B / C) :
```

- **OPERATIONS.md** → `templates/OPERATIONS.md` Read 후 Q1~Q4 로 채워 `~/.claude/channels/discord/OPERATIONS.md` 저장
- **AI-비서-아키텍처.md** → `templates/architecture.md` Read 후 채워 `agents/AI-비서-아키텍처.md` 저장
- **Notion 미러링** → 위 두 산출물을 Notion MCP 로 페이지 3개 생성

---

## STEP 5.7 · 봇 설치 자동화

### settings.json 권한 패치

Q3 자동 OK / 금지 목록 기반으로 `.claude/settings.json` 에 allow/deny 머지.
기존 파일 있으면 `.bak.{date}` 백업 후 머지 (덮어쓰기 X).

```json
{
  "permissions": {
    "allow": ["<Q3 자동 OK 도구 목록>"],
    "deny":  ["<Q3 금지 도구 목록>"]
  }
}
```

### launchd plist 자동 작성 (macOS)

Q2 의 매일·매주 업무 → plist 자동 생성:
```bash
~/Library/LaunchAgents/com.marketing-os.daily-briefing.plist   # 매일 07:00
~/Library/LaunchAgents/com.marketing-os.weekly-report.plist    # 매주 월 07:00
```

활성화:
```bash
launchctl load ~/Library/LaunchAgents/com.marketing-os.daily-briefing.plist
launchctl load ~/Library/LaunchAgents/com.marketing-os.weekly-report.plist
launchctl list | grep marketing-os
```

Windows 분기: `schtasks /create ...` 자동 생성.

### cron 등록 (즉시 알림 폴링)

```bash
( crontab -l 2>/dev/null; echo "0 * * * * cd $MARKETING_OS && claude -p 'check-ads 실행'" ) | crontab -
```

### 설치 검증

```bash
cat .claude/settings.json | python3 -m json.tool
launchctl list | grep marketing-os
crontab -l | grep check-ads
```

`✅ settings.json / ✅ launchd N개 / ✅ cron 1개` 확인 후 `PHASE 5 진행할까요? (y / n)`.

---

## STEP 6 · 디스코드 채널 연동 + 첫 가동 검증

### 필요 채널 확인

Q4 옵션 A / skip → 채널 추가 불필요. DM 만 사용.
Q4 옵션 B/C → 채널 ID 목록 확인. 없으면 사용자에게 안내:
> Discord 설정 → 고급 → 개발자 모드 ON → 채널 우클릭 → '채널 ID 복사'

### access.json 자동 패치

```bash
python3 -c "
import json, pathlib, sys, shutil
from datetime import datetime
p = pathlib.Path.home() / '.claude/channels/discord/access.json'
shutil.copy(p, str(p) + '.bak.' + datetime.now().strftime('%Y%m%d-%H%M%S'))
data = json.loads(p.read_text())
data['groups'][sys.argv[1]] = {'requireMention': True, 'allowFrom': []}
p.write_text(json.dumps(data, indent=2))
print(f'✅ 채널 추가: {sys.argv[2]} ({sys.argv[1]})')
" "$CHANNEL_ID" "$CHANNEL_NAME"
```

채널 추가 후 `--channels` 세션 재시작 필수.

### 첫 가동 검증

폰 Discord DM 에서 Q2 첫 번째 업무 발화 → 30초 내 봇 답신 확인.
Q4 옵션 B/C: 범위 밖 요청 → `"이 채널에서는 {허용 기능}만 가능합니다"` 거부 확인.

```
✅ 봇 30초 내 응답  ✅ 라우팅 거부 (B/C)  ✅ 응급 명령 동작
답변 (y / 일부 / n) :
```

`일부 / n` → 트러블슈팅 표 참조.

### 완료 안내

5 PHASE 완료 후: OPERATIONS.md 위치 안내 + launchd 상태 확인 명령 + 첫 주 점검 항목 안내.

---

## 재호출 시 PHASE 점프

이미 봇 셋업 완료 후 재호출 시:
```
1. 처음부터 (전체 5 PHASE)
2. PHASE 3 만 — 새 MCP 추가·안내
3. PHASE 4 만 — 권한·자동화 갱신
4. PHASE 5 만 — 새 디스코드 채널 추가
5. OPERATIONS.md 갱신만
```

---

## 트러블슈팅

| 증상 | 원인 | 해결 |
|---|---|---|
| 답변이 추상적 ("아무거나") | 선호 미정 | 예시 2~3개 보여주며 되묻기 |
| MCP 매핑 실패 | 미설치 | `mcp설치` 또는 `mcp설치-전체` 스킬 호출 |
| 권한 너무 넓음 | 위험 도구 자동 허용 | 예산 변경·발송·삭제는 승인 또는 금지 강제 안내 |
| outputs 폴더 없음 | 신규 환경 | `mkdir -p outputs/{date}/bot-design/` 자동 생성 |
| 노션 생성 실패 | Notion MCP 미활성 | Claude.ai → Settings → Connectors → Notion 연결 |
| 봇 응답 없음 | `--channels` 세션 종료 | `claude --channels plugin:discord@claude-plugins-official` 재시작 |
| 채널 라우팅 무시 | CLAUDE.md 패치 누락 | 라우팅 섹션 재명시 · 위험 작업은 deny 보강 |
| 채널 ID 모름 | 개발자 모드 OFF | 사용자 설정 → 고급 → 개발자 모드 ON |

---

## 메모리·문서 연결

- 페르소나 결과 → `bot-persona.md` 메모리 저장 권장 (타 에이전트 톤 통일 기준)
- Q1~Q3 원본 → `{date}-bot-design-raw.md` 보존 (재설계 참조)
- 본 스킬은 `discord-channels-setup` 의 자연스러운 후속
- Part 10 AX 시스템 30개 에이전트 중 첫 3개를 결정하는 게이트 역할
