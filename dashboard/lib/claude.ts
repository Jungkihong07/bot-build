import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import type { GeneratedFile, WizardFormData } from './types'
import { getPreset } from './presets'

function list(items: string[]): string {
  return items.length ? items.join(', ') : '없음'
}

function todayString(): string {
  return new Date().toISOString().slice(0, 10)
}

function json(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

export function claudeCliPath(): string {
  return process.env.CLAUDE_CLI_PATH ?? 'claude'
}

export function buildDeployPrompt(formData: WizardFormData): string {
  return [
    'bot-build 스킬을 사용해 다음 설정으로 봇을 배포해줘.',
    'STEP 4 종합 분석, STEP 5 산출물 저장, STEP 5.5 운영 매뉴얼 작성, STEP 5.7 설치 자동화까지 실행해줘.',
    '',
    `프리셋: ${formData.preset ?? 'Z'}`,
    `라우팅: ${formData.routeMode === 'channels' ? '채널 분리' : 'DM 통합'}`,
    '',
    '페르소나:',
    `- 시그니처: ${formData.persona.signature || '(없음)'}`,
    `- 톤: ${formData.persona.tone}`,
    `- 언어: ${formData.persona.language}`,
    `- 최대 줄수: ${formData.persona.maxLines}`,
    '',
    '업무 3개:',
    `- 매일: ${formData.tasks.daily}`,
    `- 매주: ${formData.tasks.weekly}`,
    `- 즉시 알림: ${formData.tasks.instant}`,
    '',
    '권한 정책:',
    `- 자동 OK: ${list(formData.permissions.allow)}`,
    `- 승인 필요: ${list(formData.permissions.approvalRequired)}`,
    `- 금지: ${list(formData.permissions.deny)}`,
    '',
    `필요 MCP: ${list(formData.mcps)}`,
  ].join('\n')
}

export function createDryRunBotArtifacts(
  formData: WizardFormData,
  date = todayString(),
): { files: GeneratedFile[]; logs: string[] } {
  const preset = formData.preset ? getPreset(formData.preset) : null
  const presetName = preset?.name ?? '직접 설계'
  const basePath = `outputs/${date}/bot-design`
  const specPath = `${basePath}/${date}-my-bot-spec.md`
  const operationsPath = `${basePath}/${date}-OPERATIONS.md`
  const manifestPath = `${basePath}/${date}-bot-runtime-manifest.json`
  const settingsPreviewPath = `${basePath}/${date}-settings.patch.preview.json`
  const plistPath = `${basePath}/launchd-preview/com.marketing-os.daily-briefing.plist`
  const routeLabel = formData.routeMode === 'channels' ? '채널 분리' : 'DM 통합'

  const spec = `# 내 클로드 비서 설계서 (${date})

> 프리셋: ${formData.preset ?? 'Z'} · ${presetName}

## 봇 페르소나 카드

| 항목 | 값 |
|---|---|
| 시그니처 | ${formData.persona.signature || '(없음)'} |
| 톤 | ${formData.persona.tone} |
| 언어 | ${formData.persona.language} |
| 기본 길이 | ${formData.persona.maxLines}줄 이내 |
| 라우팅 | ${routeLabel} |

## 우선 가동 업무 3개

| 구분 | 업무 |
|---|---|
| 매일 | ${formData.tasks.daily || '(미입력)'} |
| 매주 | ${formData.tasks.weekly || '(미입력)'} |
| 즉시 | ${formData.tasks.instant || '(미입력)'} |

## 승인 정책

| 정책 | 항목 |
|---|---|
| 자동 OK | ${list(formData.permissions.allow)} |
| 승인 필요 | ${list(formData.permissions.approvalRequired)} |
| 금지 | ${list(formData.permissions.deny)} |

## 필요 MCP 매트릭스

${formData.mcps.length ? formData.mcps.map((mcp) => `- ${mcp}: 활성 확인 대상`).join('\n') : '- 없음'}

## 첫 가동 발화

\`\`\`
오늘 브리핑해줘
\`\`\`
`

  const operations = `# 봇 운영 매뉴얼 (${date})

> 프리셋: ${formData.preset ?? 'Z'} · ${presetName}

## 운영 명령

| 발화 | 동작 |
|---|---|
| 오늘 브리핑해줘 | ${formData.tasks.daily || '매일 업무 브리핑'} |
| 지난주 정리해줘 | ${formData.tasks.weekly || '주간 업무 요약'} |
| 지금 급한 것 있어? | ${formData.tasks.instant || '즉시 알림 조건 확인'} |

## 권한 경계

- 자동 OK: ${list(formData.permissions.allow)}
- 승인 필요: ${list(formData.permissions.approvalRequired)}
- 금지: ${list(formData.permissions.deny)}

## 점검

- Discord Channels 세션 실행 확인
- access 정책 allowlist 확인
- 런타임 매니페스트와 settings patch preview 일치 여부 확인
- 봇 응답이 없으면 Claude channels 세션 재시작
`

  const manifest = json({
    generatedDate: date,
    preset: formData.preset ?? 'Z',
    presetName,
    routeMode: formData.routeMode,
    entrypoint: 'claude channels discord',
    firstUtterance: '오늘 브리핑해줘',
    persona: formData.persona,
    tasks: formData.tasks,
    permissions: formData.permissions,
    mcps: formData.mcps,
    healthChecks: [
      'discord token present',
      'approved sender allowlist present',
      'bot-build skill symlink present',
      'settings preview reviewed',
    ],
  })

  const settingsPreview = json({
    previewOnly: true,
    target: '~/.claude/settings.json',
    patch: {
      skills: {
        'bot-build': {
          enabled: true,
          preset: formData.preset ?? 'Z',
        },
      },
      channels: {
        discord: {
          routeMode: formData.routeMode,
          mcps: formData.mcps,
          approvalRequired: formData.permissions.approvalRequired,
          deny: formData.permissions.deny,
        },
      },
    },
  })

  const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.marketing-os.daily-briefing</string>
  <key>ProgramArguments</key>
  <array>
    <string>claude</string>
    <string>channels</string>
    <string>discord</string>
    <string>--message</string>
    <string>${escapeXml(formData.tasks.daily || '오늘 브리핑해줘')}</string>
  </array>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Hour</key>
    <integer>9</integer>
    <key>Minute</key>
    <integer>0</integer>
  </dict>
  <key>StandardOutPath</key>
  <string>/tmp/marketing-os-daily-briefing.log</string>
  <key>StandardErrorPath</key>
  <string>/tmp/marketing-os-daily-briefing.err</string>
</dict>
</plist>
`

  return {
    files: [
      { path: specPath, content: spec },
      { path: operationsPath, content: operations },
      { path: manifestPath, content: manifest },
      { path: settingsPreviewPath, content: settingsPreview },
      { path: plistPath, content: plist },
    ],
    logs: [
      `프리셋 ${formData.preset ?? 'Z'} 설계 분석`,
      `봇 페르소나 카드 생성: ${presetName}`,
      `운영 매뉴얼 생성: ${operationsPath}`,
      `런타임 매니페스트 생성: ${manifestPath}`,
      `settings patch preview 생성: ${settingsPreviewPath}`,
      `launchd preview 생성: ${plistPath}`,
    ],
  }
}

export function writeDryRunBotArtifacts(
  rootDir: string,
  formData: WizardFormData,
  date = todayString(),
): { files: GeneratedFile[]; logs: string[] } {
  const result = createDryRunBotArtifacts(formData, date)

  for (const file of result.files) {
    const target = join(rootDir, file.path)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, file.content, 'utf-8')
  }

  const missing = result.files.filter((file) => {
    const target = join(rootDir, file.path)
    return !existsSync(target) || readFileSync(target, 'utf-8') !== file.content
  })

  if (missing.length) {
    throw new Error(`dry-run artifact verification failed: ${missing.map((file) => file.path).join(', ')}`)
  }

  return {
    files: result.files,
    logs: [
      ...result.logs,
      ...result.files.map((file) => `파일 검증: ${file.path}`),
      `봇 생성 검증 완료: ${result.files.length}개 산출물`,
    ],
  }
}
