import type { Preset, PresetId } from './types'
import { recommendPermissions } from './mcpPermissions'

export const PRESET_IDS: PresetId[] = ['A', 'B', 'C', 'D', 'E', 'Z']

// All presets default to Discord DM routing. MCPs are declared here and drive the
// auto-recommended (always-valid) permission patterns via recommendPermissions().
export const PRESETS: Record<PresetId, Preset> = {
  A: {
    id: 'A',
    name: '📧 이메일 비서',
    category: 'basic',
    summary: '받은편지함을 매일 요약하고 중요한 메일만 골라 알려줍니다.',
    persona: { signature: '', tone: 'friendly', language: 'ko', maxLines: 6 },
    tasks: {
      daily: '매일 아침 받은편지함의 새 메일을 요약하고 중요한 메일을 추려서 알림',
      weekly: '한 주 동안 답장하지 못한 메일과 후속 조치가 필요한 메일 정리',
      instant: '중요하거나 긴급한 메일이 도착하면 즉시 알림',
    },
    routeMode: 'dm',
    mcps: ['gmail'],
    permissions: recommendPermissions(['gmail']),
  },
  B: {
    id: 'B',
    name: '☀️ 아침 브리핑',
    category: 'basic',
    summary: '오늘 일정과 새로 온 메일을 매일 아침 한 번에 정리해 줍니다.',
    persona: { signature: '', tone: 'friendly', language: 'ko', maxLines: 6 },
    tasks: {
      daily: '매일 아침 오늘 일정과 새로 온 메일을 한 번에 통합 브리핑',
      weekly: '다음 주 일정 미리보기와 지난주 놓친 메일 정리',
      instant: '일정 변경·취소 또는 중요한 메일이 도착하면 즉시 알림',
    },
    routeMode: 'dm',
    mcps: ['gmail', 'calendar'],
    permissions: recommendPermissions(['gmail', 'calendar']),
  },
  C: {
    id: 'C',
    name: '📝 노션 메모 비서',
    category: 'basic',
    summary: '노션 메모와 문서를 검색·요약하고 주제별로 정리해 줍니다.',
    persona: { signature: '', tone: 'friendly', language: 'ko', maxLines: 6 },
    tasks: {
      daily: '오늘 작성하거나 수정한 노션 페이지를 모아 요약',
      weekly: '한 주 동안의 메모와 문서를 주제별로 정리하고 할 일 추출',
      instant: '지정한 키워드의 노션 문서가 업데이트되면 알림',
    },
    routeMode: 'dm',
    mcps: ['notion'],
    permissions: recommendPermissions(['notion']),
  },
  D: {
    id: 'D',
    name: '🔍 트렌드 리서치',
    category: 'basic',
    summary: '관심 주제의 뉴스·트렌드를 수집해 핵심만 요약하고 노션에 정리합니다.',
    persona: { signature: '', tone: 'friendly', language: 'ko', maxLines: 8 },
    tasks: {
      daily: '매일 관심 주제의 뉴스와 트렌드를 검색해 핵심만 요약',
      weekly: '한 주 트렌드를 노션에 리포트로 정리',
      instant: '주요 키워드가 급상승하거나 새로운 이슈가 생기면 알림',
    },
    routeMode: 'dm',
    mcps: ['firecrawl', 'notion'],
    permissions: recommendPermissions(['firecrawl', 'notion']),
  },
  E: {
    id: 'E',
    name: '✅ 할일·리마인더',
    category: 'basic',
    summary: '마감과 할 일을 정리해 제때 리마인드하고 노션에 기록합니다.',
    persona: { signature: '', tone: 'friendly', language: 'ko', maxLines: 6 },
    tasks: {
      daily: '오늘 마감인 할 일과 일정을 정리해 리마인드',
      weekly: '이번 주 할 일과 마감을 미리 점검하고 노션에 정리',
      instant: '마감이 임박하거나 새 할 일이 추가되면 알림',
    },
    routeMode: 'dm',
    mcps: ['calendar', 'notion'],
    permissions: recommendPermissions(['calendar', 'notion']),
  },
  Z: {
    id: 'Z',
    name: '⚙️ 직접 설계',
    category: 'custom',
    summary: '업무를 직접 입력하면 필요한 MCP와 권한을 자동으로 추천해 채웁니다.',
    persona: { signature: '', tone: 'friendly', language: 'ko', maxLines: 6 },
    tasks: { daily: '', weekly: '', instant: '' },
    routeMode: 'dm',
    mcps: [],
    permissions: { allow: [], approvalRequired: [], deny: [] },
  },
}

export function getPreset(id: string): Preset | null {
  return id in PRESETS ? PRESETS[id as PresetId] : null
}
