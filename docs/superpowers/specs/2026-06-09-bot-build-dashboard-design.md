# Bot Build Dashboard — 설계 문서 (2026-06-09)

## 요약

bot-build 스킬의 CLI 인터뷰 플로우(Q1~Q4)를 Next.js 웹 대시보드로 구현한다.
브라우저에서 클릭만으로 봇 설계 완료 → `claude -p` CLI subprocess 호출 → 파일 생성 + launchd 등록까지 자동 실행.

---

## 1. 기술 스택

| 항목 | 선택 | 이유 |
|---|---|---|
| 프레임워크 | Next.js 14 (App Router) | API Route로 서버사이드 subprocess 실행 |
| UI 라이브러리 | React + Tailwind CSS | 빠른 스타일링 |
| Claude 연동 | `claude -p "..."` subprocess | 기존 bot-build 스킬 재사용 |
| 파일 실행 | Node.js `child_process.exec` | launchd plist 생성·등록까지 처리 |

---

## 2. 5단계 위저드 플로우

```
Step 1: 프리셋 선택 (A~H + Z)
  ↓
Step 2: 페르소나 설정 (서명·톤·언어·길이)
  ↓
Step 3: 업무 3개 (매일 / 매주 / 즉시 알림)
  ↓
Step 4: 권한 정책 (자동OK / 승인필요 / 금지)
  ↓
Step 5: 배포 (claude -p 실행 → 파일 생성 + launchd 등록)
```

프리셋(A~H) 선택 시 Step 2~4 값 자동 채움. Step 5 "배포" 클릭 시 실제 실행.

---

## 3. 레이아웃 구조

**사이드바 스테퍼** 레이아웃:

```
┌─────────────────────────────────────────────────┐
│ 사이드바 (200px)  │  메인 콘텐츠                   │
│                   │                               │
│ 🤖 Bot Builder    │  현재 단계 폼                  │
│                   │                               │
│ ✅ 1. 프리셋      │  (프리셋 선택 시 A~H 카드 그리드)│
│    2. 페르소나    │                               │
│    3. 업무 설정   │  [이전] [다음 →]               │
│    4. 권한 정책   │                               │
│    5. 배포        │                               │
│                   │                               │
│ [Pre-flight 상태] │                               │
└─────────────────────────────────────────────────┘
```

사이드바 하단에 Pre-flight 상태 표시 (토큰·allowlist·chatId 체크 결과).

---

## 4. 컴포넌트 구조

```
bot-build/dashboard/
├── app/
│   ├── page.tsx                  ← 위저드 루트 (사이드바 + 메인)
│   ├── api/
│   │   ├── preflight/route.ts    ← Pre-flight 4가지 체크
│   │   ├── deploy/route.ts       ← claude -p subprocess 실행
│   │   └── status/route.ts       ← 배포 진행 상태 SSE
│   └── layout.tsx
├── components/
│   ├── Sidebar.tsx               ← 5단계 네비게이션 + Pre-flight 상태
│   ├── steps/
│   │   ├── Step1Preset.tsx       ← A~H 카드 그리드
│   │   ├── Step2Persona.tsx      ← 서명·톤·언어 폼
│   │   ├── Step3Tasks.tsx        ← 매일/매주/즉시 업무 입력
│   │   ├── Step4Permissions.tsx  ← 자동OK/승인/금지 토글
│   │   └── Step5Deploy.tsx       ← 배포 버튼 + 실시간 로그
│   └── PreflightBadge.tsx
├── lib/
│   ├── presets.ts                ← presets.md 데이터를 TS 객체로
│   └── claude.ts                 ← claude -p subprocess 래퍼
└── package.json
```

---

## 5. API 설계

### `POST /api/preflight`
Pre-flight 4가지 체크 실행. `access.json`은 파일 읽기로, bash symlink 체크만 subprocess.

**응답:**
```json
{
  "checks": {
    "symlink": true,
    "token": true,
    "chatId": { "ok": true, "senderId": "413681..." },
    "dmPolicy": "allowlist"
  }
}
```

### `POST /api/deploy`
위저드 폼 데이터를 받아 `claude -p` subprocess 실행.

**요청:**
```json
{
  "preset": "A",
  "persona": { "tone": "subordinate", "language": "ko", "maxLines": 5 },
  "tasks": { "daily": "...", "weekly": "...", "instant": "..." },
  "permissions": { "allow": [...], "deny": [...] }
}
```

`claude -p` 프롬프트를 구성해 bot-build 스킬 STEP 4~5.7 실행. 출력 스트림을 SSE로 클라이언트에 전달.

### `GET /api/status` (SSE)
배포 진행 상황을 실시간으로 스트리밍. Step 5 배포 화면에서 로그 뷰어로 표시.

---

## 6. 배포 단계 (Step 5) 상세

1. "배포 시작" 클릭 → `POST /api/deploy`
2. 서버에서 아래 프롬프트를 `claude -p`로 실행:
   ```
   bot-build 스킬을 사용해 다음 설정으로 봇을 배포해줘:
   프리셋: {preset}, 페르소나: {persona}, 업무: {tasks}, 권한: {permissions}
   STEP 4 종합 분석 → STEP 5 산출물 저장 → STEP 5.7 설치 자동화까지 실행
   ```
3. SSE로 실행 로그 스트리밍 → 브라우저 로그 뷰어에 실시간 표시
4. 완료 시 생성된 파일 목록 표시:
   - `outputs/{date}/bot-design/{date}-my-bot-spec.md`
   - `~/.claude/channels/discord/OPERATIONS.md`
   - `.claude/settings.json`
   - `~/Library/LaunchAgents/com.marketing-os.*.plist`

---

## 7. 에러 처리

| 상황 | 처리 |
|---|---|
| Pre-flight 실패 (토큰 없음) | Step 1 진입 전 차단 + 안내 메시지 |
| claude CLI 없음 | `/api/deploy` 에서 감지 → "Claude Code 설치 필요" 안내 |
| subprocess 타임아웃 (5분) | SSE로 타임아웃 이벤트 전달 → 재시도 버튼 |
| launchd 등록 권한 오류 | 수동 실행 명령어 복사 버튼 제공 |

---

## 8. 구현 우선순위

| 단계 | 작업 |
|---|---|
| Phase 1 | Next.js 앱 스캐폴딩 + 사이드바 스테퍼 레이아웃 |
| Phase 2 | Step 1~4 폼 (정적 UI, API 없이) |
| Phase 3 | `/api/preflight` 구현 + Pre-flight 배지 연결 |
| Phase 4 | `/api/deploy` + SSE 스트리밍 구현 |
| Phase 5 | Step 5 배포 화면 + 실시간 로그 뷰어 |

---

## 9. 미결 사항

없음 — 모든 핵심 결정 확정:
- 스택: Next.js + React ✅
- 레이아웃: 사이드바 스테퍼 ✅
- Claude 연동: claude -p subprocess ✅
- 결과물: 파일 생성 + launchd 등록 ✅
