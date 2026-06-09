import { expect, test } from '@playwright/test'
import { readFileSync } from 'fs'
import { join, resolve } from 'path'

test('creates verified bot artifacts through the wizard dry-run flow', async ({ page }) => {
  await page.route('**/api/preflight', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        symlink: true,
        token: true,
        chatId: { ok: false, senderId: '413681870828732437' },
        dmPolicy: 'allowlist',
      }),
    })
  })

  await page.goto('/')

  await expect(page.getByRole('heading', { name: '나만의 비서 봇 구축' })).toBeVisible()
  await expect(page.getByText('chatId: 확인')).toBeVisible()

  await page.getByRole('button', { name: '일정·메일 매니저 선택' }).click()
  await expect(page.getByRole('button', { name: '일정·메일 매니저 선택' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: '다음' }).click()

  await expect(page.getByRole('heading', { name: '페르소나' })).toBeVisible()
  await page.getByLabel('시그니처').fill('대표님,')
  await page.getByRole('button', { name: '다음' }).click()

  await expect(page.getByRole('heading', { name: '업무' })).toBeVisible()
  const dmTooltip = page.locator('#route-tooltip-dm')
  const channelsTooltip = page.locator('#route-tooltip-channels')
  await page.getByRole('button', { name: 'DM 통합' }).hover()
  await expect(dmTooltip).toHaveCSS('opacity', '1')
  await page.getByRole('button', { name: '채널 분리' }).hover()
  await expect(channelsTooltip).toHaveCSS('opacity', '1')
  await page.getByRole('button', { name: '채널 분리' }).click()
  await page.getByLabel('매일').fill('매일 오전 일정과 VIP 알림을 요약')
  await page.getByLabel('매주').fill('주간 성과와 리스크를 정리')
  await page.getByLabel('즉시 알림').fill('VIP 메일과 결제 실패를 즉시 알림')
  await page.getByLabel('필요 MCP').fill('gmail, notion')
  await expect(page.getByLabel('필요 MCP')).toHaveValue('gmail, notion')
  await page.getByRole('button', { name: '다음' }).click()

  await expect(page.getByRole('heading', { name: '권한' })).toBeVisible()
  await page.getByLabel('자동 OK').fill('일정 조회, 메일 요약')
  await page.getByLabel('승인 필요').fill('외부 발송')
  await page.getByLabel('금지').fill('메일 삭제')
  await expect(page.getByLabel('자동 OK')).toHaveValue('일정 조회, 메일 요약')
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

  expect(manifest.routeMode).toBe('channels')
  expect(manifest.mcps).toEqual(['gmail', 'notion'])
  expect(manifest.tasks.daily).toBe('매일 오전 일정과 VIP 알림을 요약')
  expect(settingsPreview.patch.channels.discord.routeMode).toBe('channels')
  expect(settingsPreview.patch.channels.discord.mcps).toEqual(['gmail', 'notion'])
  expect(plist).toContain('매일 오전 일정과 VIP 알림을 요약')
})
