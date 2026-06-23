# MCP 자동 연결 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 위저드가 감지한 추천 MCP를 UI에서 자동 등록하고, 인증을 키 입력(key tier) 또는 안내(auto/manual tier)로 끝내, 배포 시점엔 연결이 완료돼 있게 한다.

**Architecture:** 기존 `activationStatus` 패턴(순수함수 + deps 주입, 얇은 API 래퍼, 표현 전용 스텝)을 복제한다. 단일 진실원천 `mcpCatalog`가 id별 tier/설치법을 보유하고, `mcpStatus`(`claude mcp list` 파싱)와 `mcpInstall`(`claude mcp add` 실행)이 이를 읽는다. 등록(무인)과 인증(사람 개입)을 분리해 `McpConnect` 컴포넌트가 비동기 폴링으로 상태를 표시한다.

**Tech Stack:** Next.js 16.2.7 (webpack), React 19, TypeScript, vitest 4, @testing-library/react, child_process(spawnSync).

## Global Constraints

- 테스트 러너: `vitest`. 전체 실행 `npm test`(= `vitest run --passWithNoTests`), 단일 파일 `npx vitest run <path>`.
- 테스트 import: `import { describe, expect, it, vi } from 'vitest'`. 상대경로 import 사용(`../../lib/...`).
- 순수 로직은 `lib/`에, deps는 마지막 선택적 인자로 주입(기본값은 실제 구현). 기존 `lib/activationStatus.ts`·`lib/cli.ts` 패턴을 그대로 따른다.
- CLI 경로는 항상 `resolveCliPath()`(`lib/cli.ts`)로 해석.
- **시크릿(API 키)은 응답·로그·상태 객체에 절대 포함하지 않는다.** 설치 요청에서 받아 `claude mcp add` 인자로만 사용하고 버린다.
- **불변식**: `lib/mcpRecommend.ts`의 `MCP_KEYWORD_MAP`이 낼 수 있는 모든 id는 `MCP_CATALOG`에 엔트리가 존재해야 한다(테스트로 강제).
- tier 정의: `auto`(원격 HTTP, 자동등록 + claude `/mcp` 인증 안내), `key`(로컬 npx, API키 입력 시 완전 자동), `manual`(무거운 셋업, 안내 카드만).
- `manual` tier는 자동화 버튼/가짜 진행을 만들지 않는다 — 딥링크 + 단계 안내만.
- 한국어 UI 카피 유지(기존 스텝 톤).

---

### Task 1: MCP 카탈로그 (단일 진실원천)

**Files:**
- Create: `lib/mcpCatalog.ts`
- Test: `__tests__/lib/mcpCatalog.test.ts`

**Interfaces:**
- Consumes: `lib/mcpRecommend.ts`의 `MCP_KEYWORD_MAP`(불변식 테스트용).
- Produces:
  - `type McpTier = 'auto' | 'key' | 'manual'`
  - `type McpAuthKind = 'oauth' | 'apiKey' | 'apiToken' | 'gcloud' | 'none'`
  - `type McpInstall = { method: 'mcp-add-http'; url: string } | { method: 'mcp-add-stdio'; command: string[]; envKey: string; keyUrl: string } | { method: 'manual'; guideUrl: string; steps: string[] }`
  - `interface McpCatalogEntry { id: string; label: string; tier: McpTier; authKind: McpAuthKind; install: McpInstall }`
  - `const MCP_CATALOG: Record<string, McpCatalogEntry>`
  - `function catalogEntry(id: string): McpCatalogEntry | undefined`

- [ ] **Step 1: Write the failing test**

```ts
// __tests__/lib/mcpCatalog.test.ts
import { describe, expect, it } from 'vitest'
import { MCP_CATALOG, catalogEntry } from '../../lib/mcpCatalog'
import { MCP_KEYWORD_MAP } from '../../lib/mcpRecommend'

describe('MCP_CATALOG', () => {
  it('has an entry for every recommendable MCP id (invariant)', () => {
    for (const { mcp } of MCP_KEYWORD_MAP) {
      expect(MCP_CATALOG[mcp], `missing catalog entry: ${mcp}`).toBeDefined()
    }
  })

  it('every entry id matches its key and install method fits its tier', () => {
    for (const [key, entry] of Object.entries(MCP_CATALOG)) {
      expect(entry.id).toBe(key)
      if (entry.tier === 'auto') expect(entry.install.method).toBe('mcp-add-http')
      if (entry.tier === 'key') expect(entry.install.method).toBe('mcp-add-stdio')
      if (entry.tier === 'manual') expect(entry.install.method).toBe('manual')
    }
  })

  it('key-tier entries carry an envKey and command', () => {
    const fc = catalogEntry('firecrawl')
    expect(fc?.tier).toBe('key')
    if (fc?.install.method === 'mcp-add-stdio') {
      expect(fc.install.envKey).toBe('FIRECRAWL_API_KEY')
      expect(fc.install.command[0]).toBe('npx')
    } else {
      throw new Error('firecrawl should be stdio')
    }
  })

  it('returns undefined for unknown id', () => {
    expect(catalogEntry('nope')).toBeUndefined()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/lib/mcpCatalog.test.ts`
Expected: FAIL — `Cannot find module '../../lib/mcpCatalog'`

