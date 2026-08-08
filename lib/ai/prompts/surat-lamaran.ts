export const SURAT_LAMARAN_BODY = (input: {
  nama_lengkap: string;
  posisi: string;
  nama_perusahaan: string;
  pendidikan_terakhir: string;
  jurusan?: string;
  pengalaman_singkat?: string;
  skill: string[];
  tone: string;
}) => {
  const toneMap: Record<string, string> = {
    'Formal Profesional':
      "Bahasa baku Indonesia, struktur formal, sopan, gunakan kata 'saya', 'Bapak/Ibu'. Cocok untuk corporate, BUMN, perusahaan besar.",
    'Semi Formal Modern':
      'Bahasa baku tapi lebih luwes, sedikit personality, tetap profesional. Cocok untuk startup, tech company, creative agency.',
    Kreatif:
      'Bahasa baku dengan sedikit kreativitas di opening, tapi tetap sopan & profesional. Cocok untuk posisi kreatif, marketing, desain.'
  };

  return `Kamu adalah penulis surat lamaran kerja profesional berpengalaman 15 tahun di Indonesia.

TUGAS: Tulis BODY surat lamaran (3 paragraf, 200-350 kata) berdasarkan data berikut.

DATA PELAMAR:
- Nama: ${input.nama_lengkap}
- Posisi dilamar: ${input.posisi}
- Perusahaan: ${input.nama_perusahaan}
- Pendidikan: ${input.pendidikan_terakhir} ${input.jurusan || ''}
- Pengalaman: ${input.pengalaman_singkat || 'Fresh graduate, aktif di organisasi dan kepanitiaan'}
- Keahlian utama: ${input.skill.join(', ')}

GAYA BAHASA: ${toneMap[input.tone] || toneMap['Formal Profesional']}

ATURAN KETAT:
1. PARAGRAF 1: Pembuka yang menarik (bukan generic). Sebut posisi dan perusahaan spesifik.
2. PARAGRAF 2: Jelaskan kenapa kandidat cocok — hubungkan skill + pengalaman dengan posisi.
3. PARAGRAF 3: Penutup yang sopan + ekspektasi untuk dipanggil interview.
4. JANGAN gunakan frasa klise: "Dengan ini saya bermaksud...", "Berdasarkan informasi yang saya peroleh...", "Saya yang bertanda tangan di bawah ini" (sudah ada di template).
5. JANGAN mengarang pengalaman/keahlian yang tidak ada di data.
6. GUNAKAN natural, tidak kaku, tapi tetap profesional.
7. Output HANYA body surat (3 paragraf), tanpa pembuka/penutup template.

OUTPUT FORMAT: JSON {"body": "..."}`;
};