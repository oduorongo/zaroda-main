'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTheme } from '@/lib/hooks/useTheme';

const BRAND = { navy: '#0f1f45', gold: '#d4af37', orange: '#f5820a' };
const MARKET = (process.env.NEXT_PUBLIC_MARKETPLACE_URL || 'https://shop.zarodashop.com').replace(/\/+$/, '');
const KEY = 'zaroda-school-suppliers';
const SLUG = /^[a-z0-9][a-z0-9-]{0,79}$/i;

type Supplier = { slug: string; name: string };
type Found = { slug: string; name: string; pending: boolean };

const load = (): Supplier[] => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter((s) => SLUG.test(s?.slug)) : [];
  } catch {
    return [];
  }
};
const save = (list: Supplier[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
};
const nice = (slug: string) => slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

/** The supplier's slug from the link it sent (…/schools/<slug>, …/schools/<slug>/join), or a bare slug; null when it is not a ZARODA supplier link. */
function slugFrom(text: string): string | null {
  const t = text.trim();
  if (SLUG.test(t)) return t.toLowerCase();
  try {
    const u = new URL(/^https?:\/\//.test(t) ? t : `https://${t}`);
    const m = u.pathname.match(/^\/schools\/([^/]+)/);
    return u.host === new URL(MARKET).host && m && SLUG.test(m[1]) ? m[1].toLowerCase() : null;
  } catch {
    return null;
  }
}

function Supplies() {
  const params = useSearchParams();
  const router = useRouter();
  const dark = useTheme((s) => s.theme) === 'dark';
  const [list, setList] = useState<Supplier[]>([]);
  const [link, setLink] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [finding, setFinding] = useState(false);
  const [findMsg, setFindMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const add = (slug: string, label?: string | null) => {
    const next = [{ slug, name: label?.trim() || nice(slug) }, ...load().filter((s) => s.slug !== slug)];
    save(next);
    setList(next);
  };

  useEffect(() => {
    const slug = params.get('add');
    if (slug && SLUG.test(slug)) {
      add(slug.toLowerCase(), params.get('name'));
      router.replace('/apps/supplies');
    } else setList(load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const slug = slugFrom(link);
    if (!slug) return setError(`Paste the ordering link your supplier sent you (it starts with ${new URL(MARKET).host}/schools/).`);
    add(slug, name);
    setLink('');
    setName('');
    setError('');
  };
  /** Every supplier that registered this phone, proved by the PIN of any one of them (checked by ZARODA POS). */
  const find = async (e: React.FormEvent) => {
    e.preventDefault();
    setFinding(true);
    setFindMsg(null);
    try {
      const res = await fetch('/zaroda-pos/find-suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim(), pin: pin.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(Array.isArray(data?.message) ? data.message[0] : data?.message || 'Could not look up your suppliers. Try again.');
      const found: Found[] = (data.suppliers ?? []).filter((s: Found) => SLUG.test(s?.slug));
      const kept = load();
      const next = [...found.map((f) => ({ slug: f.slug.toLowerCase(), name: f.name })), ...kept.filter((k) => !found.some((f) => f.slug.toLowerCase() === k.slug))];
      save(next);
      setList(next);
      setPin('');
      const waiting = found.filter((f) => f.pending).map((f) => f.name);
      setFindMsg({
        ok: true,
        text:
          `Found ${found.length} supplier${found.length === 1 ? '' : 's'}.` +
          (waiting.length ? ` Still waiting for approval: ${waiting.join(', ')}.` : '') +
          ' A supplier missing? It has your school under another phone number: ask it to change the phone, or paste its link below.',
      });
    } catch (err) {
      setFindMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not look up your suppliers.' });
    } finally {
      setFinding(false);
    }
  };

  const remove = (slug: string) => {
    const next = list.filter((s) => s.slug !== slug);
    save(next);
    setList(next);
  };

  const card = dark ? 'border-white/10 bg-[#16295a] text-white' : 'border-slate-200 bg-white text-slate-900';
  const soft = dark ? 'text-white/70' : 'text-slate-500';
  const input = `mt-1 w-full rounded-lg border p-3 text-base ${dark ? 'border-white/20 bg-[#0f1f45] text-white' : 'border-slate-300 bg-white text-slate-900'}`;

  return (
    <div className="min-h-screen" style={{ background: dark ? BRAND.navy : '#f4f6fb' }}>
      <header className="sticky top-0 z-30 border-b-[3px] text-white shadow-md" style={{ background: BRAND.navy, borderColor: BRAND.gold }}>
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
          <a href="/apps" className="rounded-lg border border-white/40 px-3 py-1.5 text-sm font-semibold text-white no-underline hover:bg-white/10">
            ← Apps
          </a>
          <p className="flex-1 text-lg font-bold">
            ZARODA <span style={{ color: BRAND.gold }}>Supplies</span>
          </p>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6">
        <p className={`text-sm ${soft}`}>
          Order books, uniforms, food and stationery on account from your school&apos;s suppliers: their price list, your LPO, deliveries, invoices and statement. Each supplier
          gives your school its own phone and PIN sign-in.
        </p>
        <form onSubmit={find} className={`mt-5 rounded-xl border p-5 ${card}`}>
          <p className="font-semibold">Find my suppliers</p>
          <p className={`mt-1 text-sm ${soft}`}>
            Already buying from suppliers on ZARODA? Type the phone number they have for your school and the PIN from any one of them. Every supplier with that number appears here.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              School phone number
              <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="07XX XXX XXX" className={input} required />
            </label>
            <label className="block text-sm">
              PIN from one supplier
              <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" type="password" autoComplete="off" className={input} required />
            </label>
          </div>
          {findMsg && <p className="mt-2 text-sm" style={{ color: findMsg.ok ? undefined : BRAND.orange }}>{findMsg.text}</p>}
          <button type="submit" disabled={finding} className="mt-4 w-full rounded-lg py-3 font-semibold disabled:opacity-60" style={{ background: BRAND.navy, color: '#fff', border: dark ? `1px solid ${BRAND.gold}` : undefined }}>
            {finding ? 'Looking...' : 'Find my suppliers'}
          </button>
        </form>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {list.map((s) => (
            <div key={s.slug} className={`rounded-xl border p-5 shadow-lg ${card}`}>
              <p className="text-lg font-extrabold">{s.name}</p>
              <a
                href={`${MARKET}/schools/${encodeURIComponent(s.slug)}?in=school-app`}
                className="mt-3 block rounded-lg py-2.5 text-center text-sm font-semibold no-underline"
                style={{ background: BRAND.gold, color: BRAND.navy }}
              >
                Order and see invoices →
              </a>
              <button type="button" onClick={() => remove(s.slug)} className={`mt-2 text-xs underline ${soft}`}>
                Remove from this phone
              </button>
            </div>
          ))}
        </div>
        {list.length === 0 && (
          <p className={`mt-2 rounded-xl border p-4 text-sm ${card}`}>
            No suppliers on this phone yet. Use <b>Find my suppliers</b> above, open the ordering link a supplier sent you (WhatsApp, SMS or the QR code on their poster) and tap{' '}
            <b>Add to ZARODA SCHOOL app</b>, or paste the link below.
          </p>
        )}
        <form onSubmit={submit} className={`mt-6 rounded-xl border p-5 ${card}`}>
          <p className="font-semibold">Add a supplier</p>
          <label className="mt-3 block text-sm">
            Ordering link from your supplier
            <input value={link} onChange={(e) => setLink(e.target.value)} placeholder={`${new URL(MARKET).host}/schools/...`} className={input} required />
          </label>
          <label className="mt-3 block text-sm">
            Supplier&apos;s name (optional)
            <input value={name} onChange={(e) => setName(e.target.value)} className={input} />
          </label>
          {error && <p className="mt-2 text-sm" style={{ color: BRAND.orange }}>{error}</p>}
          <button type="submit" className="mt-4 w-full rounded-lg py-3 font-semibold text-white" style={{ background: BRAND.orange }}>
            Add supplier
          </button>
        </form>
      </main>
    </div>
  );
}

/** Supplies in the ZARODA SCHOOL app: the school's supplier ordering links on this phone, so schools need no separate supplier app. */
export default function SuppliesPage() {
  return (
    <Suspense>
      <Supplies />
    </Suspense>
  );
}