- [ ] **Step 3: Write the implementation**

```ts
// lib/mcpCatalog.ts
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
```

> 구현 메모: Pipeboard 원격 URL(`mcp.pipeboard.co/...`)은 본 계획 작성 시점의 best-known 값이다. Step 3 직후 pipeboard.co 문서에서 정확한 엔드포인트를 1회 확인하고 다르면 교정한다(테스트는 URL 문자열에 의존하지 않으므로 깨지지 않는다).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run __tests__/lib/mcpCatalog.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/mcpCatalog.ts __tests__/lib/mcpCatalog.test.ts
git commit -m "MCP 카탈로그: id별 tier/설치법 단일 진실원천 추가"
```

---

### Task 2: MCP 연결 상태 조사 (`claude mcp list` 파싱)

**Files:**
- Create: `lib/mcpStatus.ts`
- Test: `__tests__/lib/mcpStatus.test.ts`

**Interfaces:**
- Consumes: `catalogEntry`, `McpTier` (Task 1); `resolveCliPath` (`lib/cli.ts`).
- Produces:
  - `type McpState = 'not-installed' | 'installing' | 'needs-auth' | 'connected' | 'failed' | 'manual'`
  - `interface McpConnectionStatus { id: string; tier: McpTier; state: McpState; detail?: string }`
  - `interface InspectMcpDeps { listMcp?: () => string; cliPath?: string }`
  - `function inspectMcpStatus(ids: string[], deps?: InspectMcpDeps): McpConnectionStatus[]`

- [ ] **Step 1: Write the failing test**

```ts
// __tests__/lib/mcpStatus.test.ts
import { describe, expect, it } from 'vitest'
import { inspectMcpStatus } from '../../lib/mcpStatus'

const SAMPLE = [
  'firecrawl: npx -y firecrawl-mcp - ✓ Connected',
  'notion: https://mcp.notion.com/mcp (HTTP) - ✗ Needs authentication',
].join('\n')

