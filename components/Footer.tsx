import Link from 'next/link';
import { FileText } from 'lucide-react';

const FOOTER_LINKS = {
  Produk: [
    { href: '/generator/surat-lamaran-kerja', label: 'Surat Lamaran Kerja' },
    { href: '/generator/cv-ats', label: 'CV ATS Optimizer' },
    { href: '/generator/surat-keputusan-sk', label: 'Surat Keputusan' },
    { href: '/generator/surat-keterangan', label: 'Surat Keterangan' },
    { href: '/generator/surat-izin', label: 'Surat Izin' },
  ],
  Perusahaan: [
    { href: '/tentang-kami', label: 'Tentang Kami' },
    { href: '/blog', label: 'Blog' },
    { href: '/pricing', label: 'Harga' },
  ],
  Dukungan: [
    { href: '/auth/signin', label: 'Masuk' },
    { href: '/auth/signup', label: 'Daftar Gratis' },
  ],
};

export function Footer() {
  return (
    <footer className="border-t border-border bg-card mt-0">
      <div className="container py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg text-brand-600 mb-4">
              <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center">
                <FileText className="w-4 h-4 text-white" />
              </div>
              <span>Cahmales</span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Generator dokumen resmi & surat lamaran AI untuk Indonesia. Profesional, cepat, 100% bahasa Indonesia.
            </p>
          </div>

          {/* Links */}
          {Object.entries(FOOTER_LINKS).map(([group, links]) => (
            <div key={group}>
              <h4 className="text-sm font-semibold text-foreground mb-4 tracking-wide">{group}</h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Cahmales. Semua hak dilindungi.
          </p>
          <p className="text-xs text-muted-foreground">
            Dibuat dengan ❤️ untuk Indonesia
          </p>
        </div>
      </div>
    </footer>
  );
}
