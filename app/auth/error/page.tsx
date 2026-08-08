'use client';
import { signIn } from 'next-auth/react';
import Link from 'next/link';

export default function AuthError() {
  return (
    <div style={{ maxWidth: 420, margin: '4rem auto', padding: '2rem', textAlign: 'center' }}>
      <h1 style={{ color: '#dc2626', marginBottom: '1rem' }}>Login Gagal</h1>
      <p style={{ color: '#374151', marginBottom: '2rem' }}>
        Terjadi kesalahan saat login. Pastikan Google OAuth sudah dikonfigurasi.
      </p>
      <button
        onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
        style={{
          background: '#2563eb',
          color: 'white',
          padding: '0.75rem 1.5rem',
          borderRadius: '0.5rem',
          border: 'none',
          cursor: 'pointer',
          fontSize: '1rem',
          marginRight: '1rem',
        }}
      >
        Coba Lagi
      </button>
      <Link href="/" style={{ color: '#2563eb' }}>Kembali ke Beranda</Link>
    </div>
  );
}
