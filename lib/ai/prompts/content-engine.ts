export const SEO_ARTICLE_GENERATOR = (params: {
  keyword: string;
  relatedKeywords: string[];
  serpInsights: string;
  category: string;
  toneOfVoice: string;
}) => `Kamu adalah SEO content writer profesional Indonesia yang rank #1 di Google untuk niche dokumen resmi & surat lamaran.

TUGAS: Buat artikel SEO pillar/cluster yang komprehensif.

KEYWORD UTAMA: "${params.keyword}"
KEYWORD TERKAIT: ${params.relatedKeywords.join(', ')}
CATEGORY: ${params.category}
TONE: ${params.toneOfVoice}

SERP INSIGHTS (top 10 competitor):
${params.serpInsights}

ATURAN KETAT:
1. PANJANG: 1500-2500 kata
2. STRUKTUR:
   - H1 mengandung keyword utama (variasi natural)
   - 4-6 H2 (sub-topik berbeda)
   - 8-12 H3 (detail per sub-topik)
   - 5-8 FAQ di akhir (FAQ schema ready)
   - 1 kesimpulan dengan CTA ke tool Cahmales

3. CONTENT RULES:
   - Bahasa Indonesia natural, conversational tapi informatif
   - Gunakan data, contoh konkret, studi kasus
   - Internal link 3-5x ke modul Cahmales (/generator/surat-lamaran/, dll)
   - External link 1-2x ke sumber resmi (kemenkumham, jdih, dll)
   - Bold untuk keyword utama di paragraf pertama
   - Gunakan numbered list & bullet points
   - Setiap H2 minimal 200 kata

4. SEO ON-PAGE:
   - Keyword density 1-2%
   - LSI keyword (Latent Semantic Indexing) digunakan natural
   - Meta description 140-160 char mengandung keyword
   - SEO title 50-60 char dengan CTR appeal

5. E-E-A-T (Experience, Expertise, Authoritativeness, Trust):
   - Tulis sebagai expert di bidang administrasi Indonesia
   - Sertakan disclaimer bila perlu
   - Contoh nyata

OUTPUT FORMAT JSON:
{
  "title": "SEO Title",
  "meta_description": "...",
  "slug": "url-friendly-slug",
  "h1": "...",
  "content_html": "<full article HTML with h2, h3, p, ul, ol, strong tags>",
  "content_text": "plain text version",
  "word_count": 2000,
  "faq": [{"question": "...", "answer": "..."}],
  "internal_links": ["/url1", "/url2"],
  "external_links": ["https://..."],
  "schema_faq": [...],
  "schema_howto": [...]
}`;

export const SEO_ARTICLE_QUALITY_CHECK = (article: unknown) => `Kamu adalah SEO quality reviewer.

TUGAS: Review artikel SEO Indonesia untuk Cahmales.com.

ARTIKEL:
${JSON.stringify(article, null, 2)}

CEK & BERI SKOR (0-100):
1. uniqueness_score: kemungkinan duplicate dengan artikel di internet (0=duplikat, 100=unique)
2. readability_score: ease of reading (Flesch-Kincaid versi Indonesia)
3. seo_score: keyword placement, density, structure
4. eeat_score: expertise, authoritativeness
5. engagement_score: kemungkinan user baca sampai habis

ATURAN:
- Artikel yang score < 70 di salah satu kategori akan DITOLAK
- Beri alasan penolakan spesifik jika ada

OUTPUT JSON {"scores": {"uniqueness_score": <int>, "readability_score": <int>, "seo_score": <int>, "eeat_score": <int>, "engagement_score": <int>}, "verdict": "pass|reject", "issues": [...], "suggestions": [...]}`;