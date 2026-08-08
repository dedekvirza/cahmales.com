import { NextRequest, NextResponse } from 'next/server';
import { generateDokumenResmi } from '../_shared';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    return await generateDokumenResmi(req, { ...body, template_slug: body.template_slug || 'perjanjian-sewa-menyewa' });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}