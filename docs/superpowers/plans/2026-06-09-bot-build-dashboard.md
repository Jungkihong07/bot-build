# Bot Build Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** bot-build 스킬의 Q1~Q4 CLI 플로우를 Next.js 웹 위저드로 구현한다. 브라우저에서 5단계 폼 완료 → `claude -p` subprocess 호출 → 파일 생성 + launchd 등록 자동 실행.

**Architecture:** Next.js App Router + React. `/api/preflight`로 환경 체크, `/api/deploy`로 `claude -p` subprocess 실행, SSE로 실시간 로그 스트리밍. 프리셋 A~H는 `presets.md` 데이터를 TypeScript 객체로 변환해 재사용.

**Tech Stack:** Next.js 14, React 18, Tailwind CSS, TypeScript, Vitest + @testing-library/react

---

## File Map

```
bot-build/dashboard/
├── package.json
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── app/
│   ├── layout.tsx
│   ├── page.tsx                    ← 위저드 루트 (Sidebar + Step 컨테이너)
│   ├── globals.css
│   └── api/
│       ├── preflight/route.ts      ← Pre-flight 4가지 체크
│       ├── deploy/route.ts         ← claude -p subprocess 실행
│       └── status/[jobId]/route.ts ← SSE 배포 로그 스트리밍
├── components/
│   ├── Sidebar.tsx
│   ├── PreflightBadge.tsx
│   └── steps/
│       ├── Step1Preset.tsx
│       ├── Step2Persona.tsx
│       ├── Step3Tasks.tsx
│       ├── Step4Permissions.tsx
│       └── Step5Deploy.tsx
├── lib/
│   ├── types.ts                    ← WizardState, PreflightResult, Preset 타입
│   ├── presets.ts                  ← A~H 프리셋 데이터
│   └── claude.ts                   ← claude -p subprocess 래퍼
├── hooks/
│   └── useWizard.ts                ← 위저드 상태 (currentStep, formData)
└── __tests__/
    ├── lib/presets.test.ts
    ├── lib/claude.test.ts
    ├── hooks/useWizard.test.ts
    ├── components/Sidebar.test.tsx
    ├── components/steps/Step1Preset.test.tsx
    └── api/preflight.test.ts
```

---

## Task 1: 프로젝트 스캐폴딩

**Files:**
- Create: `bot-build/dashboard/package.json`
- Create: `bot-build/dashboard/next.config.ts`
- Create: `bot-build/dashboard/tailwind.config.ts`
- Create: `bot-build/dashboard/tsconfig.json`

- [ ] **Step 1: dashboard 디렉토리 생성 + Next.js 앱 초기화**

```bash
cd /Users/gihong_noteubug/Documents/project/study/marketing-os-mcp-setup/bot-build
mkdir -p dashboard && cd dashboard
npx create-next-app@latest . --typescript --tailwind --app --no-src-dir --no-import-alias --yes
```

Expected: `dashboard/` 내 Next.js 앱 생성 완료

- [ ] **Step 2: Vitest + testing-library 설치**

```bash
cd dashboard
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

- [ ] **Step 3: vitest.config.ts 생성**

```typescript
// dashboard/vitest.config.ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    globals: true,
  },
})
```

- [ ] **Step 4: vitest.setup.ts 생성**

```typescript
// dashboard/vitest.setup.ts
import '@testing-library/jest-dom'
```

- [ ] **Step 5: package.json scripts에 test 추가**

```json
"scripts": {
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "test": "vitest run",
  "test:watch": "vitest"
}
```

- [ ] **Step 6: 테스트 실행 확인**

```bash
npm test
```
Expected: "No test files found" (아직 테스트 없음, 에러 없이 종료)

- [ ] **Step 7: Commit**

```bash
git add dashboard/
git commit -m "feat: scaffold Next.js dashboard app with Vitest"
```

---

## Task 2: 타입 정의

**Files:**
- Create: `dashboard/lib/types.ts`
- Create: `dashboard/__tests__/lib/types.test.ts`

- [ ] **Step 1: types.ts 작성**

```typescript
// dashboard/lib/types.ts

export type PresetId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'Z'

export interface Preset {
  id: PresetId
  icon: string
  name: string
  summary: string
  q1: { tone: string; language: string; maxLines: number; emoji: string }
  q2: { daily: string; weekly: string; instant: string }
  q3: { allow: string[]; approvalRequired: string[]; deny: string[] }
  q4: 'A' | 'B'
  mcps: string[]
}

export interface PersonaForm {
  signature: string   // e.g. "개발자님, ..."
  tone: 'subordinate' | 'friendly' | 'formal'
  language: 'ko' | 'en' | 'mixed'
  maxLines: number    // 1-10
}

export interface TasksForm {
  daily: string
  weekly: string
  instant: string
}

export interface PermissionsForm {
  allow: string[]
  approvalRequired: string[]
  deny: string[]
}

export interface WizardFormData {
  preset: PresetId | null
  persona: PersonaForm
  tasks: TasksForm
  permissions: PermissionsForm
}

export interface WizardState {
  currentStep: 1 | 2 | 3 | 4 | 5
  formData: WizardFormData
  isPreflightOk: boolean
}

export interface PreflightResult {
  symlink: boolean
  token: boolean
  chatId: { ok: boolean; senderId: string | null }
  dmPolicy: 'allowlist' | 'pairing' | 'disabled' | null
}

export interface DeployRequest {
  formData: WizardFormData
}

export interface DeployResponse {
  jobId: string
}
```

- [ ] **Step 2: Commit**

```bash
git add dashboard/lib/types.ts
git commit -m "feat: add wizard TypeScript types"
```

---

## Task 3: 프리셋 데이터

**Files:**
- Create: `dashboard/lib/presets.ts`
- Create: `dashboard/__tests__/lib/presets.test.ts`

- [ ] **Step 1: 실패 테스트 작성**

```typescript
// dashboard/__tests__/lib/presets.test.ts
import { describe, it, expect } from 'vitest'
import { PRESETS, getPreset } from '../../lib/presets'

describe('presets', () => {
  it('A~H + Z 9개 프리셋이 존재한다', () => {
    expect(Object.keys(PRESETS)).toHaveLength(9)
    expect(PRESETS['A']).toBeDefined()
    expect(PRESETS['Z']).toBeDefined()
  })

  it('프리셋 A는 일정·메일 매니저이다', () => {
    const a = PRESETS['A']
    expect(a.id).toBe('A')
    expect(a.q1.tone).toBe('subordinate')
    expect(a.q1.language).toBe('ko')
    expect(a.q1.maxLines).toBe(5)
    expect(a.mcps).toContain('gmail')
    expect(a.mcps).toContain('calendar')
  })

  it('getPreset은 존재하지 않는 ID에 null을 반환한다', () => {
    expect(getPreset('X' as any)).toBeNull()
  })
})
```

- [ ] **Step 2: 테스트 실행 확인 (실패)**

```bash
npm test -- presets
```
Expected: FAIL "Cannot find module '../../lib/presets'"

- [ ] **Step 3: presets.ts 구현**

```typescript
// dashboard/lib/presets.ts
import type { Preset, PresetId } from './types'

