'use client';

import { useState } from 'react';
import { loadAllTemplates } from '@/lib/ai/templates';
import { GeneratorForm } from '@/components/GeneratorForm';

export default function SuratIzinPage() {
  const [isLoading, setIsLoading] = useState(false);
  const templates = loadAllTemplates();
  const template = templates['surat-izin'];

  if (!template) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <h1>Template tidak ditemukan</h1>
        <p>Template Surat Izin belum tersedia.</p>
      </div>
    );
  }

  return (
    <>
      <section style={{ padding: '2rem 1.5rem', textAlign: 'center', maxWidth: 800, margin: '0 auto' }}>
        <h1 style={{ marginBottom: '0.5rem' }}>{template.name}</h1>
        <p style={{ color: '#555', fontSize: '1.05rem' }}>{template.description}</p>
      </section>

      <GeneratorForm
        endpoint="/api/generate/surat-izin"
        templateSlug="surat-izin"
        fields={template.fields}
        title={template.name}
      />

      <section style={{ padding: '3rem 1.5rem', maxWidth: 800, margin: '0 auto' }}>
        <h2>Tentang Surat Izin</h2>
        <p>
          Surat Izin adalah dokumen resmi yang memberikan izin kepada seseorang untuk melakukan 
          suatu kegiatan atau absen dari pekerjaan dengan alasan tertentu dalam periode waktu yang ditentukan.
        </p>
        <details className="card" style={{ marginBottom: '0.75rem' }}>
          <summary style={{ fontWeight: 600, cursor: 'pointer' }}>Untuk apa saja surat izin digunakan?</summary>
          <p style={{ marginTop: '0.75rem', color: '#555' }}>
            Tidak masuk kerja, cuti, acara keluarga, tempat usaha, penelitian, kunjungan, magang, 
            dan keperluan lain yang memerlukan izin resmi dari atasan.
          </p>
        </details>
        <details className="card" style={{ marginBottom: '0.75rem' }}>
          <summary style={{ fontWeight: 600, cursor: 'pointer' }}>Siapa yang perlu menandatangani?</summary>
          <p style={{ marginTop: '0.75rem', color: '#555' }}>
            Atasan langsung, supervisor, manager, atau pihak berwenang yang memiliki kewenangan 
            untuk memberikan izin sesuai hierarki organisasi.
          </p>
        </details>
        <details className="card" style={{ marginBottom: '0.75rem' }}>
          <summary style={{ fontWeight: 600, cursor: 'pointer' }}>Berapa lama berlaku surat izin?</summary>
          <p style={{ marginTop: '0.75rem', color: '#555' }}>
            Sesuai periode yang ditetapkan dalam surat izin, mulai dari tanggal mulai hingga tanggal selesai 
            yang telah ditentukan.
          </p>
        </details>
      </section>
    </>
  );
}
