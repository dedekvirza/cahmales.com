'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Menu, X, Zap, FileText, Users, BarChart3, Settings, ChevronRight } from 'lucide-react';

const NAV_LINKS = [
  { href: '/generator/surat-lamaran-kerja', label: 'Generator' },
  { href: '/blog', label: 'Blog' },
  { href: '/tentang-kami', label: 'Tentang' },
  { href: '/pricing', label: 'Harga' },
];

export function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'bg-background/95 backdrop-blur-md border-b border-border shadow-sm'
            : 'bg-background border-b border-transparent'
        }`}
      >
        <nav className="container">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link
              href="/"
              className="flex items-center gap-2 font-bold text-xl text-brand-600 hover:text-brand-700 transition-colors"
            >
              <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center">
                <FileText className="w-4 h-4 text-white" />
              </div>
              <span>Cahmales</span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="nav-link px-4 py-2 rounded-lg hover:bg-accent transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Desktop CTA */}
            <div className="hidden md:flex items-center gap-3">
              <Link href="/auth/signin" className="btn-ghost text-sm">
                Masuk
              </Link>
              <Link href="/auth/signup" className="btn-primary text-sm px-5 py-2.5">
                <Zap className="w-4 h-4" />
                Daftar Gratis
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="md:hidden p-2 rounded-lg hover:bg-accent transition-colors"
              aria-label={isOpen ? 'Tutup menu' : 'Buka menu'}
            >
              {isOpen ? (
                <X className="w-6 h-6 text-foreground" />
              ) : (
                <Menu className="w-6 h-6 text-foreground" />
              )}
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Menu Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Mobile Menu */}
      <div
        className={`fixed top-0 right-0 bottom-0 z-50 w-80 max-w-[85vw] bg-card border-l border-border shadow-2xl transition-transform duration-300 ease-out md:hidden ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Mobile Menu Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <Link
              href="/"
              className="flex items-center gap-2 font-bold text-lg text-brand-600"
              onClick={() => setIsOpen(false)}
            >
              <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center">
                <FileText className="w-4 h-4 text-white" />
              </div>
              <span>Cahmales</span>
            </Link>
            <button
              onClick={() => setIsOpen(false)}
              className="p-2 rounded-lg hover:bg-accent transition-colors"
              aria-label="Tutup menu"
            >
              <X className="w-5 h-5 text-muted-foreground" />
            </button>
          </div>

          {/* Mobile Menu Links */}
          <div className="flex-1 overflow-y-auto p-4">
            <div className="space-y-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-between px-4 py-3 rounded-xl hover:bg-accent transition-colors group"
                >
                  <span className="font-medium">{link.label}</span>
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                </Link>
              ))}
            </div>

            {/* Quick Actions */}
            <div className="mt-8">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-4 mb-3">
                Aksi Cepat
              </p>
              <div className="space-y-1">
                <Link
                  href="/auth/signup"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl bg-brand-50 text-brand-700 hover:bg-brand-100 transition-colors"
                >
                  <Zap className="w-5 h-5" />
                  <span className="font-medium">Daftar Gratis Sekarang</span>
                </Link>
                <Link
                  href="/auth/signin"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-accent transition-colors"
                >
                  <FileText className="w-5 h-5 text-muted-foreground" />
                  <span>Sudah punya akun? Masuk</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Mobile Menu Footer */}
          <div className="p-4 border-t border-border">
            <div className="flex gap-3">
              <Link href="/auth/signin" className="flex-1 btn-ghost text-center">
                Masuk
              </Link>
              <Link
                href="/auth/signup"
                onClick={() => setIsOpen(false)}
                className="flex-1 btn-primary text-center text-sm"
              >
                Daftar Gratis
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Spacer for fixed header */}
      <div className="h-16" />
    </>
  );
}
