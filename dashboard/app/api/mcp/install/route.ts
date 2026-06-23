import { NextRequest, NextResponse } from 'next/server'
import { installMcp } from '../../../../lib/mcpInstall'

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { id?: string; secrets?: Record<string, string> }
  if (!body.id) return NextResponse.json({ error: 'id 필요' }, { status: 400 })
  return NextResponse.json(installMcp(body.id, body.secrets ?? {}))
}
