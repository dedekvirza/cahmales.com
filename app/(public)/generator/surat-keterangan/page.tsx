'use client';

import { useState } from 'react';
import { loadAllTemplates } from '@/lib/ai/templates';
import { GeneratorForm } from '@/components/GeneratorForm';

export default function SuratKeteranganPage() {
  const [isLoading, setIsLoading] = useState(false);
  const templates = loadAllTemplates();
  const template = templates['surat-keterangan'];

  if (!template) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <h1>Template tidak ditemukan</h1>
        <p>Template Surat Keterangan belum tersedia.</p>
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
        endpoint="/api/generate/surat-keterangan"
        templateSlug="surat-keterangan"
        fields={template.fields}
        title={template.name}
      />

      <section style={{ padding: '3rem 1.5rem', maxWidth: 800, margin: '0 auto' }}>
        <h2>Tentang Surat Keterangan</h2>
        <p>
          Surat Keterangan adalah dokumen resmi yang menerangkan suatu fakta atau kondisi tertentu 
          tentang seseorang. Digunakan untuk berbagai keperluan administratif dan verifikasi.
        </p>
        <details className="card" style={{ marginBottom: '0.75rem' }}>
          <summary style={{ fontWeight: 600, cursor: 'pointer' }}>Jenis keterangan apa saja?</summary>
          <p style={{ marginTop: '0.75rem', color: '#555' }}>
            Kerja, Aktif Kuliah, Domisili, Belum Menikah, Penghasilan Orang Tua, Catatan Kriminal, 
            Sehat, Usaha, Pindah, Kelahiran, dan jenis lainnya sesuai kebutuhan.
          </p>
        </details>
        <details className="card" style={{ marginBottom: '0.75rem' }}>
          <summary style={{ fontWeight: 600, cursor: 'pointer' }}>Siapa yang bisa menandatangani?</summary>
          <p style={{ marginTop: '0.75rem', color: '#555' }}>
            Pejabat yang berwenang sesuai jenis keterangan: lurah, kepala kantor, pimpinan organisasi, 
            atau pihak lain yang memiliki kewenangan menerbitkan.
          </p>
        </details>
        <details className="card" style={{ marginBottom: '0.75rem' }}>
          <summary style={{ fontWeight: 600, cursor: 'pointer' }}>Apakah perlu materai?</summary>
          <p style={{ marginTop: '0.75rem', color: '#555' }}>
            Untuk dokumen yang akan digunakan secara resmi, disarankan menggunakan materai Rp 10.000 
            sesuai peraturan yang berlaku.
          </p>
        </details>
      </section>
    </>
  );
}