export const PRESETS: Record<PresetId, Preset> = {
  A: {
    id: 'A', icon: '📅', name: '일정·메일 매니저',
    summary: '매일 07:00 일정+메일 통합 브리핑 · VIP 즉시 알림',
    q1: { tone: 'subordinate', language: 'ko', maxLines: 5, emoji: '✅ ⚠️ 🚨' },
    q2: {
      daily: '일정+메일 통합 브리핑 · 07:00 · list_events(today) + search_threads(newer_than:1d)',
      weekly: '지난주 회의 요약 + 미답신 메일 정리 · 월 07:00',
      instant: 'VIP 메일 도착 · 일정 변경·취소 알림',
    },
    q3: {
      allow: ['list_*', 'search_*', 'get_*', 'read_*'],
      approvalRequired: ['메일 발송', '일정 생성·수정', '참석자 추가'],
      deny: ['메일 삭제', '일정 삭제', '회의 취소'],
    },
    q4: 'A',
    mcps: ['gmail', 'calendar'],
  },
  B: {
    id: 'B', icon: '📊', name: '마케팅 매니저',
    summary: '매일 ROAS·매출 브리핑 · 매시간 광고 감시',
    q1: { tone: 'subordinate', language: 'ko', maxLines: 5, emoji: '✅ ⚠️ 🚨' },
    q2: {
      daily: 'daily-briefing · 07:00 · 어제 ROAS + 매출 시트 + CS 메일',
      weekly: 'weekly-report + integrated-ad-report · 월 07:00',
      instant: 'check-ads · 매시간 · ROAS < 2.0 또는 -30% 급락',
    },
    q3: {
      allow: ['광고 인사이트 조회', '시트 read', '메일 search'],
      approvalRequired: ['메일 발송', 'CS 답신', '일정 생성'],
      deny: ['광고 예산 변경', '캠페인 일시중지·삭제'],
    },
    q4: 'A',
    mcps: ['meta-ads', 'google-ads', 'google-sheets', 'gmail'],
  },
  C: {
    id: 'C', icon: '✍️', name: '콘텐츠 매니저',
    summary: '매일 트렌드·경쟁사 · 매주 뉴스레터 발행',
    q1: { tone: 'friendly', language: 'ko', maxLines: 10, emoji: '✅ ⚠️' },
    q2: {
      daily: 'research-trend + research-competitor · 07:00',
      weekly: 'email-newsletter + send-newsletter · 월 07:00',
      instant: 'research-competitor · 매시간 · 경쟁사 변경',
    },
    q3: {
      allow: ['트렌드 조회', 'Draft 작성', '노션 fetch'],
      approvalRequired: ['발송', 'SNS 게시', '노션 페이지 생성'],
      deny: ['브랜드 보이스 변경', '콘텐츠 삭제'],
    },
    q4: 'B',
    mcps: ['firecrawl', 'gmail', 'notion', 'buffer'],
  },
  D: {
    id: 'D', icon: '🔬', name: '리서치 인텔리전스',
    summary: '경쟁사+트렌드 모니터링 · VoC·SEO 주간 리포트',
    q1: { tone: 'subordinate', language: 'ko', maxLines: 5, emoji: '✅ ⚠️' },
    q2: {
      daily: 'competitor-monitor + trend-scanner · 07:00',
      weekly: 'voc-analyzer + seo-keyword-research · 월 07:00',
      instant: 'competitor-monitor · 매시간 · 가격/신상품 변경',
    },
    q3: {
      allow: ['경쟁사·트렌드·VoC 조회·분석'],
      approvalRequired: ['노션 페이지 생성', '보고서 게시'],
      deny: ['외부 사이트 자동 액션·구매'],
    },
    q4: 'B',
    mcps: ['firecrawl', 'youtube-data', 'google-sheets', 'notion'],
  },
  E: {
    id: 'E', icon: '📝', name: '콘텐츠 파이프라인',
    summary: '콘텐츠 캘린더 · 6축 품질검수 · AB 카피',
    q1: { tone: 'friendly', language: 'ko', maxLines: 10, emoji: '✅ ⚠️' },
    q2: {
      daily: 'content-calendar · 07:00',
      weekly: 'email-newsletter + ad-copy-ab + quality-reviewer-6axis · 월 07:00',
      instant: 'quality-reviewer-6axis · 발행 직전 · 품질 < 3.5',
    },
    q3: {
      allow: ['콘텐츠 Draft·캘린더 조회·6축 점수'],
      approvalRequired: ['발송', 'SNS 게시', '노션 생성', 'Figma 작업'],
      deny: ['브랜드 가이드 변경', '콘텐츠 삭제'],
    },
    q4: 'B',
    mcps: ['gmail', 'notion', 'buffer', 'figma'],
  },
  F: {
    id: 'F', icon: '💰', name: '광고 옵스',
    summary: '3매체 ROAS+CPA 일일/주간 통합',
    q1: { tone: 'subordinate', language: 'ko', maxLines: 3, emoji: '✅ ⚠️ 🚨' },
    q2: {
      daily: 'analyze-meta + analyze-google-ads + analyze-naver-ads · 07:00',
      weekly: 'integrated-ad-report + analyze-abtest · 월 07:00',
      instant: 'check-ads · 매시간 · ROAS < 2.0 · -30% 급락',
    },
    q3: {
      allow: ['광고 조회·분석·인사이트·A/B 통계'],
      approvalRequired: ['콘셉트 변경', 'A/B 시작', '신규 캠페인 생성'],
      deny: ['예산 변경', '캠페인 일시중지·삭제'],
    },
    q4: 'B',
    mcps: ['meta-ads', 'google-ads', 'notion'],
  },
  G: {
    id: 'G', icon: '📊', name: 'GA4 데이터 분석',
    summary: '매일 트래픽·전환 · 매주 HTML 리포트',
    q1: { tone: 'subordinate', language: 'ko', maxLines: 5, emoji: '✅ ⚠️ 🚨' },
    q2: {
      daily: 'ga4-analyzer · 07:00 · 어제 트래픽·전환·이탈률',
      weekly: 'ga4-html-report + ga4-notion-publisher · 월 07:00',
      instant: 'ga4-analyzer · 매시간 · 전환율 -50% 급락',
    },
    q3: {
      allow: ['GA4 모든 조회·리포트 작성'],
      approvalRequired: ['노션 페이지 게시', 'HTML 외부 공유'],
      deny: ['GA4 설정 변경', '이벤트 삭제'],
    },
    q4: 'B',
    mcps: ['ga4', 'notion', 'google-sheets'],
  },
  H: {
    id: 'H', icon: '🎯', name: 'CRM 리텐션',
    summary: 'CS 메일 자동 분류·Draft · LTV 분석',
    q1: { tone: 'friendly', language: 'ko', maxLines: 5, emoji: '✅ ⚠️ 🚨' },
    q2: {
      daily: 'cs-responder · 07:00 · CS 분류+Draft+VIP 알림',
      weekly: 'ltv-analyzer + customer-data-unifier · 월 07:00',
      instant: 'cs-responder · 메일 도착 즉시 · 컴플레인·VIP·결제 오류',
    },
    q3: {
      allow: ['CS 조회·분류·LTV 분석·Draft 작성'],
      approvalRequired: ['메일 발송', 'VIP 답신', '환불 처리'],
      deny: ['고객 데이터 삭제', '메일 일괄 발송 (10건+)'],
    },
    q4: 'B',
    mcps: ['gmail', 'google-sheets', 'notion'],
  },
  Z: {
    id: 'Z', icon: '🎨', name: '직접 설계',
    summary: 'Q1~Q4 직접 입력 (커스텀)',
    q1: { tone: 'subordinate', language: 'ko', maxLines: 5, emoji: '✅ ⚠️' },
    q2: { daily: '', weekly: '', instant: '' },
    q3: { allow: [], approvalRequired: [], deny: [] },
    q4: 'A',
    mcps: [],
  },
}

