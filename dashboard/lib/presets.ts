import type { Preset, PresetId } from './types'

export const PRESET_IDS: PresetId[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'Z']

export const PRESETS: Record<PresetId, Preset> = {
  A: {
    id: 'A',
    name: '일정·메일 매니저',
    category: 'basic',
    summary: '매일 일정과 메일을 한 번에 브리핑하고 VIP 변경을 즉시 알립니다.',
    persona: { signature: '대표님,', tone: 'subordinate', language: 'ko', maxLines: 5 },
    tasks: {
      daily: '매일 07:00 오늘 일정과 새 메일을 통합 브리핑',
      weekly: '매주 월요일 07:00 지난주 회의와 미답신 메일 요약',
      instant: 'VIP 메일 도착 또는 일정 변경 시 즉시 알림',
    },
    permissions: {
      allow: ['list_*', 'search_*', 'get_*', 'read_*'],
      approvalRequired: ['메일 발송', '일정 생성', '일정 수정', '참석자 추가'],
      deny: ['메일 삭제', '일정 삭제', '회의 취소'],
    },
    routeMode: 'dm',
    mcps: ['gmail', 'calendar'],
  },
  B: {
    id: 'B',
    name: '마케팅 매니저',
    category: 'basic',
    summary: 'ROAS, 매출, CS 신호를 매일 보고하고 광고 이상치를 감시합니다.',
    persona: { signature: '대표님,', tone: 'subordinate', language: 'ko', maxLines: 5 },
    tasks: {
      daily: '어제 ROAS, 매출 시트, CS 메일을 07:00에 요약',
      weekly: '주간 광고 성과와 매출 흐름을 월요일 07:00에 보고',
      instant: 'ROAS 2.0 미만 또는 전일 대비 30% 급락 시 즉시 알림',
    },
    permissions: {
      allow: ['광고 인사이트 조회', '시트 read', '메일 search'],
      approvalRequired: ['CS 답신', '일정 생성', '보고서 게시'],
      deny: ['광고 예산 변경', '캠페인 일시중지', '캠페인 삭제'],
    },
    routeMode: 'dm',
    mcps: ['meta-ads', 'google-ads', 'google-sheets', 'gmail'],
  },
  C: {
    id: 'C',
    name: '콘텐츠 매니저',
    category: 'basic',
    summary: '트렌드와 경쟁사 변화를 모니터링하고 뉴스레터 초안을 만듭니다.',
    persona: { signature: '팀장님,', tone: 'friendly', language: 'ko', maxLines: 8 },
    tasks: {
      daily: '트렌드와 경쟁사 변경점을 매일 07:00에 수집',
      weekly: '주간 뉴스레터 초안과 SNS 소재 후보 작성',
      instant: '경쟁사 가격, 신상품, 캠페인 변경 시 알림',
    },
    permissions: {
      allow: ['트렌드 조회', 'Draft 작성', '노션 fetch'],
      approvalRequired: ['메일 발송', 'SNS 게시', '노션 페이지 생성'],
      deny: ['브랜드 보이스 변경', '콘텐츠 삭제'],
    },
    routeMode: 'channels',
    mcps: ['firecrawl', 'gmail', 'notion', 'buffer'],
  },
  D: {
    id: 'D',
    name: '리서치 인텔리전스',
    category: 'advanced',
    summary: '경쟁사, VoC, 검색 키워드 흐름을 정리하는 리서치 전용 봇입니다.',
    persona: { signature: '대표님,', tone: 'subordinate', language: 'ko', maxLines: 6 },
    tasks: {
      daily: '경쟁사와 시장 트렌드를 매일 07:00에 요약',
      weekly: 'VoC와 SEO 키워드 기회를 주간 리포트로 정리',
      instant: '주요 경쟁사 가격 또는 신상품 변경 시 알림',
    },
    permissions: {
      allow: ['경쟁사 조회', '트렌드 분석', 'VoC 분석'],
      approvalRequired: ['노션 페이지 생성', '보고서 외부 공유'],
      deny: ['외부 사이트 자동 액션', '구매', '댓글 작성'],
    },
    routeMode: 'channels',
    mcps: ['firecrawl', 'youtube-data', 'google-sheets', 'notion'],
  },
  E: {
    id: 'E',
    name: '콘텐츠 파이프라인',
    category: 'advanced',
    summary: '캘린더, 품질검수, AB 카피 생산을 하나의 흐름으로 묶습니다.',
    persona: { signature: '팀장님,', tone: 'friendly', language: 'ko', maxLines: 8 },
    tasks: {
      daily: '콘텐츠 캘린더와 오늘 발행 대기 항목 확인',
      weekly: '뉴스레터, 광고 카피, 6축 품질 점검 결과 정리',
      instant: '발행 직전 품질 점수가 기준 이하일 때 알림',
    },
    permissions: {
      allow: ['콘텐츠 Draft', '캘린더 조회', '품질 점수 계산'],
      approvalRequired: ['발송', 'SNS 게시', '노션 생성', 'Figma 작업'],
      deny: ['브랜드 가이드 변경', '콘텐츠 삭제'],
    },
    routeMode: 'channels',
    mcps: ['gmail', 'notion', 'buffer', 'figma'],
  },
  F: {
    id: 'F',
    name: '광고 옵스',
    category: 'advanced',
    summary: '매체별 성과와 이상치를 짧고 강하게 보고하는 광고 운영 봇입니다.',
    persona: { signature: '대표님,', tone: 'subordinate', language: 'ko', maxLines: 3 },
    tasks: {
      daily: 'Meta, Google, Naver 광고 성과를 07:00에 비교',
      weekly: '통합 광고 리포트와 AB 테스트 결과 정리',
      instant: 'ROAS 기준 미달 또는 급락 캠페인 즉시 알림',
    },
    permissions: {
      allow: ['광고 조회', '성과 분석', 'A/B 통계'],
      approvalRequired: ['콘셉트 변경', 'A/B 시작', '신규 캠페인 생성'],
      deny: ['예산 변경', '캠페인 일시중지', '캠페인 삭제'],
    },
    routeMode: 'channels',
    mcps: ['meta-ads', 'google-ads', 'notion'],
  },
  G: {
    id: 'G',
    name: 'GA4 데이터 분석',
    category: 'advanced',
    summary: '트래픽, 전환, 이탈률을 매일 감시하고 주간 HTML 리포트를 만듭니다.',
    persona: { signature: '대표님,', tone: 'subordinate', language: 'ko', maxLines: 5 },
    tasks: {
      daily: '어제 트래픽, 전환, 이탈률을 매일 07:00에 보고',
      weekly: 'GA4 HTML 리포트와 노션 요약을 주간 생성',
      instant: '전환율 50% 급락 또는 추적 이상치 즉시 알림',
    },
    permissions: {
      allow: ['GA4 조회', '리포트 작성', '시트 read'],
      approvalRequired: ['노션 게시', 'HTML 외부 공유'],
      deny: ['GA4 설정 변경', '이벤트 삭제'],
    },
    routeMode: 'channels',
    mcps: ['ga4', 'notion', 'google-sheets'],
  },
  H: {
    id: 'H',
    name: 'CRM 리텐션',
    category: 'advanced',
    summary: 'CS 메일, VIP 알림, LTV 분석을 연결하는 고객 관리 봇입니다.',
    persona: { signature: '대표님,', tone: 'friendly', language: 'ko', maxLines: 5 },
    tasks: {
      daily: 'CS 메일 분류, Draft 작성, VIP 알림 후보 정리',
      weekly: 'LTV 흐름과 고객 세그먼트 변화를 주간 보고',
      instant: '컴플레인, VIP, 결제 오류 메일 즉시 알림',
    },
    permissions: {
      allow: ['CS 조회', '메일 분류', 'LTV 분석', 'Draft 작성'],
      approvalRequired: ['메일 발송', 'VIP 답신', '환불 처리'],
      deny: ['고객 데이터 삭제', '메일 일괄 발송'],
    },
    routeMode: 'channels',
    mcps: ['gmail', 'google-sheets', 'notion'],
  },
  Z: {
    id: 'Z',
    name: '직접 설계',
    category: 'custom',
    summary: '업무, 말투, 권한 정책을 처음부터 직접 입력합니다.',
    persona: { signature: '', tone: 'subordinate', language: 'ko', maxLines: 5 },
    tasks: { daily: '', weekly: '', instant: '' },
    permissions: { allow: [], approvalRequired: [], deny: [] },
    routeMode: 'dm',
    mcps: [],
  },
}

export function getPreset(id: string): Preset | null {
  return id in PRESETS ? PRESETS[id as PresetId] : null
}
