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
type Moved = { slug: string; name: string; result: 'moved' | 'wrong-pin' | 'locked' | 'taken' };
const RESULT: Record<Moved['result'], string> = {
  moved: 'Handed over',
  'wrong-pin': 'Not moved: that PIN is not right',
  locked: 'Not moved: too many wrong PINs, try in 15 minutes',
  taken: 'Not moved: this supplier has the new phone on another school',
};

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
  const [found, setFound] = useState<{ phone: string; suppliers: Found[] } | null>(null);
  const [handing, setHanding] = useState(false);
  const [pins, setPins] = useState<Record<string, string>>({});
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPin, setNewPin] = useState('');
  const [sending, setSending] = useState(false);
  const [handMsg, setHandMsg] = useState<{ ok: boolean; text: string; results?: Moved[] } | null>(null);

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
      setFound({ phone: phone.trim(), suppliers: found });
      setPins(Object.fromEntries(found.map((f) => [f.slug, pin.trim()])));
      setHandMsg(null);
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

  /** The school moves its sign-in at each supplier to a new contact person; ZARODA POS checks each supplier's own PIN. */
  const handOver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!found) return;
    setSending(true);
    setHandMsg(null);
    try {
      const res = await fetch('/zaroda-pos/hand-over', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: found.phone,
          contactName: newName.trim(),
          newPhone: newPhone.trim(),
          newPin,
          accounts: found.suppliers.filter((f) => pins[f.slug]).map((f) => ({ slug: f.slug, pin: pins[f.slug] })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(Array.isArray(data?.message) ? data.message[0] : data?.message || 'Could not hand over. Try again.');
      const results: Moved[] = data.results ?? [];
      const left = results.filter((r) => r.result !== 'moved').length;
      setHandMsg({
        ok: true,
        results,
        text: `Done. ${newName.trim()} now signs in with ${newPhone.trim()} and the new PIN.${left ? ' For a supplier not moved, type its right PIN and try again, or ask it to change the phone on its side.' : ''}`,
      });
      setPins(Object.fromEntries(Object.entries(pins).map(([k, v]) => [k, results.some((r) => r.slug === k && r.result === 'moved') ? '' : v])));
    } catch (err) {
      setHandMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not hand over.' });
    } finally {
      setSending(false);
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
        {found && found.suppliers.length > 0 && (
          <div className={`mt-4 rounded-xl border p-5 ${card}`}>
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold">Teacher transferred? Hand over to a new contact</p>
              <button type="button" onClick={() => setHanding(!handing)} className="rounded-lg px-3 py-1.5 text-sm font-semibold" style={{ background: BRAND.gold, color: BRAND.navy }}>
                {handing ? 'Close' : 'Hand over'}
              </button>
            </div>
            {handing && (
              <form onSubmit={handOver}>
                <p className={`mt-2 text-sm ${soft}`}>
                  Your orders and balances stay. Each supplier moves to the new phone when its own PIN is right, and each one is told. The old phone stops signing in.
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <label className="block text-sm">
                    New contact&apos;s name
                    <input value={newName} onChange={(e) => setNewName(e.target.value)} className={input} required maxLength={80} />
                  </label>
                  <label className="block text-sm">
                    New contact&apos;s phone
                    <input value={newPhone} onChange={(e) => setNewPhone(e.target.value)} inputMode="tel" placeholder="07XX XXX XXX" className={input} required />
                  </label>
                  <label className="block text-sm">
                    New PIN (4 to 6 digits)
                    <input value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" type="password" autoComplete="new-password" minLength={4} className={input} required />
                  </label>
                </div>
                <p className="mt-4 text-sm font-semibold">The PIN each supplier gave you</p>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {found.suppliers.map((f) => {
                    const r = handMsg?.results?.find((x) => x.slug === f.slug);
                    return (
                      <label key={f.slug} className="block text-sm">
                        {f.name}
                        <input
                          value={pins[f.slug] ?? ''}
                          onChange={(e) => setPins({ ...pins, [f.slug]: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                          inputMode="numeric"
                          type="password"
                          autoComplete="off"
                          disabled={r?.result === 'moved'}
                          className={input}
                        />
                        {r && <span className="mt-1 block text-xs" style={{ color: r.result === 'moved' ? undefined : BRAND.orange }}>{RESULT[r.result]}</span>}
                      </label>
                    );
                  })}
                </div>
                {handMsg && <p className="mt-3 text-sm" style={{ color: handMsg.ok ? undefined : BRAND.orange }}>{handMsg.text}</p>}
                <button type="submit" disabled={sending} className="mt-4 w-full rounded-lg py-3 font-semibold disabled:opacity-60" style={{ background: BRAND.navy, color: '#fff', border: dark ? `1px solid ${BRAND.gold}` : undefined }}>
                  {sending ? 'Handing over...' : 'Hand over'}
                </button>
              </form>
            )}
          </div>
        )}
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
