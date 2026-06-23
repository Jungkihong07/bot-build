# MCP 자동 연결 (추천 → UI 자동 등록·인증) — 설계

- 날짜: 2026-06-23
- 대상: `bot-build/dashboard` (Next.js 위저드)
- 상태: 설계 승인 대기

## 1. 배경 / 문제

현재 위저드는 업무 텍스트에서 MCP를 자동 감지(`lib/mcpRecommend.ts`)하고, 권한을 자동 채우고(`lib/mcpPermissions.ts`), 배포 시 `CLAUDE.md`에 `## MCP` 목록을 **글로만** 기록한다(`lib/provisioner.ts`). 즉 MCP id는 "이름표"일 뿐, 실제로 Claude Code에 MCP 서버를 등록(`.mcp.json` / `claude mcp add`)하거나 인증을 연결하는 단계가 **없다**. 사용자는 추천만 보고 설치는 직접 해야 한다.

목표: 추천된 MCP를 UI에서 **자동 등록**하고, 인증을 **한 번의 클릭/키 입력**으로 끝내, 배포 시점에는 연결이 이미 완료돼 있게 한다.

## 2. 핵심 제약 (조사 기반)

MCP는 설치/인증 방식이 3가지 archetype으로 갈린다. 이를 catalog의 **tier**로 모델링한다.

| tier | 의미 | 등록 | 인증 | 예시 |
|---|---|---|---|---|
| `auto` | 원격 HTTP 서버 | `claude mcp add --transport http <name> <url>` (무인) | 브라우저 OAuth **1클릭** | notion, figma, meta-ads, google-ads (Pipeboard) |
| `key` | 로컬 npx 서버 | `claude mcp add <name> -e KEY=… -- npx -y <pkg>` (키 받으면 무인) | API 키 인라인 입력 → **완전 자동** | firecrawl, youtube-data |
| `manual` | 무거운 셋업 (GCP OAuth 클라이언트 / gcloud ADC / 토큰 승인 / 공식 서버 부재) | 안내만 | 사용자가 직접 | gmail, calendar, google-sheets, ga4, buffer |

**정직성 원칙**: `manual` tier는 가짜 자동화 버튼을 만들지 않는다. 딥링크 + 단계 안내 카드로 graceful degrade 한다.

### 확정 catalog (v1)

| id | tier | server | authKind | 비고 |
|---|---|---|---|---|
| firecrawl | key | `npx -y firecrawl-mcp` | apiKey (`FIRECRAWL_API_KEY`) | 키 발급: firecrawl.dev/app/api-keys |
| youtube-data | key | `npx -y @kirbah/mcp-youtube` | apiKey (`YOUTUBE_API_KEY`) | 키 발급: GCP 콘솔, YouTube Data API v3 |
| notion | auto | `https://mcp.notion.com/mcp` | oauth | 호스티드, 1클릭 |
| figma | auto | `https://mcp.figma.com/mcp` | oauth | PAT 대안 가능하나 v1은 oauth |
| meta-ads | auto | Pipeboard 원격 URL | oauth/token | pipeboard.co/api-tokens |
| google-ads | auto | Pipeboard 원격 URL | oauth/token | meta-ads와 동일 Pipeboard 토큰 |
| gmail | manual | — | oauth(GCP) | Google Workspace 커넥터/로컬 서버, GCP OAuth 클라이언트 필요 |
| calendar | manual | — | oauth(GCP) | 〃 |
| google-sheets | manual | — | oauth(GCP) | 〃 |
| ga4 | manual | `google-analytics-mcp` | gcloud ADC | `gcloud auth application-default login` 필요 |
| buffer | manual | 커뮤니티 npx | apiToken | 공식 단일 서버 없음(파편화) → v1 안내형 |

**불변식**: `MCP_KEYWORD_MAP`이 낼 수 있는 모든 id는 catalog에 엔트리가 존재한다(테스트로 강제).

## 3. 아키텍처

기존 코드 결을 따른다: **상태/설치 로직은 순수함수 + deps 주입**(테스트용), **API 라우트는 얇은 래퍼**, **스텝은 표현 전용**. `lib/activationStatus.ts` + `app/api/activation-status/route.ts` + `PreflightBadge` 패턴을 그대로 복제한다.

