import { TasksForm } from './types'

// keyword (lowercased substring) -> mcp id
export const MCP_KEYWORD_MAP: Array<{ mcp: string; keywords: string[] }> = [
  { mcp: 'gmail', keywords: ['메일', '이메일', '받은편지', '메일함', 'gmail', 'email', '답장', 'cs', '뉴스레터'] },
  { mcp: 'calendar', keywords: ['일정', '캘린더', '미팅', '회의', '약속', '스케줄', 'calendar', 'schedule', '리마인더', '마감'] },
  { mcp: 'notion', keywords: ['노션', '메모', '문서', '위키', '노트', 'notion', '정리'] },
  { mcp: 'firecrawl', keywords: ['트렌드', '뉴스', '리서치', '검색', '경쟁사', '크롤', '수집', 'trend', 'research', 'scrape'] },
  { mcp: 'google-sheets', keywords: ['시트', '스프레드시트', '표', '엑셀', 'sheet', 'spreadsheet'] },
  { mcp: 'buffer', keywords: ['sns', '게시', '인스타', '트위터', 'buffer', '소셜'] },
  { mcp: 'ga4', keywords: ['ga4', '트래픽', '전환율', '애널리틱스', 'analytics'] },
  { mcp: 'meta-ads', keywords: ['광고', 'roas', '캠페인', 'meta', '페이스북', '인스타광고'] },
  { mcp: 'google-ads', keywords: ['google ads', '구글 광고', '검색광고'] },
  { mcp: 'youtube-data', keywords: ['유튜브', 'youtube', '채널 통계'] },
  { mcp: 'figma', keywords: ['figma', '피그마', '디자인 시안'] },
]

// Scans daily/weekly/instant text and returns deduped known MCP ids (stable order).
export function recommendMcpsFromTasks(tasks: TasksForm): string[] {
  const combined = [tasks.daily, tasks.weekly, tasks.instant].join(' ').trim()
  if (!combined) return []

  const lower = combined.toLowerCase()
  const result: string[] = []

  for (const { mcp, keywords } of MCP_KEYWORD_MAP) {
    if (keywords.some((kw) => lower.includes(kw))) {
      result.push(mcp)
    }
  }

  return result
}
