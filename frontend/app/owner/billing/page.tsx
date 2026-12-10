// app/owner/billing/page.tsx
// Platform-wide view of school subscription payments: M-Pesa (Tuma) and cheques. ZARODA records a cheque
// when it arrives, against the streams it pays for, and marks it cleared (cover starts, receipt emailed)
// or bounced (covers nothing, school emailed).
'use client';
import { useState, useEffect } from 'react';
import { Receipt, Loader2, CheckCircle2, Clock, XCircle, FileText } from 'lucide-react';
import apiClient from '@/lib/api/client';
import toast from 'react-hot-toast';

const STATUS_BADGE: Record<string, string> = {
  success: 'bg-green-100 text-green-700',
  pending: 'bg-amber-100 text-amber-700',
  failed:  'bg-red-100 text-red-700',
};
const STATUS_ICON: Record<string, any> = { success: CheckCircle2, pending: Clock, failed: XCircle };
const ksh = (n: number) => `KES ${Number(n || 0).toLocaleString('en-KE')}`;
const statusLabel = (p: any) => p.method === 'cheque'
  ? ({ pending: 'awaiting clearance', success: 'cleared', failed: 'bounced' } as Record<string, string>)[p.status] || p.status
  : p.status;
const errMsg = (e: any, d: string) => e?.response?.data?.message || d;