설계 원칙 — **자동 등록과 비동기 인증의 분리**:
- 등록(빠름·무인)은 MCP 감지 즉시 백그라운드 발사.
- 인증(느림·사람 개입)은 칩별 비동기 액션. 순서 무관·병렬. 사용자는 인증을 백그라운드로 두고 위저드를 계속 진행.
- 연결 상태가 Step3→4→5로 동행. Step5는 설치가 아니라 **검증 게이트**(미인증이면 hard-block 아닌 경고).

### 컴포넌트 / 데이터 흐름

```
lib/mcpCatalog.ts   ── 단일 진실원천: id → { label, tier, authKind, install }
        │
        ├── lib/mcpStatus.ts   inspectMcpStatus(ids, deps) → McpConnectionStatus[]
        │        (claude mcp list 파싱 + .mcp.json 읽기, spawn 주입)
        │
        └── lib/mcpInstall.ts  installMcp(id, secrets?, deps) → InstallOutcome
                 (tier별 claude mcp add 명령 생성/실행, spawn 주입)

app/api/mcp/status/route.ts   GET  ?ids=a,b  → inspectMcpStatus
app/api/mcp/install/route.ts  POST { id, secrets? } → installMcp

components/McpConnect.tsx      칩 상태머신 패널 (폴링 + 인라인 키 + 연결 버튼)
        │
        ├── Step3Tasks: 정적 뱃지를 McpConnect로 교체, auto/key는 감지 즉시 자동 등록 발사
        ├── Step4/Step5: 읽기전용 요약 스트립 (onStatusChange → useWizard에 요약 lift)
        └── Step5: 검증 게이트(미인증 경고)
```

### 칩 상태머신

```
not-installed ──(자동등록)──▶ installing ──▶ needs-auth ──(OAuth/키)──▶ connected
                                  │                                         ▲
                                  └──(실패)──▶ failed ──(재시도)────────────┘
manual tier: ──▶ manual (안내 카드, 자동 전이 없음)
```

## 4. 모듈 상세

### `lib/mcpCatalog.ts`
```ts
export type McpTier = 'auto' | 'key' | 'manual'
export type McpAuthKind = 'oauth' | 'apiKey' | 'apiToken' | 'gcloud' | 'none'
export interface McpCatalogEntry {
  id: string
  label: string
  tier: McpTier
  authKind: McpAuthKind
  install:
    | { method: 'mcp-add-http'; url: string }                 // auto
    | { method: 'mcp-add-stdio'; command: string[]; envKey: string; keyUrl: string } // key
    | { method: 'manual'; guideUrl: string; steps: string[] } // manual
}
export const MCP_CATALOG: Record<string, McpCatalogEntry>
export function catalogEntry(id: string): McpCatalogEntry | undefined
```

### `lib/mcpStatus.ts`
```ts
export type McpState = 'not-installed' | 'installing' | 'needs-auth' | 'connected' | 'failed' | 'manual'
export interface McpConnectionStatus { id: string; tier: McpTier; state: McpState; detail?: string }
export interface InspectMcpDeps {
  listMcp?: () => string       // `claude mcp list` 출력
  readMcpJson?: () => string   // 프로젝트 .mcp.json
  cliPath?: string
}
export function inspectMcpStatus(ids: string[], deps?: InspectMcpDeps): McpConnectionStatus[]
```
- `claude mcp list` 출력에서 서버명/연결표시(✓ connected / needs auth)를 파싱해 매핑.
- CLI 부재/실패 → 전부 `not-installed`(또는 manual은 `manual`)로 graceful.
- `resolveCliPath()` 재사용.

### `lib/mcpInstall.ts`
```ts
export interface InstallMcpDeps { runAdd?: (args: string[]) => { status: number; stderr: string }; cliPath?: string }
export interface InstallOutcome { id: string; ok: boolean; needsAuth: boolean; authUrl?: string; error?: string }
export function installMcp(id: string, secrets?: Record<string,string>, deps?: InstallMcpDeps): InstallOutcome
```
- `mcp-add-http`: `mcp add <id> --transport http <url>` 실행 → `{ ok, needsAuth:true }` (oauth는 클라이언트가 별도 연결).
- `mcp-add-stdio`: 키 필수. `mcp add <id> -e <envKey>=<secret> -- <command…>` → `{ ok, needsAuth:false }`.
- `manual`: no-op → `{ ok:false, needsAuth:false, error:'manual' }` (UI가 안내 카드 표시).
- 명령 인자는 `shellQuote` 불필요(spawn argv 직접 전달), 시크릿은 로그에 남기지 않는다.

