import { expect, test } from '@playwright/test'
import { readFileSync } from 'fs'
import { join, resolve } from 'path'

test('creates verified bot artifacts through the wizard dry-run flow', async ({ page }) => {
  await page.route('**/api/preflight', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        symlink: true,
        claude: { installed: true, authenticated: true, authMethod: 'oauth', apiProvider: 'firstParty', error: null },
        token: true,
        chatId: { ok: false, senderId: '413681870828732437' },
        dmPolicy: 'allowlist',
      }),
    })
  })

  // Step 3 now renders MCP status via /api/mcp/status (claude mcp list). Stub it so
  // detection display is deterministic and never blocks on the real CLI. gmail/calendar
  // are manual-tier, so their cards render from the catalog label regardless of state.
  await page.route('**/api/mcp/status*', async (route) => {
    const ids = (new URL(route.request().url()).searchParams.get('ids') ?? '')
      .split(',').map((s) => s.trim()).filter(Boolean)
    await route.fulfill({ json: ids.map((id) => ({ id, tier: 'manual', state: 'manual' })) })
  })

  await page.goto('/')

  await expect(page.getByRole('heading', { name: '나만의 비서 봇 구축' })).toBeVisible()
  await expect(page.getByText('chatId: 확인')).toBeVisible()

  await page.getByRole('button', { name: /아침 브리핑 선택/ }).click()
  await expect(page.getByRole('button', { name: /아침 브리핑 선택/ })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: '다음' }).click()

  await expect(page.getByRole('heading', { name: '페르소나' })).toBeVisible()
  await page.getByLabel('시그니처').fill('대표님,')
  await page.getByRole('button', { name: '다음' }).click()

  // Step 3: no routing toggle, no manual MCP picker — MCPs are auto-detected from tasks.
  await expect(page.getByRole('heading', { name: '업무' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'DM 통합' })).toHaveCount(0)
  await page.getByLabel('매일').fill('매일 아침 오늘 일정과 새 메일을 통합 브리핑')
  await expect(page.getByText('Gmail')).toBeVisible()
  await expect(page.getByText('Calendar')).toBeVisible()
  await page.getByRole('button', { name: '다음' }).click()

  // Step 4: permissions are auto-applied as valid tool patterns (no manual prose entry).
  await expect(page.getByRole('heading', { name: '권한' })).toBeVisible()
  await expect(page.getByText('mcp__gmail__send_*')).toBeVisible()
  await page.getByRole('button', { name: '검증으로' }).click()

  await expect(page.getByRole('heading', { name: '생성 검증' })).toBeVisible()
  await expect(page.getByRole('button', { name: '실제 배포' })).toBeDisabled()
  await page.getByRole('button', { name: '검증 생성' }).click()

  await expect(page.getByText('봇 생성 경로 검증 완료')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText(/bot-runtime-manifest\.json/).first()).toBeVisible()
  await expect(page.getByText(/settings\.patch\.preview\.json/).first()).toBeVisible()
  await expect(page.getByText(/com\.marketing-os\.daily-briefing\.plist/).first()).toBeVisible()

  const date = new Date().toISOString().slice(0, 10)
  const outputDir = resolve(process.cwd(), '..', 'outputs', date, 'bot-design')
  const manifest = JSON.parse(readFileSync(join(outputDir, `${date}-bot-runtime-manifest.json`), 'utf-8')) as {
    routeMode: string
    mcps: string[]
    tasks: { daily: string }
  }
  const settingsPreview = JSON.parse(readFileSync(join(outputDir, `${date}-settings.patch.preview.json`), 'utf-8')) as {
    patch: { channels: { discord: { routeMode: string; mcps: string[] } } }
  }
  const plist = readFileSync(join(outputDir, 'launchd-preview', 'com.marketing-os.daily-briefing.plist'), 'utf-8')

  expect(manifest.routeMode).toBe('dm')
  // gmail+calendar from the daily field; notion is detected from the preset's
  // weekly text ("…지난주 놓친 메일 정리" — 정리 is a notion keyword), which this
  // test leaves intact.
  expect(manifest.mcps).toEqual(['gmail', 'calendar', 'notion'])
  expect(manifest.tasks.daily).toBe('매일 아침 오늘 일정과 새 메일을 통합 브리핑')
  expect(settingsPreview.patch.channels.discord.routeMode).toBe('dm')
  expect(settingsPreview.patch.channels.discord.mcps).toEqual(['gmail', 'calendar', 'notion'])
  expect(plist).toContain('매일 아침 오늘 일정과 새 메일을 통합 브리핑')
})