export function getPreset(id: PresetId): Preset | null {
  return PRESETS[id] ?? null
}
```

- [ ] **Step 4: 테스트 실행 (통과)**

```bash
npm test -- presets
```
Expected: PASS 3 tests

- [ ] **Step 5: Commit**

```bash
git add dashboard/lib/presets.ts dashboard/__tests__/lib/presets.test.ts
git commit -m "feat: add A~H+Z preset data with tests"
```

---

## Task 4: Claude subprocess 래퍼

**Files:**
- Create: `dashboard/lib/claude.ts`
- Create: `dashboard/__tests__/lib/claude.test.ts`

- [ ] **Step 1: 실패 테스트 작성**

```typescript
// dashboard/__tests__/lib/claude.test.ts
import { describe, it, expect, vi } from 'vitest'
import { buildDeployPrompt, claudeCliPath } from '../../lib/claude'
import type { WizardFormData } from '../../lib/types'

describe('claude', () => {
  it('claudeCliPath는 문자열이다', () => {
    expect(typeof claudeCliPath()).toBe('string')
  })

  it('buildDeployPrompt는 프리셋 정보를 포함한다', () => {
    const formData: WizardFormData = {
      preset: 'A',
      persona: { signature: '개발자님', tone: 'subordinate', language: 'ko', maxLines: 5 },
      tasks: { daily: '매일 브리핑', weekly: '주간 요약', instant: 'VIP 알림' },
      permissions: { allow: ['list_*'], approvalRequired: ['발송'], deny: ['삭제'] },
    }
    const prompt = buildDeployPrompt(formData)
    expect(prompt).toContain('프리셋: A')
    expect(prompt).toContain('bot-build')
    expect(prompt).toContain('STEP 4')
    expect(prompt).toContain('STEP 5.7')
  })
})
```

- [ ] **Step 2: 테스트 실행 (실패)**

```bash
npm test -- claude
```
Expected: FAIL "Cannot find module '../../lib/claude'"

- [ ] **Step 3: claude.ts 구현**

```typescript
// dashboard/lib/claude.ts
import { exec } from 'child_process'
import { promisify } from 'util'
import type { WizardFormData } from './types'

const execAsync = promisify(exec)

export function claudeCliPath(): string {
  // claude CLI는 PATH에 있거나 ~/.claude/local/claude
  return process.env.CLAUDE_CLI_PATH ?? 'claude'
}

export function buildDeployPrompt(formData: WizardFormData): string {
  const { preset, persona, tasks, permissions } = formData
  return `bot-build 스킬을 사용해 다음 설정으로 봇을 배포해줘.
STEP 4 종합 분석 → STEP 5 산출물 저장 → STEP 5.7 설치 자동화까지 실행해줘.

프리셋: ${preset}
페르소나:
  - 서명: ${persona.signature}
  - 톤: ${persona.tone}
  - 언어: ${persona.language}
  - 최대 줄수: ${persona.maxLines}

업무 3개:
  - 매일: ${tasks.daily}
  - 매주: ${tasks.weekly}
  - 즉시 알림: ${tasks.instant}

권한 정책:
  - 자동 OK: ${permissions.allow.join(', ')}
  - 승인 필요: ${permissions.approvalRequired.join(', ')}
  - 금지: ${permissions.deny.join(', ')}
`
}

export async function checkClaudeCli(): Promise<boolean> {
  try {
    await execAsync(`${claudeCliPath()} --version`)
    return true
  } catch {
    return false
  }
}
```

- [ ] **Step 4: 테스트 실행 (통과)**

```bash
npm test -- claude
```
Expected: PASS 2 tests

- [ ] **Step 5: Commit**

```bash
git add dashboard/lib/claude.ts dashboard/__tests__/lib/claude.test.ts
git commit -m "feat: add claude CLI subprocess wrapper"
```

---

## Task 5: useWizard 훅

**Files:**
- Create: `dashboard/hooks/useWizard.ts`
- Create: `dashboard/__tests__/hooks/useWizard.test.ts`

- [ ] **Step 1: 실패 테스트 작성**

```typescript
// dashboard/__tests__/hooks/useWizard.test.ts
import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useWizard } from '../../hooks/useWizard'

describe('useWizard', () => {
  it('초기 step은 1이다', () => {
    const { result } = renderHook(() => useWizard())
    expect(result.current.currentStep).toBe(1)
  })

  it('nextStep은 currentStep을 1 증가시킨다', () => {
    const { result } = renderHook(() => useWizard())
    act(() => result.current.nextStep())
    expect(result.current.currentStep).toBe(2)
  })

  it('prevStep은 step 1에서 호출해도 1 미만으로 내려가지 않는다', () => {
    const { result } = renderHook(() => useWizard())
    act(() => result.current.prevStep())
    expect(result.current.currentStep).toBe(1)
  })

  it('setPreset은 preset과 q1~q4를 자동 채운다', () => {
    const { result } = renderHook(() => useWizard())
    act(() => result.current.setPreset('A'))
    expect(result.current.formData.preset).toBe('A')
    expect(result.current.formData.persona.tone).toBe('subordinate')
    expect(result.current.formData.permissions.deny).toContain('메일 삭제')
  })

  it('updateFormData는 부분 업데이트를 병합한다', () => {
    const { result } = renderHook(() => useWizard())
    act(() => result.current.updateFormData('persona', { signature: '개발자님' }))
    expect(result.current.formData.persona.signature).toBe('개발자님')
  })
})
```

- [ ] **Step 2: 테스트 실행 (실패)**

```bash
npm test -- useWizard
```
Expected: FAIL "Cannot find module '../../hooks/useWizard'"

- [ ] **Step 3: useWizard.ts 구현**

```typescript
// dashboard/hooks/useWizard.ts
'use client'
import { useState } from 'react'
import { PRESETS } from '../lib/presets'
import type { WizardState, WizardFormData, PresetId, PersonaForm, TasksForm, PermissionsForm } from '../lib/types'