describe('inspectMcpStatus', () => {
  it('maps a connected server to connected', () => {
    const [s] = inspectMcpStatus(['firecrawl'], { listMcp: () => SAMPLE })
    expect(s).toEqual({ id: 'firecrawl', tier: 'key', state: 'connected' })
  })

  it('maps a registered-but-unauthed server to needs-auth', () => {
    const [s] = inspectMcpStatus(['notion'], { listMcp: () => SAMPLE })
    expect(s.state).toBe('needs-auth')
    expect(s.tier).toBe('auto')
  })

  it('maps an absent server to not-installed', () => {
    const [s] = inspectMcpStatus(['figma'], { listMcp: () => SAMPLE })
    expect(s.state).toBe('not-installed')
  })

  it('always reports manual-tier ids as manual regardless of cli output', () => {
    const [s] = inspectMcpStatus(['gmail'], { listMcp: () => '' })
    expect(s).toEqual({ id: 'gmail', tier: 'manual', state: 'manual' })
  })

  it('reports unknown ids as manual (graceful fallback)', () => {
    const [s] = inspectMcpStatus(['nope'], { listMcp: () => '' })
    expect(s).toEqual({ id: 'nope', tier: 'manual', state: 'manual' })
  })

  it('preserves input order and length', () => {
    const result = inspectMcpStatus(['firecrawl', 'figma', 'gmail'], { listMcp: () => SAMPLE })
    expect(result.map((r) => r.id)).toEqual(['firecrawl', 'figma', 'gmail'])
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/lib/mcpStatus.test.ts`
Expected: FAIL — `Cannot find module '../../lib/mcpStatus'`

- [ ] **Step 3: Write the implementation**

```ts
// lib/mcpStatus.ts
import { spawnSync } from 'child_process'
import { resolveCliPath } from './cli'
import { catalogEntry, type McpTier } from './mcpCatalog'

export type McpState =
  | 'not-installed' | 'installing' | 'needs-auth' | 'connected' | 'failed' | 'manual'

export interface McpConnectionStatus {
  id: string
  tier: McpTier
  state: McpState
  detail?: string
}

export interface InspectMcpDeps {
  listMcp?: () => string
  cliPath?: string
}

// Find the `claude mcp list` line for a server id. Lines look like:
//   "firecrawl: npx -y firecrawl-mcp - ✓ Connected"
//   "notion: https://mcp.notion.com/mcp (HTTP) - ✗ Needs authentication"
function lineFor(id: string, lines: string[]): string | undefined {
  return lines.find((l) => l.trim().startsWith(`${id}:`) || l.trim().startsWith(`${id} `))
}

export function inspectMcpStatus(ids: string[], deps: InspectMcpDeps = {}): McpConnectionStatus[] {
  const cliPath = deps.cliPath ?? resolveCliPath()
  const listMcp = deps.listMcp ?? (() => {
    const r = spawnSync(cliPath, ['mcp', 'list'], { encoding: 'utf-8' })
    return r.status === 0 ? (r.stdout ?? '') : ''
  })
  const lines = listMcp().split('\n')

  return ids.map((id) => {
    const entry = catalogEntry(id)
    const tier: McpTier = entry?.tier ?? 'manual'
    if (!entry || tier === 'manual') {
      return { id, tier, state: 'manual' as const }
    }
    const line = lineFor(id, lines)
    if (!line) return { id, tier, state: 'not-installed' as const }
    const connected = /✓|connected/i.test(line)
    return { id, tier, state: connected ? ('connected' as const) : ('needs-auth' as const) }
  })
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run __tests__/lib/mcpStatus.test.ts`
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/mcpStatus.ts __tests__/lib/mcpStatus.test.ts
git commit -m "MCP 상태 조사: claude mcp list 파싱으로 연결 상태 매핑"
```

---

### Task 3: MCP 설치 (`claude mcp add` 실행)

**Files:**
- Create: `lib/mcpInstall.ts`
- Test: `__tests__/lib/mcpInstall.test.ts`

**Interfaces:**
- Consumes: `catalogEntry` (Task 1); `resolveCliPath` (`lib/cli.ts`).
- Produces:
  - `interface InstallMcpDeps { runAdd?: (args: string[]) => { status: number; stderr: string }; cliPath?: string }`
  - `interface InstallOutcome { id: string; ok: boolean; needsAuth: boolean; error?: string }`
  - `function installMcp(id: string, secrets?: Record<string, string>, deps?: InstallMcpDeps): InstallOutcome`

- [ ] **Step 1: Write the failing test**

```ts
// __tests__/lib/mcpInstall.test.ts
import { describe, expect, it, vi } from 'vitest'
import { installMcp } from '../../lib/mcpInstall'

const ok = () => ({ status: 0, stderr: '' })

describe('installMcp', () => {
  it('registers an http (auto) server and reports needsAuth', () => {
    const runAdd = vi.fn(ok)
    const out = installMcp('notion', {}, { runAdd })
    expect(runAdd).toHaveBeenCalledWith(['mcp', 'add', 'notion', '--transport', 'http', 'https://mcp.notion.com/mcp'])
    expect(out).toEqual({ id: 'notion', ok: true, needsAuth: true })
  })

  it('registers a stdio (key) server with the secret as -e env', () => {
    const runAdd = vi.fn(ok)
    const out = installMcp('firecrawl', { FIRECRAWL_API_KEY: 'sk-123' }, { runAdd })
    expect(runAdd).toHaveBeenCalledWith(['mcp', 'add', 'firecrawl', '-e', 'FIRECRAWL_API_KEY=sk-123', '--', 'npx', '-y', 'firecrawl-mcp'])
    expect(out).toEqual({ id: 'firecrawl', ok: true, needsAuth: false })
  })

  it('refuses a key server when the required secret is missing', () => {
    const runAdd = vi.fn(ok)
    const out = installMcp('firecrawl', {}, { runAdd })
    expect(runAdd).not.toHaveBeenCalled()
    expect(out.ok).toBe(false)
    expect(out.needsAuth).toBe(true)
    expect(out.error).toContain('FIRECRAWL_API_KEY')
  })

  it('does nothing for a manual server', () => {
    const runAdd = vi.fn(ok)
    const out = installMcp('gmail', {}, { runAdd })
    expect(runAdd).not.toHaveBeenCalled()
    expect(out).toEqual({ id: 'gmail', ok: false, needsAuth: false, error: 'manual' })
  })

  it('surfaces the cli error on a failed add', () => {
    const runAdd = vi.fn(() => ({ status: 1, stderr: 'boom' }))
    const out = installMcp('notion', {}, { runAdd })
    expect(out).toEqual({ id: 'notion', ok: false, needsAuth: false, error: 'boom' })
  })

  it('rejects an unknown id', () => {
    const out = installMcp('nope', {}, { runAdd: vi.fn(ok) })
    expect(out.ok).toBe(false)
    expect(out.error).toBeDefined()
  })

  it('never echoes the secret value in the outcome', () => {
    const out = installMcp('firecrawl', { FIRECRAWL_API_KEY: 'sk-secret' }, { runAdd: ok })
    expect(JSON.stringify(out)).not.toContain('sk-secret')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/lib/mcpInstall.test.ts`
Expected: FAIL — `Cannot find module '../../lib/mcpInstall'`

- [ ] **Step 3: Write the implementation**

```ts
// lib/mcpInstall.ts
import { spawnSync } from 'child_process'
import { resolveCliPath } from './cli'
import { catalogEntry } from './mcpCatalog'

export interface InstallMcpDeps {
  runAdd?: (args: string[]) => { status: number; stderr: string }
  cliPath?: string
}

export interface InstallOutcome {
  id: string
  ok: boolean
  needsAuth: boolean
  error?: string
}

export function installMcp(
  id: string,
  secrets: Record<string, string> = {},
  deps: InstallMcpDeps = {},
): InstallOutcome {
  const entry = catalogEntry(id)
  if (!entry) return { id, ok: false, needsAuth: false, error: '알 수 없는 MCP' }

  const inst = entry.install
  if (inst.method === 'manual') {
    return { id, ok: false, needsAuth: false, error: 'manual' }
  }

  const cliPath = deps.cliPath ?? resolveCliPath()
  const runAdd = deps.runAdd ?? ((args: string[]) => {
    const r = spawnSync(cliPath, args, { encoding: 'utf-8' })
    return { status: r.status ?? 1, stderr: r.stderr ?? '' }
  })

  if (inst.method === 'mcp-add-http') {
    const res = runAdd(['mcp', 'add', id, '--transport', 'http', inst.url])
    if (res.status !== 0) return { id, ok: false, needsAuth: false, error: res.stderr.trim() || '등록 실패' }
    // Registration is unattended; OAuth happens later inside the claude session (/mcp).
    return { id, ok: true, needsAuth: true }
  }

  // mcp-add-stdio (key tier)
  const key = secrets[inst.envKey]
  if (!key) return { id, ok: false, needsAuth: true, error: `${inst.envKey} 필요` }
  const res = runAdd(['mcp', 'add', id, '-e', `${inst.envKey}=${key}`, '--', ...inst.command])
  if (res.status !== 0) return { id, ok: false, needsAuth: false, error: res.stderr.trim() || '등록 실패' }
  return { id, ok: true, needsAuth: false }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run __tests__/lib/mcpInstall.test.ts`
Expected: PASS (7 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/mcpInstall.ts __tests__/lib/mcpInstall.test.ts
git commit -m "MCP 설치: tier별 claude mcp add 실행 + 시크릿 비유출"
```

---

### Task 4: API 라우트 (status / install)

**Files:**
- Create: `app/api/mcp/status/route.ts`
- Create: `app/api/mcp/install/route.ts`
- Test: `__tests__/api/mcp-status.test.ts`
- Test: `__tests__/api/mcp-install.test.ts`

**Interfaces:**
- Consumes: `inspectMcpStatus` (Task 2), `installMcp` (Task 3).
- Produces: HTTP `GET /api/mcp/status?ids=a,b` → `McpConnectionStatus[]`; `POST /api/mcp/install` `{ id, secrets? }` → `InstallOutcome`.

- [ ] **Step 1: Write the failing tests**

```ts
// __tests__/api/mcp-status.test.ts
import { describe, expect, it } from 'vitest'
import { GET } from '../../app/api/mcp/status/route'

describe('GET /api/mcp/status', () => {
  it('returns statuses for the requested ids', async () => {
    const req = { nextUrl: new URL('http://x/api/mcp/status?ids=gmail,firecrawl') } as never
    const res = await GET(req)
    const body = await res.json()
    expect(body.map((s: { id: string }) => s.id)).toEqual(['gmail', 'firecrawl'])
  })

  it('returns empty array when ids missing', async () => {
    const req = { nextUrl: new URL('http://x/api/mcp/status') } as never
    const res = await GET(req)
    expect(await res.json()).toEqual([])
  })
})
```

```ts
// __tests__/api/mcp-install.test.ts
import { describe, expect, it } from 'vitest'
import { POST } from '../../app/api/mcp/install/route'

describe('POST /api/mcp/install', () => {
  it('rejects a body without id', async () => {
    const req = { json: async () => ({}) } as never
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it('returns a manual outcome for a manual-tier id without touching the cli', async () => {
    const req = { json: async () => ({ id: 'gmail' }) } as never
    const res = await POST(req)
    const body = await res.json()
    expect(body).toEqual({ id: 'gmail', ok: false, needsAuth: false, error: 'manual' })
  })
})
```

> 메모: `mcp-status` 테스트는 실제 `claude` CLI가 없으면 `inspectMcpStatus`가 빈 출력 → `not-installed`로 graceful 처리하므로 id 목록/순서만 검증한다(상태값 비의존). `mcp-install`은 manual tier가 CLI를 호출하지 않는 경로만 검증해 환경 비의존을 유지한다.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run __tests__/api/mcp-status.test.ts __tests__/api/mcp-install.test.ts`
Expected: FAIL — `Cannot find module '../../app/api/mcp/status/route'`

- [ ] **Step 3: Write the implementations**

```ts
// app/api/mcp/status/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { inspectMcpStatus } from '../../../../lib/mcpStatus'

export async function GET(req: NextRequest) {
  const idsParam = req.nextUrl.searchParams.get('ids') ?? ''
  const ids = idsParam.split(',').map((s) => s.trim()).filter(Boolean)
  return NextResponse.json(inspectMcpStatus(ids))
}
```

```ts
// app/api/mcp/install/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { installMcp } from '../../../../lib/mcpInstall'

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { id?: string; secrets?: Record<string, string> }
  if (!body.id) return NextResponse.json({ error: 'id 필요' }, { status: 400 })
  return NextResponse.json(installMcp(body.id, body.secrets ?? {}))
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run __tests__/api/mcp-status.test.ts __tests__/api/mcp-install.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add app/api/mcp __tests__/api/mcp-status.test.ts __tests__/api/mcp-install.test.ts
git commit -m "MCP API: status(GET)/install(POST) 라우트 추가"
```

---

### Task 5: McpConnect 컴포넌트 (칩 상태머신 + 폴링)

**Files:**
- Create: `components/McpConnect.tsx`
- Test: `__tests__/components/McpConnect.test.tsx`

**Interfaces:**
- Consumes: `MCP_CATALOG`, `catalogEntry` (Task 1); `McpConnectionStatus`, `McpState` (Task 2 — type import). Fetches `/api/mcp/status`, `/api/mcp/install`.
- Produces:
  - `interface McpConnectProps { mcps: string[]; mode: 'full' | 'summary'; onStatusChange?: (statuses: McpConnectionStatus[]) => void }`
  - `function McpConnect(props: McpConnectProps): JSX.Element`

- [ ] **Step 1: Write the failing test**

```tsx
// __tests__/components/McpConnect.test.tsx
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { McpConnect } from '../../components/McpConnect'
import type { McpConnectionStatus } from '../../lib/mcpStatus'

function mockFetch(statuses: McpConnectionStatus[], installBody: unknown = { ok: true, needsAuth: false }) {
  return vi.fn(async (url: string) => {
    if (String(url).startsWith('/api/mcp/status')) {
      return { ok: true, json: async () => statuses } as Response
    }
    return { ok: true, json: async () => installBody } as Response
  })
}

beforeEach(() => { vi.stubGlobal('fetch', mockFetch([])) })
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

describe('McpConnect (full)', () => {
  it('renders a manual guidance card for a manual-tier mcp', async () => {
    vi.stubGlobal('fetch', mockFetch([{ id: 'gmail', tier: 'manual', state: 'manual' }]))
    render(<McpConnect mcps={['gmail']} mode="full" />)
    expect(await screen.findByText('Gmail')).toBeInTheDocument()
    expect(screen.getByText(/수동 설정/)).toBeInTheDocument()
  })

  it('shows a key input for a key-tier mcp and installs with the secret', async () => {
    const fetchMock = mockFetch([{ id: 'firecrawl', tier: 'key', state: 'not-installed' }])
    vi.stubGlobal('fetch', fetchMock)
    render(<McpConnect mcps={['firecrawl']} mode="full" />)

    const input = await screen.findByLabelText('FIRECRAWL_API_KEY')
    await userEvent.type(input, 'sk-xyz')
    await userEvent.click(screen.getByRole('button', { name: '연결' }))

    await waitFor(() => {
      const installCall = fetchMock.mock.calls.find((c) => String(c[0]).includes('/api/mcp/install'))
      expect(installCall).toBeTruthy()
      expect(JSON.parse((installCall![1] as RequestInit).body as string)).toEqual({
        id: 'firecrawl', secrets: { FIRECRAWL_API_KEY: 'sk-xyz' },
      })
    })
  })

  it('reports status up via onStatusChange', async () => {
    const statuses: McpConnectionStatus[] = [{ id: 'notion', tier: 'auto', state: 'connected' }]
    vi.stubGlobal('fetch', mockFetch(statuses))
    const onStatusChange = vi.fn()
    render(<McpConnect mcps={['notion']} mode="full" onStatusChange={onStatusChange} />)
    await waitFor(() => expect(onStatusChange).toHaveBeenCalledWith(statuses))
  })
})

describe('McpConnect (summary)', () => {
  it('renders read-only state labels without action controls', async () => {
    vi.stubGlobal('fetch', mockFetch([{ id: 'firecrawl', tier: 'key', state: 'connected' }]))
    render(<McpConnect mcps={['firecrawl']} mode="summary" />)
    expect(await screen.findByText(/Firecrawl/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '연결' })).not.toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/components/McpConnect.test.tsx`
Expected: FAIL — `Cannot find module '../../components/McpConnect'`

- [ ] **Step 3: Write the implementation**

```tsx
// components/McpConnect.tsx
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { catalogEntry } from '../lib/mcpCatalog'
import type { McpConnectionStatus, McpState } from '../lib/mcpStatus'

export interface McpConnectProps {
  mcps: string[]
  mode: 'full' | 'summary'
  onStatusChange?: (statuses: McpConnectionStatus[]) => void
}

const STATE_LABEL: Record<McpState, string> = {
  'not-installed': '미설치',
  installing: '설치 중',
  'needs-auth': '인증 필요',
  connected: '연결 완료',
  failed: '실패',
  manual: '수동 설정',
}

async function fetchStatus(ids: string[]): Promise<McpConnectionStatus[]> {
  if (ids.length === 0) return []
  const res = await fetch(`/api/mcp/status?ids=${encodeURIComponent(ids.join(','))}`)
  if (!res.ok) return []
  return (await res.json()) as McpConnectionStatus[]
}

export function McpConnect({ mcps, mode, onStatusChange }: McpConnectProps) {
  const [statuses, setStatuses] = useState<McpConnectionStatus[]>([])
  const [keys, setKeys] = useState<Record<string, string>>({})
  const onStatusChangeRef = useRef(onStatusChange)
  onStatusChangeRef.current = onStatusChange

  const refresh = useCallback(async () => {
    const next = await fetchStatus(mcps)
    setStatuses(next)
    onStatusChangeRef.current?.(next)
  }, [mcps])

  // Poll until everything is settled (connected or manual).
  useEffect(() => {
    let active = true
    let timer: ReturnType<typeof setTimeout>
    const tick = async () => {
      if (!active) return
      const next = await fetchStatus(mcps)
      if (!active) return
      setStatuses(next)
      onStatusChangeRef.current?.(next)
      const settled = next.every((s) => s.state === 'connected' || s.state === 'manual')
      if (!settled) timer = setTimeout(tick, 2500)
    }
    void tick()
    return () => { active = false; clearTimeout(timer) }
  }, [mcps])

  const install = useCallback(async (id: string, secrets?: Record<string, string>) => {
    setStatuses((cur) => cur.map((s) => (s.id === id ? { ...s, state: 'installing' } : s)))
    await fetch('/api/mcp/install', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(secrets ? { id, secrets } : { id }),
    })
    await refresh()
  }, [refresh])

  // Auto-register http (auto) servers as soon as they're detected as not-installed.
  useEffect(() => {
    for (const s of statuses) {
      const entry = catalogEntry(s.id)
      if (entry?.tier === 'auto' && s.state === 'not-installed') {
        void install(s.id)
      }
    }
  }, [statuses, install])

  if (mode === 'summary') {
    return (
      <div className="flex flex-wrap gap-1.5" aria-live="polite">
        {statuses.length === 0 ? (
          <span className="text-xs text-stone-400">감지된 MCP 없음</span>
        ) : (
          statuses.map((s) => (
            <span key={s.id} className="h-7 rounded-full border border-stone-300 px-3 text-xs leading-7 text-stone-700">
              {catalogEntry(s.id)?.label ?? s.id} · {STATE_LABEL[s.state]}
            </span>
          ))
        )}
      </div>
    )
  }

  return (
    <div className="grid gap-2" aria-live="polite">
      {statuses.length === 0 ? (
        <span className="text-xs text-stone-400">업무를 입력하면 여기에 표시됩니다.</span>
      ) : (
        statuses.map((s) => {
          const entry = catalogEntry(s.id)
          const label = entry?.label ?? s.id
          return (
            <div key={s.id} className="flex flex-col gap-1 rounded-md border border-stone-200 p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-stone-800">{label}</span>
                <span className="text-xs text-stone-500">{STATE_LABEL[s.state]}</span>
              </div>

              {entry?.tier === 'key' && entry.install.method === 'mcp-add-stdio' && s.state !== 'connected' ? (
                <div className="flex gap-2">
                  <input
                    aria-label={entry.install.envKey}
                    type="password"
                    placeholder={`${entry.install.envKey} 입력`}
                    value={keys[s.id] ?? ''}
                    onChange={(e) => setKeys((k) => ({ ...k, [s.id]: e.target.value }))}
                    className="flex-1 rounded-md border border-stone-300 px-2 py-1 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const envKey = entry.install.method === 'mcp-add-stdio' ? entry.install.envKey : ''
                      void install(s.id, { [envKey]: keys[s.id] ?? '' })
                    }}
                    className="rounded-md bg-teal-700 px-3 text-sm font-semibold text-white"
                  >
                    연결
                  </button>
                </div>
              ) : null}

              {entry?.tier === 'auto' && s.state === 'needs-auth' ? (
                <p className="text-xs text-stone-500">등록 완료 — claude 세션에서 <code>/mcp</code> 로 인증을 완료하세요.</p>
              ) : null}

              {entry?.tier === 'manual' && entry.install.method === 'manual' ? (
                <div className="text-xs text-stone-500">
                  <p>수동 설정 필요:</p>
                  <ol className="ml-4 list-decimal">
                    {entry.install.steps.map((step, i) => <li key={i}>{step}</li>)}
                  </ol>
                  <a href={entry.install.guideUrl} target="_blank" rel="noreferrer" className="text-teal-700 underline">
                    설정 가이드 열기
                  </a>
                </div>
              ) : null}
            </div>
          )
        })
      )}
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run __tests__/components/McpConnect.test.tsx`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add components/McpConnect.tsx __tests__/components/McpConnect.test.tsx
git commit -m "McpConnect: tier별 칩 상태머신 + 폴링/자동등록/키입력 UI"
```

---

### Task 6: 위저드 통합 (Step3 교체 · Step4/5 스트립 · useWizard 상태 · Step5 게이트)

**Files:**
- Modify: `hooks/useWizard.ts` (mcpStatuses 상태 추가)
- Modify: `components/steps/Step3Tasks.tsx` (정적 뱃지 → McpConnect full)
- Modify: `components/steps/Step5Deploy.tsx` (요약 스트립 + 미인증 경고 게이트)
- Modify: `app/page.tsx` (props 배선)
- Test: `__tests__/hooks/useWizard.test.ts` (기존 파일에 케이스 추가)

**Interfaces:**
- Consumes: `McpConnect` (Task 5), `McpConnectionStatus` (Task 2).
- Produces: `useWizard()`가 `mcpStatuses: McpConnectionStatus[]`와 `setMcpStatuses: (s: McpConnectionStatus[]) => void`를 추가로 반환.

- [ ] **Step 1: Write the failing test (useWizard)**

기존 `__tests__/hooks/useWizard.test.ts` 에 아래 케이스를 추가한다(파일 상단 import에 `act`가 없으면 추가).

```ts
import { act, renderHook } from '@testing-library/react'

it('stores mcp connection statuses', () => {
  const { result } = renderHook(() => useWizard())
  expect(result.current.mcpStatuses).toEqual([])
  act(() => result.current.setMcpStatuses([{ id: 'firecrawl', tier: 'key', state: 'connected' }]))
  expect(result.current.mcpStatuses[0].state).toBe('connected')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/hooks/useWizard.test.ts`
Expected: FAIL — `result.current.mcpStatuses` is undefined

- [ ] **Step 3: Implement useWizard changes**

`hooks/useWizard.ts`:

```ts
// 상단 import에 추가
import type { McpConnectionStatus } from '../lib/mcpStatus'

// useWizard() 본문 내부, 다른 useState 옆
const [mcpStatuses, setMcpStatuses] = useState<McpConnectionStatus[]>([])

// return 객체에 추가
  mcpStatuses,
  setMcpStatuses,
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run __tests__/hooks/useWizard.test.ts`
Expected: PASS

- [ ] **Step 5: Replace Step3 MCP badges with McpConnect**

`components/steps/Step3Tasks.tsx` 의 `자동 감지된 MCP` 블록(정적 뱃지 렌더 `<div className="border-t border-stone-200 pt-4">` … 닫는 `</div>`)을 아래로 교체한다. 기존 `recommendMcpsFromTasks` useEffect와 props 시그니처는 유지하고, `MCP_LABELS` 상수는 제거(McpConnect가 라벨 보유). 상단에 `import { McpConnect } from '../McpConnect'` 와 `import type { McpConnectionStatus } from '../../lib/mcpStatus'` 추가, props 타입에 `onStatusChange?: (s: McpConnectionStatus[]) => void` 추가하고 구조분해에 포함.

```tsx
        <div className="border-t border-stone-200 pt-4">
          <p className="text-sm font-medium text-stone-700">자동 감지된 MCP</p>
          <p className="mt-0.5 text-xs text-stone-400">감지 즉시 자동 등록되고, 키 입력 또는 안내로 연결을 마칩니다.</p>
          <div className="mt-2">
            <McpConnect mcps={mcps} mode="full" onStatusChange={onStatusChange} />
          </div>
        </div>
```

- [ ] **Step 6: Wire Step5 summary strip + warning gate**

`components/steps/Step5Deploy.tsx` 상단에 import `{ McpConnect }` 및 `import type { McpConnectionStatus } from '../../lib/mcpStatus'` 추가. props 타입에 `mcpStatuses: McpConnectionStatus[]` 추가하고 구조분해에 포함. 배포 버튼 위(렌더 트리 상단)에 삽입:

```tsx
{(() => {
  const pending = mcpStatuses.filter((s) => s.state !== 'connected' && s.state !== 'manual')
  return pending.length > 0 ? (
    <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800">
      아직 연결되지 않은 MCP: {pending.map((s) => s.id).join(', ')} — 지금 배포해도 되지만, 인증 완료 전엔 해당 기능이 동작하지 않습니다.
    </div>
  ) : null
})()}
<McpConnect mcps={mcpStatuses.map((s) => s.id)} mode="summary" />
```

- [ ] **Step 7: Wire props in page.tsx**

`app/page.tsx`:

```tsx
// useWizard() 구조분해에 추가
    mcpStatuses,
    setMcpStatuses,

// Step3Tasks 사용처에 prop 추가
                  onStatusChange={setMcpStatuses}

// Step5Deploy 사용처를 교체
              <Step5Deploy formData={formData} preflightOk={isPreflightOk} mcpStatuses={mcpStatuses} onPrev={prevStep} />
```

- [ ] **Step 8: Update existing Step3 test for the new MCP block**

`__tests__/components/steps/Step3Tasks.test.tsx` 는 정적 뱃지(`screen.getByText('Gmail')`)를 검증한다. McpConnect는 `/api/mcp/status` fetch에 의존하므로 fetch를 stub 하고, MCP 칩 단언 대신 "감지된 id가 onMcpsChange로 전달되는지"만 검증하도록 두 테스트를 교체한다.

```tsx
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Step3Tasks } from '../../../components/steps/Step3Tasks'
import type { TasksForm } from '../../../lib/types'

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) =>
    String(url).startsWith('/api/mcp/status')
      ? ({ ok: true, json: async () => [] } as Response)
      : ({ ok: true, json: async () => ({ ok: true, needsAuth: false }) } as Response),
  ))
})
afterEach(() => { vi.unstubAllGlobals() })

describe('Step3Tasks', () => {
  it('auto-detects MCP ids from the task text', async () => {
    const seen: string[][] = []
    function Harness() {
      const [tasks, setTasks] = useState<TasksForm>({ daily: '', weekly: '', instant: '' })
      const [mcps, setMcps] = useState<string[]>([])
      return (
        <Step3Tasks
          value={tasks} mcps={mcps}
          onChange={(v) => setTasks((c) => ({ ...c, ...v }))}
          onMcpsChange={(m) => { setMcps(m); seen.push(m) }}
          onNext={() => {}} onPrev={() => {}}
        />
      )
    }
    render(<Harness />)
    await userEvent.type(screen.getByLabelText('매일'), '오늘 일정과 새 메일을 통합 브리핑')
    await waitFor(() => expect(seen.some((m) => m.includes('gmail') && m.includes('calendar'))).toBe(true))
  })
})
```

> 메모: `Step4Permissions.test.tsx` 등 다른 기존 테스트는 MCP 칩에 의존하지 않으므로 변경 불필요. Step5Deploy 테스트가 있으면 `mcpStatuses={[]}` 기본 prop을 추가한다.

- [ ] **Step 9: Run the affected tests**

Run: `npx vitest run __tests__/hooks/useWizard.test.ts __tests__/components/steps/Step3Tasks.test.tsx`
Expected: PASS

- [ ] **Step 10: Commit**

```bash
git add hooks/useWizard.ts components/steps/Step3Tasks.tsx components/steps/Step5Deploy.tsx app/page.tsx __tests__/hooks/useWizard.test.ts __tests__/components/steps/Step3Tasks.test.tsx
git commit -m "위저드 통합: Step3 McpConnect 교체, Step5 요약/경고 게이트, useWizard 상태"
```

---

### Task 7: provisioner 검증 로그 (선택)

**Files:**
- Modify: `lib/provisioner.ts` (배포 로그에 MCP 연결 상태 한 줄 추가)
- Test: `__tests__/lib/provisioner.test.ts` (기존 파일에 케이스 추가)

**Interfaces:**
- Consumes: `inspectMcpStatus`/`McpConnectionStatus` (Task 2). 기존 `provisionBot` 시그니처에 5번째 선택 인자 `verify?` 추가.

- [ ] **Step 1: Write the failing test**

```ts
// __tests__/lib/provisioner.test.ts 에 추가 (baseFormData()는 기존 테스트의 폼 빌더 재사용)
it('logs mcp connection summary when an inspector is provided', () => {
  const form = baseFormData()
  form.mcps = ['firecrawl']
  const result = provisionBot('/tmp/root', form, undefined, undefined, {
    inspectMcp: () => [{ id: 'firecrawl', tier: 'key', state: 'connected' }],
  })
  expect(result.logs.some((l) => l.includes('firecrawl=connected'))).toBe(true)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/lib/provisioner.test.ts`
Expected: FAIL — `provisionBot` 5번째 인자 미지원

- [ ] **Step 3: Implement**

`lib/provisioner.ts`:

```ts
import type { McpConnectionStatus } from './mcpStatus'

export interface VerifyDeps { inspectMcp?: (ids: string[]) => McpConnectionStatus[] }

// provisionBot 시그니처에 verify 인자 추가:
export function provisionBot(
  rootDir: string,
  formData: WizardFormData,
  channels: ChannelsState = { channelsRunning: false, channelsCwd: null, pid: null },
  activation?: ActivationDeps,
  verify?: VerifyDeps,
): ProvisionResult {
  // ...기존 본문 끝, channelsLog 관련 push 직후, return 직전에:
  if (verify?.inspectMcp && formData.mcps.length > 0) {
    const mcpStatuses = verify.inspectMcp(formData.mcps)
    logs.push(`MCP 연결 상태: ${mcpStatuses.map((s) => `${s.id}=${s.state}`).join(', ')}`)
  }
  // return { logs, files }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run __tests__/lib/provisioner.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/provisioner.ts __tests__/lib/provisioner.test.ts
git commit -m "provisioner: 배포 로그에 MCP 연결 상태 요약 추가(선택 deps)"
```

---

### Task 8: 전체 검증

- [ ] **Step 1: Run the full test suite**

Run: `npm test`
Expected: 전체 PASS(신규 포함). 실패 시 해당 태스크로 돌아가 수정.

- [ ] **Step 2: Type/build check**

Run: `npm run build`
Expected: 빌드 성공(타입 에러 0). 새 `app/api/mcp/**` 라우트 인식 확인.

- [ ] **Step 3: Lint**

Run: `npm run lint`
Expected: 신규 파일 lint 통과.

- [ ] **Step 4: Final commit (if anything adjusted)**

```bash
git add -A
git commit -m "MCP 자동 연결: 전체 검증 통과"
```

---

## Self-Review (작성자 체크 결과)

**1. Spec coverage:**
- catalog tier 분류 → Task 1 ✓
- 상태 조사(`claude mcp list`) → Task 2 ✓
- 설치(`claude mcp add`, 시크릿) → Task 3 ✓
- status/install API → Task 4 ✓
- McpConnect 칩 상태머신 + 폴링 + 자동등록 + 키입력 + manual 안내 → Task 5 ✓
- Step3 교체 / Step4·5 스트립 / useWizard / Step5 게이트 → Task 6 ✓
- provisioner 검증 로그(선택) → Task 7 ✓
- 에러 처리(CLI 부재 graceful, 설치 실패 surface, 미인증 경고-only, unknown→manual) → Task 2/3/5 ✓
- 불변식(모든 recommend id가 catalog에) → Task 1 ✓

**2. Placeholder scan:** TBD/TODO 없음. Pipeboard URL은 구체값 + 1회 검증 메모로 처리.

**3. Type consistency:** `McpConnectionStatus`/`McpState`는 Task 2 정의, Task 4·5·6·7이 동일 시그니처로 소비. `installMcp(id, secrets?, deps?)`·`inspectMcpStatus(ids, deps?)` 인자 순서 전 태스크 일치 ✓.

**스펙 대비 정직성 보정 1건:** auto tier OAuth는 대시보드가 직접 팝업을 못 띄우므로 "자동 등록 + claude `/mcp` 인증 안내 + 폴링"으로 구현(스펙의 `window.open(authUrl)` 대체). Task 3/5에 반영.
