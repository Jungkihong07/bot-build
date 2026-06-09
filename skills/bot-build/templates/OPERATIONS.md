# 봇 운영 매뉴얼 — OPERATIONS.md ({date})

> 프리셋: {preset} · {preset_name}
> 봇 페르소나: {Q1 시그니처} · {Q1 톤} · {Q1 언어} · {Q1 길이}

---

## 1. 봇 호출 시작

- 폰 Discord → 본인 DM (페어링된 계정으로)
- 정책: allowlist (본인 1명 · allowFrom 등록됨)

---

## 2. 자주 쓰는 발화 (Q2 기반 자동 채움)

{Q2 답변 + 활성 MCP 기반으로 15~20개 생성. 아래는 프리셋 A 예시}

### 📅 일정 관련
| 발화 | 동작 | MCP |
|---|---|---|
| 오늘 일정 알려줘 | 오늘 전체 일정 | calendar `list_events` |
| 내일 일정 뭐 있어? | 내일 일정 조회 | calendar `list_events` |
| 이번 주 일정 요약해줘 | 주간 일정 | calendar `list_events` |
| 다음 주 월 오후 2시 미팅 잡아줘 | 일정 생성 (승인 후) | calendar `create_event` |

### 📧 메일 관련
| 발화 | 동작 | MCP |
|---|---|---|
| 오늘 새 메일 알려줘 | 오늘 수신 요약 | gmail `search_threads` |
| 중요 메일 있어? | is:important 필터 | gmail `search_threads` |
| 안 읽은 메일 정리해줘 | is:unread 분류 | gmail `search_threads` |
| 답장 초안 써줘 | Draft 작성 | gmail `create_draft` |

### 📊 종합 / 기타
| 발화 | 동작 |
|---|---|
| 오늘 브리핑해줘 | 일정 + 메일 통합 요약 |
| 지난주 정리해줘 | 지난주 회의 + 미답신 메일 |
| 지금 뭐 할 수 있어? | 현재 가능 기능 안내 |

---

## 3. 권한 승인 흐름 (Q3 기반)

| 영역 | 동작 |
|---|---|
| 자동 OK | 즉시 실행 + 결과 답신 |
| 승인 필요 | 폰 권한 릴레이 ✅ 클릭 후 실행 |
| 금지 | "이 작업은 금지 정책입니다" 응답 |

**승인 필요:** {Q3 승인 목록}
**금지:** {Q3 금지 목록}

---

## 4. 봇이 답 안 할 때 (3분 진단)

1. Discord 멤버 리스트에서 봇 🟢 온라인 확인
2. PC 에서 `ps aux | grep "claude --channels"` 세션 확인
3. `cat ~/.claude/channels/discord/access.json` 페어링 확인
4. `~/.claude/channels/discord/.env` 토큰 존재 확인

---

## 5. 응급 명령 카드

```bash
# 봇 재시작
claude --channels plugin:discord@claude-plugins-official

# 정책 확인
cat ~/.claude/channels/discord/access.json | python3 -m json.tool

# allowlist 보안 강화
# Claude Code 에서: /discord:access policy allowlist

# launchd 자동화 상태 확인
launchctl list | grep marketing-os
```

---

## 6. 호스팅 (노트북 닫으면 봇 죽음)

- **맥북 열어둔 채로**: `caffeinate -dis &` + Claude Code 실행
- **launchd plist**: `~/Library/LaunchAgents/com.marketing-os.daily-briefing.plist` 등록됨
- 완전 자동화: 맥북 켜져 있으면 07:00 자동 실행

---

## 7. 다음 단계 (봇 확장)

- MCP 추가 설치 후 프리셋 전환 가능 (`bot-build` 스킬 재호출)
- 새 발화 등록: 본 § 2 에 1줄 추가
- 채널 라우팅 분리: `bot-build` 스킬 재호출 → PHASE 5