### API 라우트
- `GET /api/mcp/status?ids=firecrawl,notion` → `NextResponse.json(inspectMcpStatus(ids))`
- `POST /api/mcp/install` body `{ id, secrets? }` → `NextResponse.json(installMcp(id, secrets))`
- 시크릿은 응답/로그에 에코하지 않는다.

### `components/McpConnect.tsx`
- props: `mcps: string[]`, `mode: 'full' | 'summary'`, `onStatusChange?(statuses)`.
- `full`(Step3): 칩 + tier별 인터랙션.
  - `key`: 인라인 키 입력 → `/api/mcp/install`(secrets) → 폴링.
  - `auto`: "연결" 버튼 → install(등록) → `authUrl`을 `window.open` → 폴링으로 connected 확인.
  - `manual`: 안내 카드(딥링크 + steps), 자동 전이 없음.
  - 감지 즉시 `auto`/`key`(키 있으면)·등록 가능한 건 자동 발사.
- `summary`(Step4/Step5): 읽기전용 상태 요약.
- 폴링: `/api/mcp/status` 2~3s 간격, 모두 `connected`/`manual`이면 중단.

### useWizard / page 통합
- `useWizard`에 `mcpStatuses: McpConnectionStatus[]` + `setMcpStatuses` 추가(요약만).
- Step3에 `<McpConnect mode="full" onStatusChange={setMcpStatuses} />`.
- Step4/Step5 상단에 `<McpConnect mode="summary" />` 스트립.
- Step5 게이트: `manual` 외 `connected` 아닌 항목이 있으면 경고 배너(배포는 허용).

### provisioner
- 설치 책임은 갖지 않는다(`CLAUDE.md ## MCP` 기록은 유지).
- 선택: 배포 로그에 `inspectMcpStatus` 결과를 한 줄 추가해 검증 흔적 남김.

## 5. 에러 처리

- `claude` CLI 부재: 상태 전부 `not-installed`, install은 `{ ok:false, error:'claude CLI 없음' }` + 칩에 안내.
- 등록 실패: 칩 `failed` + stderr 요약 + 재시도 버튼.
- OAuth 미완료: `needs-auth` 유지. Step5는 경고만(hard-block 아님).
- 알 수 없는 id(카탈로그 부재): `manual`로 폴백 + "지원 예정" 안내.
- 시크릿 유출 방지: 키는 전송 즉시 사용, 응답/로그/상태에 미포함.

## 6. 테스트 (기존 결: 순수함수 단위 + 컴포넌트)

- `__tests__/lib/mcpCatalog.test.ts` — 스키마 무결성, **모든 recommend 가능한 id가 catalog에 존재**(불변식), tier별 install 형태 일치.
- `__tests__/lib/mcpStatus.test.ts` — `claude mcp list` 샘플 출력 → 상태 매핑(연결/미인증/부재), CLI 부재 graceful.
- `__tests__/lib/mcpInstall.test.ts` — tier별 add 인자 생성(http/stdio), key 누락 시 거부, manual no-op, 시크릿 비유출.
- `__tests__/components/McpConnect.test.tsx` — 칩 상태머신(미설치→설치중→인증필요→연결), manual 안내 렌더, key 입력 흐름(fetch mock).
- `__tests__/api/` — status/install 라우트 happy/에러 경로.

## 7. 범위 밖 (YAGNI)

- manual tier의 실제 자동화(GCP OAuth 클라이언트 프로비저닝, gcloud 래핑) — v1 제외, 안내만.
- buffer 공식 서버 선정 — 미정, 안내형.
- MCP 제거/언인스톤 UI — 제외.
- 추천 엔진의 tier 인지(추천 자체 변경) — 제외, catalog만 tier 보유.

## 8. 작업 순서 (구현 계획용 개요)

1. `lib/mcpCatalog.ts` + catalog 테스트(불변식).
2. `lib/mcpStatus.ts` + 테스트.
3. `lib/mcpInstall.ts` + 테스트.
4. `app/api/mcp/status`, `app/api/mcp/install` 라우트 + 테스트.
5. `components/McpConnect.tsx`(full/summary) + 컴포넌트 테스트.
6. Step3 교체 / Step4·5 스트립 / useWizard 상태 / Step5 게이트.
7. provisioner 검증 로그(선택).
8. 전체 `npm test` + `npm run build` 검증.
