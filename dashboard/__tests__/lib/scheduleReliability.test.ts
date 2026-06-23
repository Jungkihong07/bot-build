import { mkdtempSync, rmSync, writeFileSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import { spawnSync } from 'child_process'
import { afterEach, describe, expect, it } from 'vitest'
import { renderLaunchdAgents } from '../../lib/launchd'
import { buildCronLine } from '../../lib/cron'
import { resolveCliPath } from '../../lib/cli'
import { defaultWizardFormData } from '../../lib/types'

let tmp: string | null = null
afterEach(() => {
  if (tmp) rmSync(tmp, { recursive: true, force: true })
  tmp = null
})

const hasPlutil = process.platform === 'darwin' && spawnSync('command', ['-v', 'plutil'], { shell: '/bin/zsh' }).status === 0
const hasAbsoluteClaude = resolveCliPath().startsWith('/')

describe('scheduled job reliability', () => {
  it.runIf(hasPlutil)('produces launchd plists that pass plutil -lint (valid for launchd)', () => {
    tmp = mkdtempSync(join(tmpdir(), 'plist-lint-'))
    const specs = renderLaunchdAgents('/Users/me/proj', {
      ...defaultWizardFormData,
      tasks: { daily: "오늘 브리핑해줘 'urgent' & <stuff>", weekly: '주간 요약', instant: '' },
    })

    expect(specs.length).toBe(2)
    for (const spec of specs) {
      const p = join(tmp, spec.fileName)
      writeFileSync(p, spec.content, 'utf-8')
      const lint = spawnSync('plutil', ['-lint', p], { encoding: 'utf-8' })
      expect(lint.status, `plutil rejected ${spec.fileName}: ${lint.stdout}${lint.stderr}`).toBe(0)
      expect(lint.stdout).toContain('OK')
    }
  })

  it('launchd command runs through a login shell', () => {
    const specs = renderLaunchdAgents('/Users/me/proj', {
      ...defaultWizardFormData,
      tasks: { daily: '오늘 브리핑', weekly: '', instant: '' },
    })
    const content = specs[0].content
    expect(content).toContain('<string>/bin/zsh</string>')
    expect(content).toContain('<string>-lc</string>')
  })

  it.runIf(hasAbsoluteClaude)('bakes an absolute claude path into the launchd command, not a bare name', () => {
    const specs = renderLaunchdAgents('/Users/me/proj', {
      ...defaultWizardFormData,
      tasks: { daily: '오늘 브리핑', weekly: '', instant: '' },
    })
    // inside the login-shell argument: ... && '<abs path ending in claude>' -p ...
    expect(specs[0].content).toMatch(/&apos;\/[^&]*claude&apos; -p/)
  })

  it('cron line runs through a login shell so cron PATH does not break it', () => {
    const line = buildCronLine('/Users/me/proj', {
      ...defaultWizardFormData,
      tasks: { daily: '', weekly: '', instant: '긴급 알림 확인' },
    })
    expect(line).not.toBeNull()
    expect(line).toContain('/bin/zsh -lc ')
    expect(line).toContain('# bot-build:instant')
  })
})
