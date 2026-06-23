import { NextResponse } from 'next/server'
import { inspectActivation } from '../../../lib/activationStatus'

export async function GET() {
  return NextResponse.json(inspectActivation())
}
