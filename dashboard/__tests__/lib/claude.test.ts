import { describe, expect, it } from 'vitest'
import { buildDeployPrompt, claudeCliPath, createDryRunBotArtifacts } from '../../lib/claude'
import { defaultWizardFormData } from '../../lib/types'

describe('claude helpers', () => {
  it('returns a CLI executable path', () => {
    expect(claudeCliPath()).toBe('claude')
  })

  it('builds a bot-build deployment prompt from wizard data', () => {
    const prompt = buildDeployPrompt({
      ...defaultWizardFormData,
      preset: 'A',
      persona: {
        signature: '대표님,',
        tone: 'subordinate',
        language: 'ko',
        maxLines: 5,
      },
      tasks: {
        daily: '매일 브리핑',
        weekly: '주간 요약',
        instant: 'VIP 알림',
      },
      permissions: {
        allow: ['list_*'],
        approvalRequired: ['발송'],
        deny: ['삭제'],
      },
    })

    expect(prompt).toContain('bot-build')
    expect(prompt).toContain('프리셋: A')
    expect(prompt).toContain('STEP 4')
    expect(prompt).toContain('STEP 5.7')
    expect(prompt).toContain('매일 브리핑')
  })

  it('creates deterministic dry-run bot artifacts without invoking Claude', () => {
    const result = createDryRunBotArtifacts({
      ...defaultWizardFormData,
      preset: 'A',
      persona: {
        signature: '대표님,',
        tone: 'subordinate',
        language: 'ko',
        maxLines: 5,
      },
    }, '2026-06-09')

    expect(result.files).toHaveLength(5)
    expect(result.files[0].path).toContain('outputs/2026-06-09/bot-design')
    expect(result.files[0].content).toContain('봇 페르소나 카드')
    expect(result.files[1].content).toContain('운영 명령')
    expect(result.files.map((file) => file.path)).toEqual(expect.arrayContaining([
      'outputs/2026-06-09/bot-design/2026-06-09-bot-runtime-manifest.json',
      'outputs/2026-06-09/bot-design/2026-06-09-settings.patch.preview.json',
      'outputs/2026-06-09/bot-design/launchd-preview/com.marketing-os.daily-briefing.plist',
    ]))
  })
})