const initialFormData: WizardFormData = {
  preset: null,
  persona: { signature: '', tone: 'subordinate', language: 'ko', maxLines: 5 },
  tasks: { daily: '', weekly: '', instant: '' },
  permissions: { allow: [], approvalRequired: [], deny: [] },
}

export function useWizard() {
  const [currentStep, setCurrentStep] = useState<WizardState['currentStep']>(1)
  const [formData, setFormData] = useState<WizardFormData>(initialFormData)
  const [isPreflightOk, setIsPreflightOk] = useState(false)

  function nextStep() {
    setCurrentStep(s => Math.min(s + 1, 5) as WizardState['currentStep'])
  }

  function prevStep() {
    setCurrentStep(s => Math.max(s - 1, 1) as WizardState['currentStep'])
  }

  function setPreset(id: PresetId) {
    const preset = PRESETS[id]
    setFormData(prev => ({
      ...prev,
      preset: id,
      persona: {
        signature: '',
        tone: preset.q1.tone as PersonaForm['tone'],
        language: preset.q1.language as PersonaForm['language'],
        maxLines: preset.q1.maxLines,
      },
      tasks: { ...preset.q2 } as TasksForm,
      permissions: {
        allow: [...preset.q3.allow],
        approvalRequired: [...preset.q3.approvalRequired],
        deny: [...preset.q3.deny],
      } as PermissionsForm,
    }))
  }

  function updateFormData<K extends keyof WizardFormData>(
    key: K,
    value: Partial<WizardFormData[K]>
  ) {
    setFormData(prev => ({
      ...prev,
      [key]: typeof prev[key] === 'object' && prev[key] !== null
        ? { ...(prev[key] as object), ...(value as object) }
        : value,
    }))
  }

  return { currentStep, formData, isPreflightOk, setIsPreflightOk, nextStep, prevStep, setPreset, updateFormData }
}
```

- [ ] **Step 4: 테스트 실행 (통과)**

```bash
npm test -- useWizard
```
Expected: PASS 5 tests

- [ ] **Step 5: Commit**

```bash
git add dashboard/hooks/useWizard.ts dashboard/__tests__/hooks/useWizard.test.ts
git commit -m "feat: add useWizard hook with preset auto-fill"
```

---

## Task 6: Pre-flight API Route

**Files:**
- Create: `dashboard/app/api/preflight/route.ts`
- Create: `dashboard/__tests__/api/preflight.test.ts`

- [ ] **Step 1: 실패 테스트 작성**

```typescript
// dashboard/__tests__/api/preflight.test.ts
import { describe, it, expect, vi } from 'vitest'
import { readFileSync, existsSync } from 'fs'

// preflight 체크 로직만 unit test (실제 파일 시스템 대신 mock)
vi.mock('fs', () => ({
  existsSync: vi.fn(),
  readFileSync: vi.fn(),
}))

import { checkToken, checkDmPolicy } from '../../app/api/preflight/checks'

