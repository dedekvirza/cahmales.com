'use client';

import { useState } from 'react';
import { loadAllTemplates } from '@/lib/ai/templates';
import { GeneratorForm } from '@/components/GeneratorForm';

export default function SuratKeputusanPage() {
  const [isLoading, setIsLoading] = useState(false);
  const templates = loadAllTemplates();
  const template = templates['surat-keputusan'];

  if (!template) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <h1>Template tidak ditemukan</h1>
        <p>Template Surat Keputusan belum tersedia.</p>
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
        endpoint="/api/generate/surat-keputusan"
        templateSlug="surat-keputusan"
        fields={template.fields}
        title={template.name}
      />

      <section style={{ padding: '3rem 1.5rem', maxWidth: 800, margin: '0 auto' }}>
        <h2>Tentang Surat Keputusan</h2>
        <p>
          Surat Keputusan (SK) adalah dokumen resmi yang berisi keputusan dari pimpinan organisasi. 
          Digunakan untuk pengangkatan jabatan, pemberhentian, perubahan status, atau penetapan kebijakan.
        </p>
        <details className="card" style={{ marginBottom: '0.75rem' }}>
          <summary style={{ fontWeight: 600, cursor: 'pointer' }}>Jenis-jenis SK apa saja?</summary>
          <p style={{ marginTop: '0.75rem', color: '#555' }}>
            SK RT, SK RW, SK Panitia Acara, SK Organisasi, SK Yayasan, SK Bendahara, 
            SK Dosen, SK Koperasi, SK UMKM, SK Berhenti, SK Mutasi, dan lainnya.
          </p>
        </details>
        <details className="card" style={{ marginBottom: '0.75rem' }}>
          <summary style={{ fontWeight: 600, cursor: 'pointer' }}>Apakah menggunakan bahasa baku?</summary>
          <p style={{ marginTop: '0.75rem', color: '#555' }}>
            Ya, 100% bahasa Indonesia baku dan formal sesuai EYD (Ejaan Yang Disempurnakan).
          </p>
        </details>
        <details className="card" style={{ marginBottom: '0.75rem' }}>
          <summary style={{ fontWeight: 600, cursor: 'pointer' }}>Berapa lama proses generate?</summary>
          <p style={{ marginTop: '0.75rem', color: '#555' }}>
            Rata-rata 30-45 detik tergantung kompleksitas konten.
          </p>
        </details>
      </section>
    </>
  );
}
