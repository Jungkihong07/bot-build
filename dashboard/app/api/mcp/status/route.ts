import { NextRequest, NextResponse } from 'next/server'
import { inspectMcpStatus } from '../../../../lib/mcpStatus'

export async function GET(req: NextRequest) {
  const idsParam = req.nextUrl.searchParams.get('ids') ?? ''
  const ids = idsParam.split(',').map((s) => s.trim()).filter(Boolean)
  return NextResponse.json(inspectMcpStatus(ids))
}
