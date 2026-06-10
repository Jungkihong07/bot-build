# AI 비서 아키텍처 — 진단 시점: 2026-06-10

## 1. 한 줄 요약

"폰 DM 1개 입구 → 채널 분리(옵션 B, 예정) → 3개 에이전트 + 3개 MCP 결합"

---

## 2. 다이어그램 (ASCII)

```
폰 Discord ──DM──> 봇 (--channels 세션)
                    │
                    ├─ chat_id 확인 (채널 분리 옵션 B · 예정)
                    │
                    └─> Claude (--channels 세션)
                         │
                         ├─ Q1 페르소나 (부하직원 보고형 · 한국어+영문 혼용 · 8줄)
                         ├─ Q3 권한 게이트 (자동/승인/금지)
                         │
                         └─> 에이전트 라우팅
                              │
                              ├─ 리서치팀    [활성] research-trend / research-competitor
                              │               → firecrawl (scrape · search)
                              │               → 매일 07:00 + 매시간 폴링
                              │
                              ├─ 콘텐츠팀   [활성] email-newsletter / SNS 소재
                              │               → gmail (create_draft) + buffer (draft_post)
                              │               → 매주 월 07:00
                              │
                              └─ 기타 팀    [대기] 추후 MCP 추가 시 확장
```

---

## 3. 7 도메인 팀 매트릭스

| 팀 | 대표 에이전트 | 주력 MCP | Q2 매칭 |
|---|---|---|---|
| 데이터 분석 | weekly-report · ga4-html-report | ga4 · sheets | 미사용 |
| 콘텐츠 | email-newsletter · SNS 소재 | gmail · buffer | ✅ 주간 뉴스레터 |
| 리서치 | research-trend · research-competitor | firecrawl | ✅ 매일 수집 + 즉시 알림 |
| 광고 | check-ads · analyze-meta | meta-ads · google-ads | 미사용 |
| CRM | cs-responder · ltv-analyzer | gmail · sheets | 미사용 |
| 디자인 | landing-copy · brand-voice | notion · figma | 미사용 |
| 운영 | orchestrator · daily-briefing | discord-channels | 기반 인프라 |

---

## 4. 진단 결과 (2026-06-10)

- 활성 MCP: 1종 (gmail · claude.ai 연동)
- 미설치 MCP: 2종 (firecrawl · buffer)
- 우선 가동 에이전트 3개: `research-trend`, `research-competitor`, `email-newsletter`
- 채널 라우팅 모드: 옵션 B (채널 분리 · 예정, DM 통합 중)
- settings.json 권한 패치: ✅ 완료
- launchd 등록: ✅ 완료 (2종)
- cron 등록: ✅ 완료 (매시간 폴링)

---

## 5. 한계 5가지

- 세션 의존 (`--channels` 활성 시만 봇 응답)
- `fetch_messages` 100개 한도
- 무인 cron 발송 → Webhook 별도 필요
- 채널 라우팅 90% (소프트 · Claude 룰 준수 의존)
- 권한 릴레이 승인자 = 페어링 발신자

---

## 6. 보강 권장

- [ ] firecrawl MCP 설치 (`/oh-my-claudecode:mcp-setup`)
- [ ] buffer MCP 설치 (`/oh-my-claudecode:mcp-setup`)
- [ ] `#콘텐츠` / `#알림` 채널 ID 확보 후 access.json 패치
- [ ] CLAUDE.md Discord 채널 라우팅 섹션 명시
- [ ] 호스팅 안정화 (`caffeinate` 또는 서버 이전)
