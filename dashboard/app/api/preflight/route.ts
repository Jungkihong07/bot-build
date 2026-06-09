import { NextResponse } from 'next/server'
import { runPreflight } from './checks'

export async function GET() {
  return NextResponse.json(runPreflight())
}
