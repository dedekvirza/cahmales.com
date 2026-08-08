// Helper untuk generate programmatic SEO landing page per modul
// Return ke caller: {slug, title, description, content_template}

export const PROGRAMMATIC_PAGES: Record<string, { slug: string; title: string; description: string }> = {
  'surat-lamaran-kerja': {
    slug: 'surat-lamaran-kerja',
    title: 'Buat Surat Lamaran Kerja AI Online Gratis - Cahmales',
    description: 'Generate surat lamaran kerja profesional dalam 30 detik dengan AI. Template untuk fresh graduate, profesional, magang.',
  },
  'cv-ats': {
    slug: 'cv-ats',
    title: 'CV ATS Optimizer - Buat CV Lolos Sistem ATS HRD',
    description: 'Upload CV lama, tempel job description, dapatkan CV teroptimasi ATS + skor kelolosan.',
  },
  'surat-keputusan-sk': {
    slug: 'surat-keputusan-sk',
    title: 'Buat Surat Keputusan (SK) Online - Semua Format',
    description: 'SK RT, RW, Panitia Acara, Organisasi, Yayasan. Format resmi bahasa Indonesia baku.',
  },
  'surat-keterangan': {
    slug: 'surat-keterangan',
    title: 'Surat Keterangan Online - 10+ Jenis Lengkap',
    description: 'Surat keterangan kerja, domisili, belum menikah, sehat, penghasilan, dan lain-lain.',
  },
  'surat-izin': {
    slug: 'surat-izin',
    title: 'Surat Izin Online - Semua Kebutuhan',
    description: 'Surat izin tidak masuk kerja, cuti, acara keluarga, penelitian, tempat usaha.',
  },
  'surat-perjanjian': {
    slug: 'surat-perjanjian',
    title: 'Surat Perjanjian Online - Kontrak & MOU',
    description: 'Kontrak kerja, sewa menyewa, utang piutang, jual beli, MOU kerjasama.',
  },
  'surat-kuasa': {
    slug: 'surat-kuasa',
    title: 'Surat Kuasa Online - Khusus, Umum, Perbankan',
    description: 'Surat kuasa untuk pengambilan dokumen, perbankan, pengacara, jual rumah.',
  },
  'berita-acara': {
    slug: 'berita-acara',
    title: 'Berita Acara Online - Serah Terima, Rapat, Kejadian',
    description: 'BA serah terima, rapat, kejadian, stock opname, pemusnahan arsip.',
  },
  'surat-tugas': {
    slug: 'surat-tugas',
    title: 'Surat Tugas Online - Dinas, Penelitian, Mengajar',
    description: 'Surat tugas perjalanan dinas, penelitian, mengajar, pelatihan, pengawasan.',
  },
};

export function getProgrammaticPage(slug: string) {
  return PROGRAMMATIC_PAGES[slug] ?? null;
}
