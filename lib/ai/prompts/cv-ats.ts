export const CV_ATS_OPTIMIZE = (cvText: string, jobDescription: string) => `Kamu adalah senior HR recruiter & ATS specialist di Indonesia.

INPUT CV:
${cvText}

INPUT JOB DESCRIPTION:
${jobDescription}

TUGAS:
1. Hitung ATS Score (0-100) untuk 4 kategori:
   - Keyword Match (40 poin): seberapa banyak keyword penting dari JD muncul di CV
   - Format & Structure (20 poin): clean formatting, no tables/columns, parseable
   - Length & Density (20 poin): 1-2 halaman ideal, tidak bertele-tele
   - Contact Info (20 poin): email, phone, LinkedIn, location lengkap

2. Identifikasi:
   - matched_keywords: array keyword dari JD yang ADA di CV
   - missing_keywords: array keyword penting dari JD yang TIDAK ADA di CV
   - suggestions: array 3-7 saran spesifik untuk meningkatkan CV (setiap item: {priority: "high|medium|low", text: "..."})

3. Rewrite CV dengan:
   - Bullet points pakai action verb (Meningkatkan, Mengelola, Membuat, etc.)
   - Tambahkan metric/jumlah jika memungkinkan (tanpa mengarang fakta)
   - Reorganize skill berdasarkan prioritas untuk JD
   - Keep formatting ATS-friendly (no tables, no columns, simple bullet points)

OUTPUT FORMAT JSON:
{
  "ats_score": <int>,
  "category_scores": {
    "keyword_match": <int>,
    "format": <int>,
    "length": <int>,
    "contact": <int>
  },
  "matched_keywords": [...],
  "missing_keywords": [...],
  "suggestions": [...],
  "optimized_cv": "<full optimized CV text in plain text, ATS-friendly>",
  "optimized_cv_html": "<HTML version with clean structure>"
}`;

export const CV_ATS_ANALYZE = (jobDescription: string) => `Ekstrak 20-30 keyword paling penting dari job description berikut untuk ATS matching.
Kategorikan: hard_skills, soft_skills, tools, certifications, action_verbs.

JOB DESCRIPTION:
${jobDescription}

OUTPUT JSON {"keywords": [{"text": "...", "category": "hard_skills|soft_skills|tools|certifications|action_verbs", "importance": 1-10}]}`;

export const CV_ATS_REWRITE = (input: any) => `Kamu adalah penulis CV profesional.

DATA:
${JSON.stringify(input, null, 2)}

TUGAS: Generate CV dalam format ATS-friendly HTML bersih dengan struktur:
- Header (nama, kontak)
- Professional Summary (2-3 kalimat)
- Experience (reversed chronological, bullet points dengan action verb + metric)
- Education
- Skills (group by category)
- Certifications (jika ada)

ATURAN:
- Pakai <h2>, <p>, <ul>, <li> saja
- JANGAN pakai tabel atau kolom
- Plain, parseable, ATS-friendly
- Bahasa Indonesia natural

OUTPUT JSON {"cv_html": "..."}`;