describe('preflight checks', () => {
  it('checkToken: .env 파일 없으면 false', () => {
    vi.mocked(existsSync).mockReturnValue(false)
    expect(checkToken()).toBe(false)
  })

  it('checkToken: DISCORD_BOT_TOKEN 없으면 false', () => {
    vi.mocked(existsSync).mockReturnValue(true)
    vi.mocked(readFileSync).mockReturnValue('OTHER_KEY=value')
    expect(checkToken()).toBe(false)
  })

  it('checkToken: DISCORD_BOT_TOKEN 있으면 true', () => {
    vi.mocked(existsSync).mockReturnValue(true)
    vi.mocked(readFileSync).mockReturnValue('DISCORD_BOT_TOKEN=mytoken123')
    expect(checkToken()).toBe(true)
  })

  it('checkDmPolicy: allowlist면 true', () => {
    vi.mocked(existsSync).mockReturnValue(true)
    vi.mocked(readFileSync).mockReturnValue(JSON.stringify({ dmPolicy: 'allowlist', allowFrom: ['123'] }))
    expect(checkDmPolicy()).toBe('allowlist')
  })
})
```

- [ ] **Step 2: checks.ts 구현**

```typescript
// dashboard/app/api/preflight/checks.ts
import { existsSync, readFileSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'

const DISCORD_DIR = join(homedir(), '.claude', 'channels', 'discord')

export function checkSymlink(): boolean {
  return existsSync(join(homedir(), '.claude', 'skills', 'bot-build'))
}

export function checkToken(): boolean {
  const envPath = join(DISCORD_DIR, '.env')
  if (!existsSync(envPath)) return false
  const content = readFileSync(envPath, 'utf-8')
  return content.includes('DISCORD_BOT_TOKEN=')
}

export function checkChatId(): { ok: boolean; senderId: string | null } {
  const accessPath = join(DISCORD_DIR, 'access.json')
  if (!existsSync(accessPath)) return { ok: false, senderId: null }
  const data = JSON.parse(readFileSync(accessPath, 'utf-8'))
  const senderId: string | null = data.allowFrom?.[0] ?? null
  if (!senderId) return { ok: false, senderId: null }
  const approvedPath = join(DISCORD_DIR, 'approved', senderId)
  return { ok: existsSync(approvedPath), senderId }
}

export function checkDmPolicy(): 'allowlist' | 'pairing' | 'disabled' | null {
  const accessPath = join(DISCORD_DIR, 'access.json')
  if (!existsSync(accessPath)) return null
  const data = JSON.parse(readFileSync(accessPath, 'utf-8'))
  return data.dmPolicy ?? null
}
```

- [ ] **Step 3: route.ts 구현**

```typescript
// dashboard/app/api/preflight/route.ts
import { NextResponse } from 'next/server'
import { checkSymlink, checkToken, checkChatId, checkDmPolicy } from './checks'
import type { PreflightResult } from '../../../lib/types'

export async function GET() {
  const result: PreflightResult = {
    symlink: checkSymlink(),
    token: checkToken(),
    chatId: checkChatId(),
    dmPolicy: checkDmPolicy(),
  }
  return NextResponse.json(result)
}
```

- [ ] **Step 4: 테스트 실행 (통과)**

```bash
npm test -- preflight
```
Expected: PASS 4 tests

- [ ] **Step 5: Commit**

```bash
git add dashboard/app/api/preflight/ dashboard/__tests__/api/preflight.test.ts
git commit -m "feat: add /api/preflight route with unit tests"
```

---

## Task 7: Deploy API Route + SSE

**Files:**
- Create: `dashboard/app/api/deploy/route.ts`
- Create: `dashboard/app/api/status/[jobId]/route.ts`

- [ ] **Step 1: deploy route.ts 구현**

```typescript
// dashboard/app/api/deploy/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { spawn } from 'child_process'
import { claudeCliPath, buildDeployPrompt } from '../../../lib/claude'
import type { DeployRequest, DeployResponse } from '../../../lib/types'

// jobId → log lines 맵 (메모리 내 임시 저장)
export const jobLogs = new Map<string, string[]>()

export async function POST(req: NextRequest) {
  const body: DeployRequest = await req.json()
  const jobId = `deploy-${Date.now()}`
  jobLogs.set(jobId, [])

  const prompt = buildDeployPrompt(body.formData)
  const cwd = process.cwd().replace('/dashboard', '') // marketing-os-mcp-setup 루트

  const child = spawn(claudeCliPath(), ['-p', prompt], {
    cwd,
    env: { ...process.env },
  })

  child.stdout.on('data', (data: Buffer) => {
    const lines = data.toString().split('\n').filter(Boolean)
    const existing = jobLogs.get(jobId) ?? []
    jobLogs.set(jobId, [...existing, ...lines])
  })

  child.stderr.on('data', (data: Buffer) => {
    const existing = jobLogs.get(jobId) ?? []
    jobLogs.set(jobId, [...existing, `[ERR] ${data.toString()}`])
  })

  child.on('close', (code) => {
    const existing = jobLogs.get(jobId) ?? []
    jobLogs.set(jobId, [...existing, `[DONE] exit code: ${code}`])
  })

  const response: DeployResponse = { jobId }
  return NextResponse.json(response)
}
```

- [ ] **Step 2: SSE status route.ts 구현**

```typescript
// dashboard/app/api/status/[jobId]/route.ts
import { NextRequest } from 'next/server'
import { jobLogs } from '../../deploy/route'

export async function GET(
  _req: NextRequest,
  { params }: { params: { jobId: string } }
) {
  const { jobId } = params

  const stream = new ReadableStream({
    start(controller) {
      let offset = 0
      const interval = setInterval(() => {
        const logs = jobLogs.get(jobId) ?? []
        const newLines = logs.slice(offset)
        newLines.forEach(line => {
          controller.enqueue(`data: ${JSON.stringify({ line })}\n\n`)
        })
        offset += newLines.length

        const isDone = logs.some(l => l.startsWith('[DONE]'))
        if (isDone) {
          controller.enqueue(`data: ${JSON.stringify({ done: true })}\n\n`)
          clearInterval(interval)
          controller.close()
        }
      }, 500)

      // 5분 타임아웃
      setTimeout(() => {
        clearInterval(interval)
        controller.enqueue(`data: ${JSON.stringify({ error: 'timeout' })}\n\n`)
        controller.close()
      }, 300_000)
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
```

- [ ] **Step 3: Commit**

```bash
git add dashboard/app/api/deploy/ dashboard/app/api/status/
git commit -m "feat: add deploy API route and SSE log streaming"
```

---

## Task 8: UI 컴포넌트 — Sidebar + PreflightBadge

**Files:**
- Create: `dashboard/components/Sidebar.tsx`
- Create: `dashboard/components/PreflightBadge.tsx`
- Create: `dashboard/__tests__/components/Sidebar.test.tsx`

- [ ] **Step 1: 실패 테스트 작성**

```typescript
// dashboard/__tests__/components/Sidebar.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Sidebar } from '../../components/Sidebar'

describe('Sidebar', () => {
  it('5개 단계 레이블이 표시된다', () => {
    render(<Sidebar currentStep={1} onStepClick={vi.fn()} />)
    expect(screen.getByText('프리셋 선택')).toBeInTheDocument()
    expect(screen.getByText('배포')).toBeInTheDocument()
  })

  it('현재 step이 하이라이트된다', () => {
    render(<Sidebar currentStep={2} onStepClick={vi.fn()} />)
    const step2 = screen.getByText('페르소나')
    expect(step2.closest('[data-active]')).toHaveAttribute('data-active', 'true')
  })
})
```

- [ ] **Step 2: Sidebar.tsx 구현**

```typescript
// dashboard/components/Sidebar.tsx
'use client'

const STEPS = [
  { n: 1, label: '프리셋 선택' },
  { n: 2, label: '페르소나' },
  { n: 3, label: '업무 설정' },
  { n: 4, label: '권한 정책' },
  { n: 5, label: '배포' },
] as const

interface SidebarProps {
  currentStep: number
  onStepClick: (step: number) => void
  preflightOk?: boolean
}

export function Sidebar({ currentStep, onStepClick, preflightOk }: SidebarProps) {
  return (
    <aside className="w-52 bg-[#111] border-r border-[#2a2a3e] flex flex-col p-5 min-h-screen">
      <div className="text-[#6c63ff] font-bold text-sm mb-6">🤖 Bot Builder</div>
      <nav className="flex flex-col gap-1">
        {STEPS.map(({ n, label }) => {
          const isActive = currentStep === n
          const isDone = currentStep > n
          return (
            <button
              key={n}
              data-active={isActive}
              onClick={() => onStepClick(n)}
              className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm text-left transition-colors
                ${isActive ? 'bg-[#6c63ff] text-white' : 'text-[#555] hover:text-[#888]'}`}
            >
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0
                ${isActive ? 'bg-white text-[#6c63ff]' : isDone ? 'bg-green-600 text-white' : 'border border-[#333]'}`}>
                {isDone ? '✓' : n}
              </span>
              {label}
            </button>
          )
        })}
      </nav>
      {preflightOk !== undefined && (
        <div className="mt-auto pt-4">
          <div className={`text-xs px-3 py-2 rounded-md ${preflightOk ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}>
            Pre-flight {preflightOk ? '✅ 통과' : '❌ 실패'}
          </div>
        </div>
      )}
    </aside>
  )
}
```

- [ ] **Step 3: PreflightBadge.tsx 구현**

```typescript
// dashboard/components/PreflightBadge.tsx
'use client'
import { useEffect, useState } from 'react'
import type { PreflightResult } from '../lib/types'

export function PreflightBadge({ onResult }: { onResult: (ok: boolean) => void }) {
  const [result, setResult] = useState<PreflightResult | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/preflight')
      .then(r => r.json())
      .then((data: PreflightResult) => {
        setResult(data)
        const ok = data.symlink && data.token && data.chatId.ok && data.dmPolicy === 'allowlist'
        onResult(ok)
      })
      .finally(() => setLoading(false))
  }, [onResult])

  if (loading) return <div className="text-xs text-[#555]">Pre-flight 확인 중...</div>
  if (!result) return null

  const checks = [
    { label: '심볼릭 링크', ok: result.symlink },
    { label: '봇 토큰', ok: result.token },
    { label: 'chatId', ok: result.chatId.ok },
    { label: 'allowlist', ok: result.dmPolicy === 'allowlist' },
  ]

  return (
    <div className="text-xs space-y-1">
      {checks.map(({ label, ok }) => (
        <div key={label} className={ok ? 'text-green-400' : 'text-red-400'}>
          {ok ? '✅' : '❌'} {label}
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: 테스트 실행 (통과)**

```bash
npm test -- Sidebar
```
Expected: PASS 2 tests

- [ ] **Step 5: Commit**

```bash
git add dashboard/components/ dashboard/__tests__/components/
git commit -m "feat: add Sidebar and PreflightBadge components"
```

---

## Task 9: Step 컴포넌트 (Step1~4)

**Files:**
- Create: `dashboard/components/steps/Step1Preset.tsx`
- Create: `dashboard/components/steps/Step2Persona.tsx`
- Create: `dashboard/components/steps/Step3Tasks.tsx`
- Create: `dashboard/components/steps/Step4Permissions.tsx`
- Create: `dashboard/__tests__/components/steps/Step1Preset.test.tsx`

- [ ] **Step 1: Step1Preset 테스트 작성**

```typescript
// dashboard/__tests__/components/steps/Step1Preset.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Step1Preset } from '../../../components/steps/Step1Preset'

describe('Step1Preset', () => {
  it('9개 프리셋 카드가 표시된다', () => {
    render(<Step1Preset selected={null} onSelect={vi.fn()} onNext={vi.fn()} />)
    expect(screen.getByText('일정·메일 매니저')).toBeInTheDocument()
    expect(screen.getByText('직접 설계')).toBeInTheDocument()
    const cards = screen.getAllByRole('button', { name: /매니저|파이프라인|인텔리전스|옵스|분석|리텐션|설계/ })
    expect(cards.length).toBeGreaterThanOrEqual(6)
  })

  it('프리셋 클릭 시 onSelect가 호출된다', async () => {
    const onSelect = vi.fn()
    render(<Step1Preset selected={null} onSelect={onSelect} onNext={vi.fn()} />)
    await userEvent.click(screen.getByText('일정·메일 매니저').closest('button')!)
    expect(onSelect).toHaveBeenCalledWith('A')
  })

  it('선택 후 "다음" 버튼이 활성화된다', () => {
    render(<Step1Preset selected="A" onSelect={vi.fn()} onNext={vi.fn()} />)
    const nextBtn = screen.getByRole('button', { name: /다음/ })
    expect(nextBtn).not.toBeDisabled()
  })
})
```

- [ ] **Step 2: Step1Preset.tsx 구현**

```typescript
// dashboard/components/steps/Step1Preset.tsx
'use client'
import { PRESETS } from '../../lib/presets'
import type { PresetId } from '../../lib/types'

interface Props {
  selected: PresetId | null
  onSelect: (id: PresetId) => void
  onNext: () => void
}

export function Step1Preset({ selected, onSelect, onNext }: Props) {
  return (
    <div className="flex flex-col h-full">
      <div className="mb-1 text-xs text-[#6c63ff]">STEP 1 of 5</div>
      <h2 className="text-xl font-bold text-white mb-1">프리셋을 선택하세요</h2>
      <p className="text-[#888] text-xs mb-6">미리 정의된 봇 유형 중 하나를 골라 빠르게 시작하세요</p>

      <div className="grid grid-cols-3 gap-3 flex-1">
        {(Object.values(PRESETS) as typeof PRESETS[PresetId][]).map(preset => (
          <button
            key={preset.id}
            onClick={() => onSelect(preset.id)}
            className={`text-left p-3 rounded-lg border transition-all
              ${selected === preset.id
                ? 'border-[#6c63ff] bg-[#1a1a2e]'
                : 'border-[#333] bg-[#1a1a2e] hover:border-[#444]'}`}
          >
            <div className="text-xl mb-1">{preset.icon}</div>
            <div className="text-xs font-bold text-white">{preset.id}. {preset.name}</div>
            <div className="text-[10px] text-[#666] mt-1">{preset.summary}</div>
            {preset.id === 'A' && (
              <div className="text-[9px] text-[#6c63ff] mt-1">⭐ 추천</div>
            )}
          </button>
        ))}
      </div>

      <div className="flex justify-end pt-4 border-t border-[#1a1a2e] mt-4">
        <button
          onClick={onNext}
          disabled={!selected}
          className="bg-[#6c63ff] text-white px-5 py-2 rounded-md text-sm disabled:opacity-40 disabled:cursor-not-allowed"
        >
          다음 단계 →
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Step2Persona.tsx 구현**

```typescript
// dashboard/components/steps/Step2Persona.tsx
'use client'
import type { PersonaForm } from '../../lib/types'

interface Props {
  value: PersonaForm
  onChange: (v: Partial<PersonaForm>) => void
  onNext: () => void
  onPrev: () => void
}

export function Step2Persona({ value, onChange, onNext, onPrev }: Props) {
  return (
    <div className="flex flex-col h-full">
      <div className="mb-1 text-xs text-[#6c63ff]">STEP 2 of 5</div>
      <h2 className="text-xl font-bold text-white mb-1">봇 페르소나 설정</h2>
      <p className="text-[#888] text-xs mb-6">봇이 어떤 말투로 대화할지 설정합니다</p>

      <div className="space-y-4 flex-1">
        <div>
          <label className="text-xs text-[#aaa] block mb-1">시그니처 어구</label>
          <input
            className="w-full bg-[#1a1a2e] border border-[#333] rounded-md px-3 py-2 text-sm text-white placeholder-[#555]"
            placeholder="예: 개발자님, 오늘 일정은..."
            value={value.signature}
            onChange={e => onChange({ signature: e.target.value })}
          />
        </div>

        <div>
          <label className="text-xs text-[#aaa] block mb-2">톤</label>
          <div className="flex gap-2">
            {(['subordinate', 'friendly', 'formal'] as const).map(tone => (
              <button
                key={tone}
                onClick={() => onChange({ tone })}
                className={`px-3 py-1.5 rounded-md text-xs border transition-colors
                  ${value.tone === tone ? 'bg-[#6c63ff] border-[#6c63ff] text-white' : 'border-[#333] text-[#666]'}`}
              >
                {tone === 'subordinate' ? '부하직원 보고형' : tone === 'friendly' ? '친근한 어시스턴트' : '격식체'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs text-[#aaa] block mb-1">기본 응답 최대 줄수: {value.maxLines}줄</label>
          <input
            type="range" min={3} max={15} value={value.maxLines}
            onChange={e => onChange({ maxLines: Number(e.target.value) })}
            className="w-full"
          />
        </div>
      </div>

      <div className="flex justify-between pt-4 border-t border-[#1a1a2e] mt-4">
        <button onClick={onPrev} className="text-[#555] text-sm px-4 py-2">← 이전</button>
        <button onClick={onNext} className="bg-[#6c63ff] text-white px-5 py-2 rounded-md text-sm">다음 단계 →</button>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Step3Tasks.tsx 구현**

```typescript
// dashboard/components/steps/Step3Tasks.tsx
'use client'
import type { TasksForm } from '../../lib/types'

interface Props {
  value: TasksForm
  onChange: (v: Partial<TasksForm>) => void
  onNext: () => void
  onPrev: () => void
}

export function Step3Tasks({ value, onChange, onNext, onPrev }: Props) {
  const fields = [
    { key: 'daily' as const, label: '매일 07:00', placeholder: '예: 일정+메일 통합 브리핑' },
    { key: 'weekly' as const, label: '매주 월 07:00', placeholder: '예: 지난주 회의 요약 + 미답신 메일' },
    { key: 'instant' as const, label: '즉시 알림 (매시간 폴링)', placeholder: '예: VIP 메일 도착 즉시' },
  ]

  return (
    <div className="flex flex-col h-full">
      <div className="mb-1 text-xs text-[#6c63ff]">STEP 3 of 5</div>
      <h2 className="text-xl font-bold text-white mb-1">업무 3가지 설정</h2>
      <p className="text-[#888] text-xs mb-6">봇이 자동으로 처리할 업무를 입력하세요</p>

      <div className="space-y-4 flex-1">
        {fields.map(({ key, label, placeholder }) => (
          <div key={key}>
            <label className="text-xs text-[#aaa] block mb-1">{label}</label>
            <textarea
              className="w-full bg-[#1a1a2e] border border-[#333] rounded-md px-3 py-2 text-sm text-white placeholder-[#555] resize-none"
              rows={2}
              placeholder={placeholder}
              value={value[key]}
              onChange={e => onChange({ [key]: e.target.value })}
            />
          </div>
        ))}
      </div>

      <div className="flex justify-between pt-4 border-t border-[#1a1a2e] mt-4">
        <button onClick={onPrev} className="text-[#555] text-sm px-4 py-2">← 이전</button>
        <button onClick={onNext} className="bg-[#6c63ff] text-white px-5 py-2 rounded-md text-sm">다음 단계 →</button>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Step4Permissions.tsx 구현**

```typescript
// dashboard/components/steps/Step4Permissions.tsx
'use client'
import { useState } from 'react'
import type { PermissionsForm } from '../../lib/types'

interface Props {
  value: PermissionsForm
  onChange: (v: Partial<PermissionsForm>) => void
  onNext: () => void
  onPrev: () => void
}

export function Step4Permissions({ value, onChange, onNext, onPrev }: Props) {
  const sections = [
    { key: 'allow' as const, label: '자동 OK', color: 'green', hint: '권한 프롬프트 없이 자동 실행' },
    { key: 'approvalRequired' as const, label: '승인 필요', color: 'yellow', hint: '폰 ✅/❌ 승인 후 실행' },
    { key: 'deny' as const, label: '금지', color: 'red', hint: '절대 실행 안 함' },
  ]

  return (
    <div className="flex flex-col h-full">
      <div className="mb-1 text-xs text-[#6c63ff]">STEP 4 of 5</div>
      <h2 className="text-xl font-bold text-white mb-1">권한 정책 설정</h2>
      <p className="text-[#888] text-xs mb-4">봇이 어떤 작업을 자동으로 하고, 어떤 건 물어볼지 설정합니다</p>

      <div className="space-y-4 flex-1">
        {sections.map(({ key, label, color, hint }) => (
          <div key={key}>
            <div className="flex items-center gap-2 mb-1">
              <span className={`w-2 h-2 rounded-full bg-${color}-500`} />
              <span className="text-xs font-bold text-white">{label}</span>
              <span className="text-[10px] text-[#555]">{hint}</span>
            </div>
            <textarea
              className="w-full bg-[#1a1a2e] border border-[#333] rounded-md px-3 py-2 text-xs text-white placeholder-[#555] resize-none"
              rows={2}
              placeholder="쉼표로 구분 (예: list_*, search_*, get_*)"
              value={value[key].join(', ')}
              onChange={e => onChange({ [key]: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
            />
          </div>
        ))}
      </div>

      <div className="flex justify-between pt-4 border-t border-[#1a1a2e] mt-4">
        <button onClick={onPrev} className="text-[#555] text-sm px-4 py-2">← 이전</button>
        <button onClick={onNext} className="bg-[#6c63ff] text-white px-5 py-2 rounded-md text-sm">배포로 이동 →</button>
      </div>
    </div>
  )
}
```

- [ ] **Step 6: 테스트 실행 (통과)**

```bash
npm test -- Step1
```
Expected: PASS 3 tests

- [ ] **Step 7: Commit**

```bash
git add dashboard/components/steps/ dashboard/__tests__/components/steps/
git commit -m "feat: add Step1~4 wizard form components"
```

---

## Task 10: Step5Deploy + 배포 화면

**Files:**
- Create: `dashboard/components/steps/Step5Deploy.tsx`

- [ ] **Step 1: Step5Deploy.tsx 구현**

```typescript
// dashboard/components/steps/Step5Deploy.tsx
'use client'
import { useState, useEffect, useRef } from 'react'
import type { WizardFormData } from '../../lib/types'

interface Props {
  formData: WizardFormData
  onPrev: () => void
}

export function Step5Deploy({ formData, onPrev }: Props) {
  const [status, setStatus] = useState<'idle' | 'deploying' | 'done' | 'error'>('idle')
  const [logs, setLogs] = useState<string[]>([])
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight
    }
  }, [logs])

  async function startDeploy() {
    setStatus('deploying')
    setLogs([])

    const res = await fetch('/api/deploy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ formData }),
    })
    const { jobId } = await res.json()

    const es = new EventSource(`/api/status/${jobId}`)
    es.onmessage = (e) => {
      const data = JSON.parse(e.data)
      if (data.line) setLogs(prev => [...prev, data.line])
      if (data.done) { setStatus('done'); es.close() }
      if (data.error) { setStatus('error'); es.close() }
    }
    es.onerror = () => { setStatus('error'); es.close() }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="mb-1 text-xs text-[#6c63ff]">STEP 5 of 5</div>
      <h2 className="text-xl font-bold text-white mb-1">배포</h2>
      <p className="text-[#888] text-xs mb-4">설정 완료. Claude가 파일 생성 + launchd 등록까지 자동으로 처리합니다.</p>

      <div className="bg-[#1a1a2e] rounded-lg p-4 mb-4 text-xs text-[#aaa] space-y-1">
        <div><span className="text-[#6c63ff]">프리셋:</span> {formData.preset}</div>
        <div><span className="text-[#6c63ff]">시그니처:</span> {formData.persona.signature || '(없음)'}</div>
        <div><span className="text-[#6c63ff]">톤:</span> {formData.persona.tone} / {formData.persona.maxLines}줄</div>
      </div>

      {status !== 'idle' && (
        <div
          ref={logRef}
          className="flex-1 bg-black rounded-lg p-3 overflow-y-auto font-mono text-xs text-green-400 mb-4 min-h-[200px]"
        >
          {logs.map((line, i) => <div key={i}>{line}</div>)}
          {status === 'deploying' && <div className="animate-pulse">█</div>}
        </div>
      )}

      {status === 'done' && (
        <div className="bg-green-900/30 text-green-400 rounded-lg p-3 text-sm mb-4">
          ✅ 배포 완료! Discord DM에서 첫 발화를 보내 확인해보세요.
        </div>
      )}

      {status === 'error' && (
        <div className="bg-red-900/30 text-red-400 rounded-lg p-3 text-sm mb-4">
          ❌ 오류 발생. 로그를 확인하고 다시 시도해주세요.
        </div>
      )}

      <div className="flex justify-between pt-4 border-t border-[#1a1a2e] mt-auto">
        <button onClick={onPrev} disabled={status === 'deploying'} className="text-[#555] text-sm px-4 py-2 disabled:opacity-40">
          ← 이전
        </button>
        {status === 'idle' || status === 'error' ? (
          <button
            onClick={startDeploy}
            className="bg-[#6c63ff] text-white px-6 py-2 rounded-md text-sm font-bold hover:bg-[#5b52e0]"
          >
            🚀 배포 시작
          </button>
        ) : status === 'deploying' ? (
          <button disabled className="bg-[#333] text-[#666] px-6 py-2 rounded-md text-sm cursor-not-allowed">
            배포 중...
          </button>
        ) : null}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add dashboard/components/steps/Step5Deploy.tsx
git commit -m "feat: add Step5Deploy with real-time SSE log viewer"
```

---

## Task 11: page.tsx 통합 + 전체 연결

**Files:**
- Modify: `dashboard/app/page.tsx`
- Modify: `dashboard/app/layout.tsx`
- Modify: `dashboard/app/globals.css`

- [ ] **Step 1: globals.css (다크 테마)**

```css
/* dashboard/app/globals.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --background: #0d0d1a;
  --foreground: #ffffff;
}

body {
  background: var(--background);
  color: var(--foreground);
}
```

- [ ] **Step 2: layout.tsx**

```typescript
// dashboard/app/layout.tsx
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Bot Builder',
  description: '나만의 Claude 비서 봇 구축',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  )
}
```

- [ ] **Step 3: page.tsx 통합 구현**

```typescript
// dashboard/app/page.tsx
'use client'
import { useCallback } from 'react'
import { Sidebar } from '../components/Sidebar'
import { PreflightBadge } from '../components/PreflightBadge'
import { Step1Preset } from '../components/steps/Step1Preset'
import { Step2Persona } from '../components/steps/Step2Persona'
import { Step3Tasks } from '../components/steps/Step3Tasks'
import { Step4Permissions } from '../components/steps/Step4Permissions'
import { Step5Deploy } from '../components/steps/Step5Deploy'
import { useWizard } from '../hooks/useWizard'

export default function Home() {
  const {
    currentStep, formData, isPreflightOk,
    setIsPreflightOk, nextStep, prevStep, setPreset, updateFormData,
  } = useWizard()

  const handlePreflightResult = useCallback((ok: boolean) => {
    setIsPreflightOk(ok)
  }, [setIsPreflightOk])

  return (
    <div className="flex min-h-screen">
      <Sidebar
        currentStep={currentStep}
        onStepClick={() => {}} // 직접 이동 비활성화
        preflightOk={isPreflightOk}
      />
      <main className="flex-1 flex flex-col p-8">
        <div className="mb-4">
          <PreflightBadge onResult={handlePreflightResult} />
        </div>
        <div className="flex-1">
          {currentStep === 1 && (
            <Step1Preset
              selected={formData.preset}
              onSelect={(id) => { setPreset(id) }}
              onNext={nextStep}
            />
          )}
          {currentStep === 2 && (
            <Step2Persona
              value={formData.persona}
              onChange={(v) => updateFormData('persona', v)}
              onNext={nextStep}
              onPrev={prevStep}
            />
          )}
          {currentStep === 3 && (
            <Step3Tasks
              value={formData.tasks}
              onChange={(v) => updateFormData('tasks', v)}
              onNext={nextStep}
              onPrev={prevStep}
            />
          )}
          {currentStep === 4 && (
            <Step4Permissions
              value={formData.permissions}
              onChange={(v) => updateFormData('permissions', v)}
              onNext={nextStep}
              onPrev={prevStep}
            />
          )}
          {currentStep === 5 && (
            <Step5Deploy formData={formData} onPrev={prevStep} />
          )}
        </div>
      </main>
    </div>
  )
}
```

- [ ] **Step 4: 개발 서버 실행 확인**

```bash
cd dashboard && npm run dev
```

브라우저에서 http://localhost:3000 열어 5단계 위저드 확인:
- 사이드바 스테퍼 표시 ✅
- Pre-flight 배지 표시 ✅
- 프리셋 카드 9개 표시 ✅
- 다음/이전 버튼 동작 ✅

- [ ] **Step 5: 전체 테스트 실행**

```bash
npm test
```
Expected: PASS (모든 테스트)

- [ ] **Step 6: Commit**

```bash
git add dashboard/app/
git commit -m "feat: integrate all wizard steps into page.tsx"
```

---

## Task 12: .gitignore + README

**Files:**
- Modify: `bot-build/.gitignore` (또는 Create)
- Create: `dashboard/README.md`

- [ ] **Step 1: .gitignore에 .superpowers/ 추가**

```bash
echo ".superpowers/" >> /Users/gihong_noteubug/Documents/project/study/marketing-os-mcp-setup/bot-build/.gitignore
```

- [ ] **Step 2: dashboard/README.md 작성**

```markdown
# Bot Build Dashboard

봇 빌드 위저드 웹 UI. 5단계 폼 완료 → `claude -p` subprocess → 파일 생성 + launchd 등록 자동화.

## 시작

```bash
npm install
npm run dev
# → http://localhost:3000
```

## 요구사항

- Claude Code CLI 설치 (`claude --version` 확인)
- `~/.claude/channels/discord/.env` 에 `DISCORD_BOT_TOKEN` 설정
- bot-build 스킬 설치 (`~/.claude/skills/bot-build` symlink)
```

- [ ] **Step 3: Final commit**

```bash
git add .
git commit -m "feat: complete bot-build dashboard - 5-step wizard with claude-p deployment"
```

---

## 검증 체크리스트

- [ ] `npm test` — 모든 테스트 통과
- [ ] `npm run dev` → http://localhost:3000 접속
- [ ] 프리셋 A 선택 → Step 2 자동 채움 확인
- [ ] Step 5 배포 버튼 → 로그 스트리밍 확인
- [ ] Pre-flight 배지 → 실제 환경 상태 반영 확인
