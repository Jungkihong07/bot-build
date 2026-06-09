# Pre-flight 체크리스트 (STEP -1)

> 🎬 시작 멘트 출력 **전에** 반드시 실행. 4가지 순서대로 점검, 실패 시 자동 복구 → 복구 불가 시 중단.

---

## CHECK 1 · bot-build 스킬 symlink

```bash
ls ~/.claude/skills/bot-build 2>/dev/null && echo "OK" || echo "MISSING"
```

**MISSING** → 자동 복구:
```bash
SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
ln -sfn "$SKILL_DIR" ~/.claude/skills/bot-build
```
복구 후: `⚠️ bot-build 스킬이 ~/.claude/skills/ 에 없어서 자동으로 등록했습니다. Claude Code 재시작 없이 계속 진행합니다.`

---

## CHECK 2 · Discord 봇 토큰

```bash
[ -f ~/.claude/channels/discord/.env ] && \
  grep -q "DISCORD_BOT_TOKEN=" ~/.claude/channels/discord/.env && \
  echo "OK" || echo "MISSING"
```

**MISSING** → 중단:
```
❌ Discord 봇 토큰이 없습니다.
   → "디스코드 채널 설치" 입력 (discord-channels-setup 스킬 호출)
```

---

## CHECK 3 · Discord DM chatId (approved 폴더)

```bash
ls ~/.claude/channels/discord/approved/ 2>/dev/null | head -1
```

**비어있음** → **Read 도구**로 `~/.claude/channels/discord/access.json` 을 읽어 `allowFrom` 배열의 첫 번째 값을 senderId 로 추출한다.

- senderId 없음 → 중단: `❌ allowFrom 에 등록된 사용자 없음. Discord 봇에게 DM "hi" 후 재시도`
- senderId 있음 → 아래 bash 로 chatId 자동 복구:

```bash
# <senderId> 와 <BOT_TOKEN> 은 위에서 추출한 값으로 대입
BOT_TOKEN=$(grep "^DISCORD_BOT_TOKEN=" ~/.claude/channels/discord/.env | cut -d'=' -f2-)
curl -s -X POST https://discord.com/api/v10/users/@me/channels \
  -H "Authorization: Bot $BOT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"recipient_id": "<senderId>"}'
```

curl 응답의 `id` 필드가 chatId. 성공 시:
```bash
mkdir -p ~/.claude/channels/discord/approved
echo -n "<chatId>" > ~/.claude/channels/discord/approved/<senderId>
```

응답에 `id` 없음 → `❌ Discord API 실패. ~/.claude/channels/discord/.env 의 DISCORD_BOT_TOKEN 점검`

---

## CHECK 4 · dmPolicy allowlist

**Read 도구**로 `~/.claude/channels/discord/access.json` 을 읽어 `dmPolicy` 값을 확인한다.

**allowlist** → ✅ 통과

**pairing** → 백업 후 **Edit 도구**로 수정:
```bash
cp ~/.claude/channels/discord/access.json \
   ~/.claude/channels/discord/access.json.bak.$(date +%Y%m%d-%H%M%S)
```
Edit: `"dmPolicy": "pairing"` → `"dmPolicy": "allowlist"`
수정 후: `⚠️ dmPolicy 가 pairing 이어서 allowlist 로 자동 변경했습니다.`

**disabled** → 중단: `❌ dmPolicy 가 disabled. /discord:access policy allowlist 실행 필요`

---

## 통과 게이트

모든 체크 통과 시:
```
✅ Pre-flight 체크리스트 통과 (4/4) → 봇 구축 시작
```
