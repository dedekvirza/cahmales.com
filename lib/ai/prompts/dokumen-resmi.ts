// Generic prompt untuk semua dokumen resmi (SK, Keterangan, Izin, Perjanjian, Kuasa, BA, Tugas)
// Sesuai PRD section 5.3 — semuanya pakai struktur yang sama

export type DokumenResmiType =
  | 'surat_keputusan'
  | 'surat_keterangan'
  | 'surat_izin'
  | 'surat_perjanjian'
  | 'surat_kuasa'
  | 'berita_acara'
  | 'surat_tugas';

export const DOKUMEN_RESMI_LABEL: Record<DokumenResmiType, string> = {
  surat_keputusan: 'SURAT KEPUTUSAN',
  surat_keterangan: 'SURAT KETERANGAN',
  surat_izin: 'SURAT IZIN',
  surat_perjanjian: 'SURAT PERJANJIAN',
  surat_kuasa: 'SURAT KUASA',
  berita_acara: 'BERITA ACARA',
  surat_tugas: 'SURAT TUGAS'
};

export const STRUCTURE_HINTS: Record<DokumenResmiType, string> = {
  surat_keputusan:
    'Ikuti struktur: MENIMBANG, MENGINGAT, MEMPERHATIKAN, MEMUTUSKAN. Setiap poin menggunakan huruf abjad (a, b, c) atau angka (1, 2, 3). Diktum harus tegas, jelas, tidak ambigu.',
  surat_keterangan:
    'Format: Pembuka penanda tangan (Saya yang bertanda tangan di bawah ini), data pihak yang diterangkan, isi pernyataan, penutup. Formal dan faktual.',
  surat_izin:
    'Format: Pemberi izin (opsional), data pemohon, tujuan izin, durasi, alasan, penutup dengan tembusan.',
  surat_perjanjian:
    'Format judul PERJANJIAN, identitas para pihak, pasal-pasal (huruf abjad), nominal/jangka waktu yang jelas, tanda tangan kedua pihak + saksi jika perlu.',
  surat_kuasa:
    'Format: Pemberi kuasa (pihak pertama), penerima kuasa (pihak kedua), objek kuasa spesifik, jangka waktu, hak & kewajiban, tanda tangan bermaterai.',
  berita_acara:
    'Format: Hari/tanggal/tempat, pihak yang hadir, waktu kejadian, rundown kejadian, pernyataan/kesimpulan, tanda tangan saksi & yang membuat.',
  surat_tugas:
    'Format: Pemberi tugas (pihak pertama), penerima tugas, dasar penugasan, rincian tugas, lokasi & durasi, tanda tangan pemberi tugas.'
};

export const DOKUMEN_RESMI_BODY = (type: DokumenResmiType, input: Record<string, unknown>) => {
  const label = DOKUMEN_RESMI_LABEL[type];
  const structure = STRUCTURE_HINTS[type];

  return `Kamu adalah penulis ${label} profesional Indonesia dengan pengalaman 15 tahun.

TUGAS: Tulis isi ${label} berdasarkan data input di bawah ini.

${structure}

ATURAN KETAT:
1. Gunakan bahasa baku Indonesia formal
2. ${structure}
3. Diktum/pernyataan harus tegas, jelas, tidak ambigu
4. JANGAN mengarang nama orang/jabatan/instansi/nominal yang tidak ada di input
5. Output HANYA body surat dalam HTML siap-render (gunakan <p>, <ol>, <ul>, <li>, <strong>)

DATA INPUT:
${JSON.stringify(input, null, 2)}

OUTPUT FORMAT JSON {"body": "..."}`;
};
