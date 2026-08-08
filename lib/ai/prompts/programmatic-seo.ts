export const PROGRAMMATIC_PAGE_CONTENT = (params: {
  templateName: string;
  keyword: string;
  slug: string;
  uniqueAngle: string;
}) => `Kamu adalah SEO copywriter untuk Cahmales.com.

TUGAS: Buat unique landing page content untuk programmatic SEO.

TEMPLATE: ${params.templateName}
KEYWORD: ${params.keyword}
SLUG: /generator/${params.slug}
UNIQUE ANGLE: ${params.uniqueAngle}

ATURAN:
1. INTRO 300-400 kata yang menjelaskan:
   - Apa itu dokumen ini
   - Kapan biasanya dibutuhkan
   - Siapa yang biasanya membutuhkan
2. CARA PENGGUNAAN 150-200 kata
3. CONTOH 100-150 kata (1-2 paragraf)
4. FAQ 5-7 Q&A
5. CTA: "Buat ${params.templateName} Sekarang — Gratis"

OUTPUT JSON {"intro": "...", "cara_pakai": "...", "contoh": "...", "faq": [{"question": "...", "answer": "..."}]}`;