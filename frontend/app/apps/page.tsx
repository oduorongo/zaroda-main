'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/lib/hooks/useTheme';

const BRAND = { navy: '#0f1f45', gold: '#d4af37', orange: '#f5820a' };
const LINK = 'https://zarodaschool.com/apps';
const SHARE_TEXT = 'ZARODA SCHOOL: School, Sports, KSEF, Supplies and Books in one place.';

const APPS = [
  { name: 'School', what: 'School management: learners, CBC marks and report cards, fees with M-Pesa, timetables, AI professional records and parents.', href: '/auth/login', open: 'Open School' },
  { name: 'Sports', what: 'Championships, athletics meets and ball games: registration, fixtures, live results, rankings and medal tables.', href: 'https://zarodasports.live', open: 'Open Sports' },
  { name: 'KSEF', what: 'The Kenya Science and Engineering Fair from school to national level: register projects, judge, rank and report.', href: 'https://ksef.zarodasports.live', open: 'Open KSEF' },
  { name: 'Supplies', what: 'Order from your school suppliers on account: price lists, LPOs, deliveries, invoices and statements. Every supplier in one place.', href: '/apps/supplies', open: 'Open Supplies' },
  { name: 'Books', what: 'School books of accounts for bursars, heads and accountants: cash book, ledgers, trial balance and reports.', href: 'https://zarodabooks.com', open: 'Open Books' },
];

/** The phone's own share sheet where there is one; otherwise the link is copied. */
function ShareButton() {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'ZARODA SCHOOL', text: SHARE_TEXT, url: LINK });
      } catch {}
      return;
    }
    try {
      await navigator.clipboard.writeText(LINK);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('Copy this link', LINK);
    }
  };
  return (
    <button type="button" onClick={share} className="rounded-lg border border-white/40 px-3 py-1.5 text-sm font-semibold text-white hover:bg-white/10">
      {copied ? 'Link copied' : 'Share'}
    </button>
  );
}

/** Always-visible install: the browser's own prompt when it offers one, otherwise plain steps. */
function InstallButton({ dark }: { dark: boolean }) {
  const [prompt, setPrompt] = useState<any>(null);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState<string | null>(null);

  useEffect(() => {
    const w = window as any;
    if (window.matchMedia('(display-mode: standalone)').matches || w.navigator.standalone) return setInstalled(true);
    const pick = () => setPrompt(w.__zarodaInstall ?? null);
    pick();
    const done = () => setInstalled(true);
    window.addEventListener('zaroda-installable', pick);
    window.addEventListener('appinstalled', done);
    return () => {
      window.removeEventListener('zaroda-installable', pick);
      window.removeEventListener('appinstalled', done);
    };
  }, []);

  if (installed) return null;

  const install = async () => {
    if (prompt) {
      (window as any).__zarodaInstall = null;
      setPrompt(null);
      try {
        prompt.prompt();
        await prompt.userChoice;
      } catch {}
      return;
    }
    const ua = navigator.userAgent;
    setHelp(
      /iphone|ipad|ipod/i.test(ua)
        ? 'On iPhone: open this page in Safari, tap the Share icon, then "Add to Home Screen".'
        : /FBAN|FBAV|Instagram|WhatsApp/i.test(ua)
          ? 'Tap ⋯ and choose "Open in Chrome", then tap Install app again.'
          : 'Open the browser menu (⋮) and choose "Install app" or "Add to Home screen". If you do not see it, the app is already installed: look for ZARODA on your home screen.',
    );
  };

  return (
    <div className="mt-3">
      <button type="button" onClick={install} className="block w-full rounded-xl border-2 p-3 text-center font-semibold no-underline" style={{ borderColor: dark ? BRAND.gold : BRAND.navy, color: dark ? BRAND.gold : BRAND.navy }}>
        Install the app
      </button>
      {help && <p className={`mt-2 rounded-lg p-3 text-sm ${dark ? "bg-white/10 text-white" : "bg-white text-slate-700 shadow"}`}>{help}</p>}
    </div>
  );
}

/** Where the installed ZARODA School app opens: every ZARODA school app, and the sign-in. */
export default function SchoolAppsPage() {
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  const shade = dark ? BRAND.navy : '#f4f6fb';
  const text = dark ? 'text-white' : 'text-[#0f1f45]';
  const soft = dark ? 'text-white/80' : 'text-slate-600';
  return (
    <div
      className="min-h-screen bg-cover bg-fixed bg-center"
      style={{ backgroundImage: `linear-gradient(180deg, ${shade}e0 0%, ${shade}c7 45%, ${shade}eb 100%), url(/apps-hero.jpg)`, backgroundColor: shade }}
    >
      <header className="sticky top-0 z-30 border-b-[3px] text-white shadow-md" style={{ background: BRAND.navy, borderColor: BRAND.gold }}>
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/zaroda-logo-white.png" alt="Zaroda" className="h-10 w-auto" />
          <p className="min-w-0 flex-1 text-center text-xs font-semibold leading-tight sm:text-lg" style={{ color: BRAND.gold }}>
            Empowering schools with technology<span className="hidden font-normal text-white/80 sm:inline"> · Every school app in one place</span>
          </p>
          <button type="button" onClick={toggle} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} className="rounded-lg border border-white/40 p-2 text-white hover:bg-white/10">
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <ShareButton />
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className={`text-2xl font-bold ${text}`}>ZARODA SCHOOL</h1>
        <p className={`mt-1 text-sm ${soft}`}>School management, games, the science fair and school accounts. Pick an app to open it.</p>
        <a href="/auth/login" className="mt-5 block rounded-xl p-4 text-center text-lg font-semibold no-underline" style={{ background: BRAND.gold, color: BRAND.navy }}>
          Sign in to my school
        </a>
        <InstallButton dark={dark} />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {APPS.map((a) => (
            <a
              key={a.name}
              href={a.href}
              className={`block rounded-xl border p-5 no-underline shadow-lg hover:border-[#d4af37] ${dark ? 'border-white/10 bg-[#16295a] text-white' : 'border-slate-200 bg-white text-slate-900'}`}
            >
              <p className="text-lg font-extrabold">
                ZARODA <span style={{ color: BRAND.gold }}>{a.name}</span>
              </p>
              <p className={`mt-1 text-sm ${dark ? 'text-white/70' : 'text-slate-500'}`}>{a.what}</p>
              <p className="mt-3 text-sm font-semibold" style={{ color: BRAND.gold }}>
                {a.open} →
              </p>
            </a>
          ))}
        </div>
        <p className={`mt-6 text-center text-sm ${soft}`}>
          New school?{' '}
          <a href="/auth/signup" className="font-semibold underline">
            Create a school account
          </a>
          {' · '}
          <a href={`https://wa.me/?text=${encodeURIComponent(`${SHARE_TEXT} ${LINK}`)}`} target="_blank" rel="noreferrer" className="font-semibold underline">
            Share on WhatsApp
          </a>
        </p>
      </main>
    </div>
  );
}
