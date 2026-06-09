# 프리셋 A-H 자동 채움 값

> STEP 0.7 에서 선택한 프리셋에 해당하는 행을 읽어 Q1~Q4 를 자동 채움.
> 이후 STEP 4 (종합 분석) 로 즉시 점프.

<presets>

## A · 일정·메일 매니저 ⭐ (추천 · gmail + calendar 만)
- **Q1** 단일 사용자 · 부하직원 보고형 · 한국어 · 5줄 이내 · 이모지 절제
- **Q2 매일** 일정+메일 통합 브리핑 · 07:00 · `list_events(today)` + `search_threads(newer_than:1d)`
- **Q2 매주** 지난주 회의 요약 + 미답신 메일 · 월 07:00
- **Q2 즉시** VIP 메일 도착 · 일정 변경·취소 알림
- **Q3 자동** `list_*` · `search_*` · `get_*` · `read_*`
- **Q3 승인** 메일 발송 · 일정 생성·수정 · 참석자 추가
- **Q3 금지** 메일 삭제 · 일정 삭제 · 회의 취소
- **Q4** 옵션 A (DM 통합)

## B · 마케팅 매니저 (광고·매출 · meta-ads + google-ads + sheets + gmail)
- **Q1** 마케터 · 부하직원 보고형 · 한국어+영문 데이터 · 5줄+숫자 강조
- **Q2 매일** `daily-briefing` · 07:00 · 어제 ROAS + 매출 시트 + CS 메일
- **Q2 매주** `weekly-report` + `integrated-ad-report` · 월 07:00 · GA4 + 3매체 + LTV
- **Q2 즉시** `check-ads` · 매시간 · ROAS < 2.0 또는 -30% 급락
- **Q3 자동** 광고 인사이트·시트 read·메일 search
- **Q3 승인** 메일 발송 · CS 답신 · 일정 생성
- **Q3 금지** 광고 예산 변경 · 캠페인 일시중지·삭제
- **Q4** 옵션 A 또는 B (#광고·#CS 분리)

## C · 콘텐츠 매니저 (트렌드·뉴스레터 · firecrawl + gmail + notion + buffer)
- **Q1** 콘텐츠 제작자 · 친근한 어시스턴트 · 한국어 · 본문 길게
- **Q2 매일** `research-trend` + `research-competitor` · 07:00 · 트렌드 키워드 + 경쟁사 변경
- **Q2 매주** `email-newsletter` + `send-newsletter` · 월 07:00 · Gmail Draft → 승인 → 발송
- **Q2 즉시** `research-competitor` · 매시간 · 경쟁사 사이트·SNS 변경
- **Q3 자동** 트렌드 조회 · Draft 작성 · 노션 fetch
- **Q3 승인** 발송 · SNS 게시 (Buffer) · 노션 페이지 생성
- **Q3 금지** 브랜드 보이스 변경 · 콘텐츠 삭제
- **Q4** 옵션 B (#콘텐츠 전용 + DM 백업)

## D · 리서치 인텔리전스 (Part 4 · firecrawl + youtube + sheets + notion)
- **Q1** 시장 리서치 담당·CMO · 분석가형 · 한국어+영문 출처 · 표+5줄
- **Q2 매일** `competitor-monitor` + `trend-scanner` · 07:00 · 경쟁사 + 트렌드
- **Q2 매주** `voc-analyzer` + `seo-keyword-research` + `ad-reference-collector` · 월 07:00
- **Q2 즉시** `competitor-monitor` · 매시간 · 가격 변경·신상품·SNS 변경
- **Q3 자동** 경쟁사·트렌드·VoC 조회·분석
- **Q3 승인** 노션 페이지 생성 · 보고서 게시
- **Q3 금지** 외부 사이트 자동 액션·구매
- **Q4** 옵션 B (#리서치 + DM)

## E · 콘텐츠 파이프라인 (Part 3+5 · gmail + notion + buffer + figma)
- **Q1** 콘텐츠 마케터 · 브랜드 보이스 적용 · 한국어 · 본문 길게+카피 짧게
- **Q2 매일** `content-calendar` · 07:00 · 오늘·내일 예약 + 어제 성과
- **Q2 매주** `email-newsletter` + `ad-copy-ab` + `quality-reviewer-6axis` · 월 07:00
- **Q2 즉시** `quality-reviewer-6axis` · 발행 직전 · 품질 < 3.5 또는 가이드라인 위반
- **Q3 자동** 콘텐츠 Draft · 캘린더 조회 · 6축 점수
- **Q3 승인** 발송 · SNS 게시 · 노션 생성 · Figma 작업
- **Q3 금지** 브랜드 가이드 변경 · 콘텐츠 삭제
- **Q4** 옵션 B (#콘텐츠 + #발행 분리)

## F · 광고 옵스 (Part 6 · meta-ads + google-ads + naver-ads + notion)
- **Q1** 퍼포먼스 마케터 · 데이터 보고형 · 한국어+영문 캠페인명 · 3줄+표
- **Q2 매일** `analyze-meta` + `analyze-google-ads` + `analyze-naver-ads` · 07:00 · 3매체 ROAS+CPA
- **Q2 매주** `integrated-ad-report` + `analyze-abtest` · 월 07:00 · 통합 HTML+A/B
- **Q2 즉시** `check-ads` · 매시간 · ROAS < 2.0 · -30% 급락 · CPA 초과
- **Q3 자동** 광고 조회·분석·인사이트·A/B 통계
- **Q3 승인** 콘셉트 변경 · A/B 시작 · 신규 캠페인 생성
- **Q3 금지** 예산 변경 · 캠페인 일시중지·삭제
- **Q4** 옵션 B (#광고 + #알림 분리)

## G · GA4 데이터 분석 (Part 7 · ga4 + notion + sheets)
- **Q1** 데이터 분석가 · 분석가형 (이상치 강조) · 한국어+영문 메트릭 · 표+차트
- **Q2 매일** `ga4-analyzer` · 07:00 · 어제 트래픽·전환·이탈률
- **Q2 매주** `ga4-html-report` + `ga4-notion-publisher` · 월 07:00 · HTML 리포트+노션
- **Q2 즉시** `ga4-analyzer` · 매시간 · 전환율 -50% 급락·트래픽 급변·결제 이탈
- **Q3 자동** GA4 모든 조회·리포트 작성
- **Q3 승인** 노션 페이지 게시 · HTML 외부 공유
- **Q3 금지** GA4 설정 변경 · 이벤트 삭제
- **Q4** 옵션 B (#분석 + DM)

## H · CRM 리텐션 (Part 8 · gmail + sheets + notion)
- **Q1** CS 매니저 · 친절한 보고형 · 한국어 · 5줄+발신자 강조
- **Q2 매일** `cs-responder` · 07:00 · CS 메일 분류(긴급/환불/일반/스팸)+Draft+VIP
- **Q2 매주** `ltv-analyzer` + `customer-data-unifier` · 월 07:00 · LTV+이탈위험+리텐션
- **Q2 즉시** `cs-responder` · 메일 도착 즉시 · 컴플레인·VIP·결제 오류 (승인 게이트)
- **Q3 자동** CS 조회·분류·LTV 분석·Draft 작성
- **Q3 승인** 메일 발송 · VIP 답신 · 환불 처리
- **Q3 금지** 고객 데이터 삭제 · 메일 일괄 발송 (10건+)
- **Q4** 옵션 B (#CS + #VIP 분리)

</presets>

---

## MCP 키워드 매핑

| 키워드 | MCP | 도구 |
|---|---|---|
| 광고·ROAS·CPA | meta-ads · google-ads | `get_insights` |
| 매출·시트·재고 | google-sheets | `read_sheet` |
| 일정·미팅 | calendar | `list_events` · `create_event` |
| 메일·CS | gmail | `search_threads` · `create_draft` |
| 트래픽·GA4 | ga4 | `run_report` |
| SNS·인스타·X | buffer | `schedule_post` |
| 유튜브·댓글 | youtube-data | `getChannelStatistics` |
| 노션·DB | notion | `notion-create-pages` |
| 경쟁사·크롤링 | firecrawl | `scrape` · `search` |
| 이미지·소재 | higgsfield | `generate_image` |

## 기존 에이전트 매핑

| 사용자 답변 패턴 | 에이전트 |
|---|---|
| 매일 광고/매출/CS 통합 | `daily-briefing` |
| ROAS 임계치 알림 | `check-ads` (cron 매시간) |
| CS 메일 자동 응답 | `cs-responder` |
| 주간 뉴스레터 | `email-newsletter` + `send-newsletter` |
| 주간 종합 리포트 | `weekly-report` |
| 콘텐츠 캘린더 | `content-calendar` |
| 콘텐츠 자동 발행 | `content-publisher` |
| 광고 통합 리포트 | `3media-integrated-reporter` |