export default function OwnerBillingPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = () => {
    apiClient.get('/admin/subscription-payments')
      .then(r => setPayments(r.data?.payments || []))
      .catch(() => setPayments([]))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const settle = async (p: any, outcome: 'cleared' | 'bounced') => {
    let reason = '';
    if (outcome === 'bounced') {
      reason = window.prompt(`Cheque ${p.chequeNumber} from ${p.schoolName} bounced. Reason given by the bank:`) || '';
      if (reason.trim().length < 3) return;
    } else if (!window.confirm(`Mark cheque ${p.chequeNumber} (${ksh(p.amount)}) from ${p.schoolName} as cleared? This renews its streams and emails the receipt.`)) return;
    setBusy(p.id);
    try {
      const r = await apiClient.post(`/billing/cheques/${p.id}/${outcome}`, outcome === 'bounced' ? { reason: reason.trim() } : {});
      toast.success(r.data?.message || 'Done');
      load();
    } catch (e: any) {
      toast.error(errMsg(e, 'Could not update the cheque'));
    } finally { setBusy(null); }
  };

  const totalCollected = payments.filter(p => p.status === 'success').reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const successCount = payments.filter(p => p.status === 'success').length;
  const pendingCount = payments.filter(p => p.status === 'pending').length;

  return (
    <div className="p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex items-center gap-2">
          <Receipt className="text-theme-muted" size={20}/>
          <h1 className="text-xl font-black text-theme-heading">Subscription Billing</h1>
        </div>
        <p className="text-sm text-theme-muted">Subscription payments from schools, platform-wide: M-Pesa (Tuma) and cheques.</p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="card p-4">
            <div className="text-2xl font-black text-theme-heading">{ksh(totalCollected)}</div>
            <div className="text-xs text-theme-muted mt-1">Total collected</div>
          </div>
          <div className="card p-4">
            <div className="text-2xl font-black text-green-600">{successCount}</div>
            <div className="text-xs text-theme-muted mt-1">Successful payments</div>
          </div>
          <div className="card p-4">
            <div className="text-2xl font-black text-amber-600">{pendingCount}</div>
            <div className="text-xs text-theme-muted mt-1">Pending / awaiting confirmation or clearance</div>
          </div>
        </div>

        <RecordCheque onDone={load}/>

        <div className="card p-4">
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="animate-spin text-theme-muted" size={20}/></div>
          ) : payments.length === 0 ? (
            <p className="text-sm text-theme-muted text-center py-8">No subscription payments yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-theme-muted uppercase tracking-wide border-b border-theme">
                    <th className="py-2 pr-3">School</th>
                    <th className="py-2 pr-3">Amount</th>
                    <th className="py-2 pr-3">Method</th>
                    <th className="py-2 pr-3">Streams</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Receipt</th>
                    <th className="py-2 pr-3">Paid until</th>
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-theme">
                  {payments.map((p: any) => {
                    const Icon = STATUS_ICON[p.status] || Clock;
                    const chequeWaiting = p.method === 'cheque' && p.status === 'pending';
                    return (
                      <tr key={p.id}>
                        <td className="py-2 pr-3 text-theme-heading">{p.schoolName}</td>
                        <td className="py-2 pr-3">{ksh(p.amount)}</td>
                        <td className="py-2 pr-3 text-theme-muted whitespace-nowrap">
                          {p.method === 'cheque' ? <>Cheque {p.chequeNumber}{p.chequeBank ? <div className="text-xs">{p.chequeBank}</div> : null}</> : 'M-Pesa'}
                        </td>
                        <td className="py-2 pr-3 text-theme-muted">{p.streamsPrimaryJs || 0} primary/JS · {p.streamsSenior || 0} senior</td>
                        <td className="py-2 pr-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${STATUS_BADGE[p.status] || 'bg-surface-2 text-theme-muted'}`}>
                            <Icon size={11}/> {statusLabel(p)}
                          </span>
                          {p.bounceReason && <div className="text-xs text-red-700 mt-0.5">{p.bounceReason}</div>}
                        </td>
                        <td className="py-2 pr-3 text-theme-muted">{p.receiptNumber || '—'}</td>
                        <td className="py-2 pr-3 text-theme-muted">{p.paidUntil ? String(p.paidUntil).slice(0,10) : '—'}</td>
                        <td className="py-2 pr-3 text-theme-muted">{p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-KE') : '—'}</td>
                        <td className="py-2 pr-3 whitespace-nowrap">
                          {chequeWaiting && (
                            <div className="flex gap-1">
                              <button disabled={busy === p.id} onClick={() => settle(p, 'cleared')} className="btn-primary px-2 py-1 text-xs">Cleared</button>
                              <button disabled={busy === p.id} onClick={() => settle(p, 'bounced')} className="btn-ghost px-2 py-1 text-xs">Bounced</button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Record a cheque that has arrived: the school, the streams it pays for, and the cheque's details. */
function RecordCheque({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [schools, setSchools] = useState<any[]>([]);
  const [tenantId, setTenantId] = useState('');
  const [school, setSchool] = useState<any>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [includePro, setIncludePro] = useState(false);
  const [chequeNumber, setChequeNumber] = useState('');
  const [bank, setBank] = useState('');
  const [chequeDate, setChequeDate] = useState('');
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      apiClient.get('/admin/tenants', { params: { search: search || undefined, accountType: 'school' } })
        .then(r => setSchools(r.data?.data || r.data || []))
        .catch(() => setSchools([]));
    }, 300);
    return () => clearTimeout(t);
  }, [open, search]);

  useEffect(() => {
    setSchool(null);
    if (!tenantId) return;
    apiClient.get(`/billing/cheques/schools/${tenantId}`)
      .then(r => {
        setSchool(r.data);
        setSelected(new Set(r.data?.defaultSelection?.streamIds || []));
        setIncludePro(!!r.data?.defaultSelection?.includePro);
      })
      .catch(e => toast.error(errMsg(e, 'Could not load the school')));
  }, [tenantId]);

  const billable = (school?.streams || []).filter((s: any) => s.billable);
  const total = billable.filter((s: any) => selected.has(s.id)).reduce((n: number, s: any) => n + s.price, 0) + (includePro && school?.pro ? school.pro.price : 0);
  const toggle = (id: string) => setSelected(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const save = async () => {
    setSaving(true);
    try {
      const r = await apiClient.post('/billing/cheques', {
        tenantId, streamIds: Array.from(selected), includePro, amount: Number(amount),
        chequeNumber, bank, chequeDate: chequeDate || undefined,
      });
      toast.success(r.data?.message || 'Cheque recorded');
      setTenantId(''); setChequeNumber(''); setBank(''); setChequeDate(''); setAmount(''); setOpen(false);
      onDone();
    } catch (e: any) {
      toast.error(errMsg(e, 'Could not record the cheque'));
    } finally { setSaving(false); }
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-primary"><FileText size={15}/> Record a cheque</button>
    );
  }
  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-theme-heading">Record a cheque</h2>
        <button onClick={() => setOpen(false)} className="text-xs text-theme-muted hover:underline">Close</button>
      </div>
      <p className="text-xs text-theme-muted">
        Record it when the cheque arrives. Nothing is renewed until you mark it cleared; until then the school&apos;s streams follow the
        normal grace and read-only dates.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="label">Find the school</span>
          <input className="input" value={search} onChange={e => setSearch(e.target.value)} placeholder="School name or KNEC code"/>
        </label>
        <label className="text-sm">
          <span className="label">School</span>
          <select className="input" value={tenantId} onChange={e => setTenantId(e.target.value)}>
            <option value="">Choose…</option>
            {schools.slice(0, 50).map((t: any) => <option key={t.id} value={t.id}>{t.name}{t.knecCode ? ` (${t.knecCode})` : ''}</option>)}
          </select>
        </label>
      </div>

      {school && (
        <>
          <div>
            <div className="label">What the cheque pays for (1 year each)</div>
            {billable.length === 0 && !school.pro ? (
              <p className="text-sm text-theme-muted">This school has no streams with learners, so there is nothing to pay for.</p>
            ) : (
              <div className="divide-y divide-theme">
                {billable.map((s: any) => (
                  <label key={s.id} className="flex items-center gap-3 py-2 cursor-pointer text-sm">
                    <input type="checkbox" checked={selected.has(s.id)} onChange={() => toggle(s.id)}/>
                    <span className="flex-1">{s.name} <span className="text-xs text-theme-muted">· {s.learners} learners · {s.status.replace('_', ' ')}</span></span>
                    <span>{ksh(s.price)}</span>
                  </label>
                ))}
                {school.pro && (
                  <label className="flex items-center gap-3 py-2 cursor-pointer text-sm">
                    <input type="checkbox" checked={includePro} onChange={e => setIncludePro(e.target.checked)}/>
                    <span className="flex-1">Pro plan</span>
                    <span>{ksh(school.pro.price)}</span>
                  </label>
                )}
              </div>
            )}
            <div className="flex justify-between border-t border-theme pt-2 mt-1 text-sm font-semibold"><span>Total</span><span>{ksh(total)}</span></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm"><span className="label">Cheque number *</span><input className="input" value={chequeNumber} onChange={e => setChequeNumber(e.target.value)}/></label>
            <label className="text-sm"><span className="label">Bank</span><input className="input" value={bank} onChange={e => setBank(e.target.value)} placeholder="e.g. KCB, Equity"/></label>
            <label className="text-sm"><span className="label">Date on the cheque</span><input type="date" className="input" value={chequeDate} onChange={e => setChequeDate(e.target.value)}/></label>
            <label className="text-sm"><span className="label">Amount on the cheque (KES) *</span><input inputMode="numeric" className="input" value={amount} onChange={e => setAmount(e.target.value.replace(/[^0-9]/g, ''))}/></label>
          </div>
          {amount && Number(amount) !== total && (
            <p className="text-xs text-amber-700">The cheque amount must equal the total of what is ticked ({ksh(total)}). Tick the streams it pays for.</p>
          )}
          <button className="btn-primary" disabled={saving || !chequeNumber.trim() || !amount || Number(amount) !== total || total <= 0} onClick={save}>
            {saving ? <Loader2 size={15} className="animate-spin"/> : <FileText size={15}/>} Record cheque
          </button>
        </>
      )}
    </div>
  );
}
