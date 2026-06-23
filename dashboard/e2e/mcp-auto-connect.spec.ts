import { expect, test } from '@playwright/test'

type McpState = 'not-installed' | 'installing' | 'needs-auth' | 'connected' | 'failed' | 'manual'
interface InstallCall { id: string; secrets?: Record<string, string> }

// Drives the full MCP auto-connect flow without any real `claude` CLI:
// /api/mcp/status and /api/mcp/install are intercepted so we control tier/state.
test('detects, installs, and gates MCPs through the wizard', async ({ page }) => {
  const installed = new Set<string>()
  const installCalls: InstallCall[] = []

  await page.route('**/api/preflight', async (route) => {
    await route.fulfill({
      json: {
        symlink: true,
        claude: { installed: true, authenticated: true, authMethod: 'oauth', apiProvider: 'firstParty', error: null },
        token: true,
        chatId: { ok: false, senderId: '413681870828732437' },
        dmPolicy: 'allowlist',
      },
    })
  })

  await page.route('**/api/mcp/install', async (route) => {
    const body = route.request().postDataJSON() as InstallCall
    installCalls.push(body)
    installed.add(body.id)
    await route.fulfill({ json: { id: body.id, ok: true, needsAuth: body.id === 'notion' } })
  })

  await page.route('**/api/mcp/status*', async (route) => {
    const ids = (new URL(route.request().url()).searchParams.get('ids') ?? '')
      .split(',').map((s) => s.trim()).filter(Boolean)
    const statuses = ids.map((id) => {
      let tier: 'auto' | 'key' | 'manual' = 'manual'
      let state: McpState = 'manual'
      if (id === 'gmail') { tier = 'manual'; state = 'manual' }
      else if (id === 'notion') { tier = 'auto'; state = installed.has(id) ? 'needs-auth' : 'not-installed' }
      else if (id === 'firecrawl') { tier = 'key'; state = installed.has(id) ? 'connected' : 'not-installed' }
      return { id, tier, state }
    })
    await route.fulfill({ json: statuses })
  })

  await page.goto('/')
  await expect(page.getByRole('heading', { name: '나만의 비서 봇 구축' })).toBeVisible()

  // Step 1 → 2
  await page.getByRole('button', { name: /아침 브리핑 선택/ }).click()
  await page.getByRole('button', { name: '다음' }).click()

  // Step 2 → 3
  await expect(page.getByRole('heading', { name: '페르소나' })).toBeVisible()
  await page.getByLabel('시그니처').fill('대표님,')
  await page.getByRole('button', { name: '다음' }).click()

  // Step 3: overwrite all task fields so detection yields exactly gmail, notion, firecrawl.
  await expect(page.getByRole('heading', { name: '업무' })).toBeVisible()
  await page.getByLabel('매일').fill('받은 메일 정리')
  await page.getByLabel('매주').fill('노션에 주간 문서 정리')
  await page.getByLabel('즉시 알림').fill('트렌드 리서치 속보')

  // The preset seeds calendar; wait for detection to settle to exactly the ids our
  // task text implies (gmail, notion, firecrawl) before asserting card counts.
  await expect(page.getByText('Calendar')).toHaveCount(0)

  // manual tier (gmail): guidance card, no automation.
  await expect(page.getByText('Gmail')).toBeVisible()
  await expect(page.getByText('수동 설정 필요:')).toHaveCount(1)

  // auto tier (notion): auto-registers without user action.
  await expect.poll(() => installCalls.some((c) => c.id === 'notion' && !c.secrets)).toBe(true)
  await expect(page.getByText(/\/mcp/)).toBeVisible()

  // key tier (firecrawl): key input → install carries the secret, never before.
  const keyInput = page.getByLabel('FIRECRAWL_API_KEY')
  await expect(keyInput).toBeVisible()
  expect(installCalls.some((c) => c.id === 'firecrawl')).toBe(false)
  await keyInput.fill('sk-e2e-secret')
  await page.getByRole('button', { name: '연결' }).click()
  await expect.poll(() =>
    installCalls.find((c) => c.id === 'firecrawl')?.secrets?.FIRECRAWL_API_KEY,
  ).toBe('sk-e2e-secret')
  // after install the key input is replaced by the connected state.
  await expect(page.getByLabel('FIRECRAWL_API_KEY')).toHaveCount(0)

  // Step 3 → 4 → 5
  await page.getByRole('button', { name: '다음' }).click()
  await expect(page.getByRole('heading', { name: '권한' })).toBeVisible()
  await page.getByRole('button', { name: '검증으로' }).click()

  // Step 5: summary chips + warning gate for the still-unconnected (notion needs-auth).
  await expect(page.getByRole('heading', { name: '생성 검증' })).toBeVisible()
  await expect(page.getByText(/아직 연결되지 않은 MCP:.*notion/)).toBeVisible()
  await expect(page.getByText(/Firecrawl · 연결 완료/)).toBeVisible()
  await expect(page.getByText(/Notion · 인증 필요/)).toBeVisible()
})
