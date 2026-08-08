// Export PDF — pakai @react-pdf/renderer (lighter dari puppeteer)
// ponytail: pakai puppeteer-core + chromium (PRD section 6.4) lebih fleksibel untuk HTML apapun,
// tapi @react-pdf/renderer lebih ringan & cocok untuk serverless. Switch nanti kalau perlu kompleks HTML.
import { NextRequest, NextResponse } from 'next/server';
import { renderToBuffer, Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import React from 'react';

export const runtime = 'nodejs';
export const maxDuration = 30;

const styles = StyleSheet.create({
  page: { padding: 56, fontSize: 11, fontFamily: 'Times-Roman' },
  heading: { fontSize: 14, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },
  meta: { fontSize: 11, marginBottom: 16 },
  paragraph: { marginBottom: 8, lineHeight: 1.5 }
});

function htmlToPdfTree(html: string): React.ReactElement {
  // Strip tags, normalize whitespace — PRD 6.4 specifies strip text approach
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

  const lines = text.split('\n');
  const blocks = lines.map((line, i) => (
    React.createElement(Text, { key: i, style: styles.paragraph }, line.trim())
  ));
  return React.createElement(View, null, blocks);
}

export async function POST(req: NextRequest) {
  try {
    const { html, filename = 'dokumen' } = await req.json();
    if (!html) return NextResponse.json({ error: 'Missing html' }, { status: 400 });

    const doc = React.createElement(
      Document,
      null,
      React.createElement(
        Page,
        { size: 'A4', style: styles.page },
        React.createElement(Text, { style: styles.heading }, 'Cahmales'),
        htmlToPdfTree(html)
      )
    );

    const buffer = await renderToBuffer(doc as any);

    return new NextResponse(buffer as any, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}.pdf"`
      }
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('PDF error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}