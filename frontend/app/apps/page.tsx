'use client';

import { useState } from 'react';

const BRAND = { navy: '#0f1f45', gold: '#d4af37', orange: '#f5820a' };
const LINK = 'https://zarodaschool.com/apps';
const SHARE_TEXT = 'ZARODA for schools: School, Sports, KSEF and Books in one place.';

const APPS = [
  { name: 'School', what: 'School management: learners, CBC marks and report cards, fees with M-Pesa, timetables, AI professional records and parents.', href: '/auth/login', open: 'Open School' },
  { name: 'Sports', what: 'Championships, athletics meets and ball games: registration, fixtures, live results, rankings and medal tables.', href: 'https://zarodasports.live', open: 'Open Sports' },
  { name: 'KSEF', what: 'The Kenya Science and Engineering Fair from school to national level: register projects, judge, rank and report.', href: 'https://ksef.zarodasports.live', open: 'Open KSEF' },
  { name: 'Books', what: 'School books of accounts for bursars, heads and accountants: cash book, ledgers, trial balance and reports.', href: 'https://zarodabooks.com', open: 'Open Books' },
];

/** The phone's own share sheet where there is one; otherwise the link is copied. */
function ShareButton() {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'ZARODA for schools', text: SHARE_TEXT, url: LINK });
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

/** Where the installed ZARODA School app opens: every ZARODA school app, and the sign-in. */
export default function SchoolAppsPage() {
  return (
    <div
      className="min-h-screen bg-cover bg-fixed bg-center"
      style={{ backgroundImage: `linear-gradient(180deg, ${BRAND.navy}e0 0%, ${BRAND.navy}c7 45%, ${BRAND.navy}eb 100%), url(/apps-hero.jpg)`, backgroundColor: BRAND.navy }}
    >
      <header className="sticky top-0 z-30 border-b-[3px] text-white shadow-md" style={{ background: BRAND.navy, borderColor: BRAND.gold }}>
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/zaroda-logo-white.png" alt="Zaroda" className="h-10 w-auto" />
          <p className="min-w-0 flex-1 text-center text-xs font-semibold leading-tight sm:text-lg" style={{ color: BRAND.gold }}>
            Elimu bora, kidijitali<span className="hidden font-normal text-white/80 sm:inline"> · Every school app in one place</span>
          </p>
          <ShareButton />
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="text-2xl font-bold text-white">ZARODA for schools</h1>
        <p className="mt-1 text-sm text-white/80">School management, games, the science fair and school accounts. Pick an app to open it.</p>
        <a href="/auth/login" className="mt-5 block rounded-xl p-4 text-center text-lg font-semibold text-white no-underline" style={{ background: BRAND.orange }}>
          Sign in to my school
        </a>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {APPS.map((a) => (
            <a key={a.name} href={a.href} className="block rounded-xl border border-white/10 bg-white p-5 text-slate-900 no-underline shadow-lg hover:border-[#d4af37]">
              <p className="text-lg font-extrabold">
                ZARODA <span style={{ color: BRAND.gold }}>{a.name}</span>
              </p>
              <p className="mt-1 text-sm text-slate-500">{a.what}</p>
              <p className="mt-3 text-sm font-semibold" style={{ color: BRAND.orange }}>
                {a.open} →
              </p>
            </a>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-white/80">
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
