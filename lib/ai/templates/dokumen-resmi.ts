// Helper: render generic dokumen resmi (SK, Keterangan, Izin, Perjanjian, Kuasa, BA, Tugas)
// Pakai HTML template seragam, body di-generate oleh AI.

export const DOKUMEN_RESMI_TEMPLATE = (
  judul: string,
  nomor: string,
  tanggal: string,
  tentang: string,
  body: string,
  ttd: { nama: string; jabatan?: string }
) => `<div style="font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.5; color: #000;">
  <div style="text-align: center; margin-bottom: 18px;">
    <h1 style="font-size: 14pt; margin: 0; text-decoration: underline;">${judul}</h1>
    <p style="margin: 4px 0;">Nomor: ${nomor}</p>
  </div>
  ${tentang ? `<p style="text-align: center; margin-bottom: 16px;">Tentang: <strong>${tentang}</strong></p>` : ''}
  <div style="text-align: justify; margin-bottom: 24px;">
    ${body}
  </div>
  <div style="text-align: right; margin-top: 36px;">
    <p>${tanggal}</p>
    <p>${ttd.jabatan || 'Yang bertanda tangan,'}</p>
    <p style="margin-top: 64px;"><strong>${ttd.nama}</strong></p>
  </div>
</div>`;