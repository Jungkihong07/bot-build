# AI 비서 아키텍처 — 진단 시점: {date}

## 1. 한 줄 요약

"폰 DM 1개 입구 → {Q4 라우팅 모드} → {활성 에이전트}개 에이전트 + {활성 MCP}개 MCP 결합"

---

## 2. 다이어그램 (ASCII)

```
폰 Discord ──DM──> 봇 (--channels 세션)
                    │
                    ├─ chat_id 확인 ({Q4 라우팅 모드})
                    │
                    └─> Claude (--channels 세션)
                         │
                         ├─ Q1 페르소나 ({Q1 톤} · {Q1 언어} · {Q1 길이})
                         ├─ Q3 권한 게이트 (자동/승인/금지)
                         │
                         └─> 에이전트 라우팅
                              │
                              ├─ 데이터 분석팀 (ga4 + sheets + ads)
                              ├─ 콘텐츠팀    (gmail + notion + buffer)
                              ├─ 리서치팀    (firecrawl + youtube)
                              ├─ 광고팀      (meta-ads + google-ads)
                              ├─ CRM팀       (gmail + ltv)
                              ├─ 디자인팀    (notion + figma)
                              └─ 운영팀      (discord-channels + scheduler)
```

---

## 3. 7 도메인 팀 매트릭스

| 팀 | 대표 에이전트 | 주력 MCP | Q2 매칭 |
|---|---|---|---|
| 데이터 분석 | weekly-report · ga4-html-report | ga4 · sheets | {Q2 매칭} |
| 콘텐츠 | email-newsletter · content-publisher | gmail · notion · buffer | {Q2 매칭} |
| 리서치 | research-trend · research-voc | firecrawl · youtube | {Q2 매칭} |
| 광고 | check-ads · analyze-meta | meta-ads · google-ads | {Q2 매칭} |
| CRM | cs-responder · ltv-analyzer | gmail · sheets | {Q2 매칭} |
| 디자인 | landing-copy · brand-voice | notion · figma | {Q2 매칭} |
| 운영 | orchestrator · daily-briefing | discord-channels | {Q2 매칭} |

---

## 4. 진단 결과 ({date})

- 활성 MCP: {N}종
- 우선 가동 에이전트 3개 (Q2 기반): {에이전트 목록}
- 채널 라우팅 모드 (Q4): {모드}
- settings.json 권한 패치: {완료/미완료}
- launchd 등록: {완료/미완료}

---

## 5. 한계 5가지

- 세션 의존 (`--channels` 활성 시만 봇 응답)
- `fetch_messages` 100개 한도
- 무인 cron 발송 → Webhook 별도 필요
- 채널 라우팅 90% (소프트 · Claude 룰 준수 의존)
- 권한 릴레이 승인자 = 페어링 발신자

---

## 6. 보강 권장

- [ ] 미설치 MCP 추가
- [ ] 미정의 에이전트 작성
- [ ] CLAUDE.md 라우팅 섹션 적용 (Q4 옵션 B/C)
- [ ] 호스팅 안정화 (`caffeinate` 또는 서버 이전)
