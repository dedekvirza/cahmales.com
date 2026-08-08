// Export DOCX (PRD section 6.4)
import { NextRequest, NextResponse } from 'next/server';
import { Document, Packer, Paragraph, TextRun } from 'docx';

export const runtime = 'nodejs';
export const maxDuration = 30;

function htmlToParagraphs(html: string): Paragraph[] {
  const text = html
    .replace(/<br\s*\/?>(?!\n)/gi, '\n')
    .replace(/<\/(p|div|li|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return text.split('\n').map((line) => new Paragraph({
    children: [new TextRun(line.trim())],
    spacing: { line: 360, after: 120 }
  }));
}

export async function POST(req: NextRequest) {
  try {
    const { html, filename = 'dokumen' } = await req.json();
    if (!html) return NextResponse.json({ error: 'Missing html' }, { status: 400 });

    const doc = new Document({
      sections: [{ children: htmlToParagraphs(html) }]
    });
    const buffer = await Packer.toBuffer(doc);

    return new NextResponse(buffer as any, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${filename}.docx"`
      }
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('DOCX error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}