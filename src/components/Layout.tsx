import { ReactNode, useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useApp } from '../state/AppStore';

const NAV = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/belajar/skd', label: 'Belajar SKD' },
  { to: '/belajar/toefl', label: 'Belajar TOEFL' },
  { to: '/tryout/skd', label: 'Tryout SKD' },
  { to: '/tryout/toefl', label: 'Tryout TOEFL' },
  { to: '/riwayat', label: 'Riwayat' },
  { to: '/listening-youtube', label: 'Listening YouTube' },
  { to: '/pengaturan', label: 'Pengaturan' },
];

function useTheme(theme: 'system' | 'light' | 'dark') {
  useEffect(() => {
    const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && !!mq?.matches);
      document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    };
    apply();
    if (theme !== 'system' || !mq) return;
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, [theme]);
}

export default function Layout({ children }: { children: ReactNode }) {
  const { state, persistent } = useApp();
  const [open, setOpen] = useState(false);
  useTheme(state.settings.theme);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `block rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-accent text-accent-ink font-medium' : 'text-ink hover:bg-bg'}`;

  return (
    <div className="min-h-screen">
      {!persistent && (
        <div role="alert" className="bg-danger px-4 py-2 text-center text-sm text-white">
          Data tidak bisa disimpan di browser ini. Progres akan hilang saat halaman ditutup.
        </div>
      )}
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <span className="font-semibold">Latihan SKD &amp; TOEFL</span>
          <button
            type="button"
            className="rounded-lg border border-line px-3 py-1.5 text-sm md:hidden"
            aria-expanded={open}
            aria-label="Buka menu"
            onClick={() => setOpen((o) => !o)}
          >
            Menu
          </button>
          <nav className="hidden gap-1 md:flex" aria-label="Navigasi utama">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={linkClass}>
                {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
        {open && (
          <nav className="space-y-1 border-t border-line px-4 py-2 md:hidden" aria-label="Navigasi seluler">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={linkClass} onClick={() => setOpen(false)}>
                {n.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
    </div>
  );
}
