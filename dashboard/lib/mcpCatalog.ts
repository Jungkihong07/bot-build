export type McpTier = 'auto' | 'key' | 'manual'
export type McpAuthKind = 'oauth' | 'apiKey' | 'apiToken' | 'gcloud' | 'none'

export type McpInstall =
  | { method: 'mcp-add-http'; url: string }
  | { method: 'mcp-add-stdio'; command: string[]; envKey: string; keyUrl: string }
  | { method: 'manual'; guideUrl: string; steps: string[] }

export interface McpCatalogEntry {
  id: string
  label: string
  tier: McpTier
  authKind: McpAuthKind
  install: McpInstall
}

const GOOGLE_MANUAL_STEPS = [
  'Google Cloud 프로젝트에서 OAuth 클라이언트 ID/secret 생성',
  'Claude 설정 > 커넥터 > 커스텀 커넥터 추가에 OAuth 정보 입력',
  '브라우저에서 Google 계정으로 인증 동의',
]

export const MCP_CATALOG: Record<string, McpCatalogEntry> = {
  firecrawl: {
    id: 'firecrawl', label: 'Firecrawl', tier: 'key', authKind: 'apiKey',
    install: {
      method: 'mcp-add-stdio', command: ['npx', '-y', 'firecrawl-mcp'],
      envKey: 'FIRECRAWL_API_KEY', keyUrl: 'https://www.firecrawl.dev/app/api-keys',
    },
  },
  'youtube-data': {
    id: 'youtube-data', label: 'YouTube', tier: 'key', authKind: 'apiKey',
    install: {
      method: 'mcp-add-stdio', command: ['npx', '-y', '@kirbah/mcp-youtube'],
      envKey: 'YOUTUBE_API_KEY', keyUrl: 'https://console.cloud.google.com/apis/library/youtube.googleapis.com',
    },
  },
  notion: {
    id: 'notion', label: 'Notion', tier: 'auto', authKind: 'oauth',
    install: { method: 'mcp-add-http', url: 'https://mcp.notion.com/mcp' },
  },
  figma: {
    id: 'figma', label: 'Figma', tier: 'auto', authKind: 'oauth',
    install: { method: 'mcp-add-http', url: 'https://mcp.figma.com/mcp' },
  },
  'meta-ads': {
    id: 'meta-ads', label: 'Meta Ads', tier: 'auto', authKind: 'oauth',
    install: { method: 'mcp-add-http', url: 'https://mcp.pipeboard.co/meta-ads-mcp' },
  },
  'google-ads': {
    id: 'google-ads', label: 'Google Ads', tier: 'auto', authKind: 'oauth',
    install: { method: 'mcp-add-http', url: 'https://mcp.pipeboard.co/google-ads-mcp' },
  },
  gmail: {
    id: 'gmail', label: 'Gmail', tier: 'manual', authKind: 'oauth',
    install: { method: 'manual', guideUrl: 'https://developers.google.com/workspace/guides/configure-mcp-servers', steps: GOOGLE_MANUAL_STEPS },
  },
  calendar: {
    id: 'calendar', label: 'Calendar', tier: 'manual', authKind: 'oauth',
    install: { method: 'manual', guideUrl: 'https://developers.google.com/workspace/calendar/api/guides/configure-mcp-server', steps: GOOGLE_MANUAL_STEPS },
  },
  'google-sheets': {
    id: 'google-sheets', label: 'Sheets', tier: 'manual', authKind: 'oauth',
    install: { method: 'manual', guideUrl: 'https://developers.google.com/workspace/guides/configure-mcp-servers', steps: GOOGLE_MANUAL_STEPS },
  },
  ga4: {
    id: 'ga4', label: 'GA4', tier: 'manual', authKind: 'gcloud',
    install: {
      method: 'manual', guideUrl: 'https://github.com/googleanalytics/google-analytics-mcp',
      steps: [
        'gcloud CLI 설치',
        'gcloud auth application-default login --scopes=https://www.googleapis.com/auth/analytics.readonly,https://www.googleapis.com/auth/cloud-platform',
        'google-analytics-mcp 서버를 .mcp.json에 등록',
      ],
    },
  },
  buffer: {
    id: 'buffer', label: 'Buffer', tier: 'manual', authKind: 'apiToken',
    install: {
      method: 'manual', guideUrl: 'https://buffer.com/developers/api',
      steps: [
        '공식 단일 MCP 서버가 아직 없음 — 커뮤니티 서버 1개 선택',
        'Buffer API 토큰 발급',
        '선택한 서버를 .mcp.json에 수동 등록',
      ],
    },
  },
}

export function catalogEntry(id: string): McpCatalogEntry | undefined {
  return MCP_CATALOG[id]
}
