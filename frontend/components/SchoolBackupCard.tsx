'use client';
import { useEffect, useState } from 'react';
import { DownloadCloud, Loader2, ShieldAlert } from 'lucide-react';
import apiClient from '@/lib/api/client';
import toast from 'react-hot-toast';

export const BACKUP_ROLES = ['tenant_owner', 'school_admin', 'hoi'];

const daysSince = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);

export default function SchoolBackupCard() {
  const [last, setLast] = useState<{ at: string; by: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiClient.get('/backup/school/last').then(r => setLast(r.data?.last || null)).catch(() => {});
  }, []);

  const download = async () => {
    setBusy(true);
    try {
      const { data } = await apiClient.get('/backup/school', { responseType: 'blob', timeout: 180_000 });
      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `zaroda-backup-${new Date().toISOString().slice(0, 10)}.zip`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setLast({ at: new Date().toISOString(), by: 'you' });
      toast.success('Backup downloaded. Keep it somewhere safe.');
    } catch {
      toast.error('Could not make the backup. Try again in a minute.');
    } finally { setBusy(false); }
  };

  const age = last ? daysSince(last.at) : null;
  const overdue = age === null || age > 30;

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-1">
        <DownloadCloud size={18} className="text-theme-heading"/>
        <h3 className="font-bold text-theme-heading">Backup of your school</h3>
      </div>
      <p className="text-sm text-theme-muted mb-3">
        Download one file with all the records of your school: learners, staff, marks, fees, payments, library and more.
        It opens in Excel and stays on your own computer or phone.
      </p>
      <p className={`text-sm mb-4 ${overdue ? 'text-[#f5820a] font-semibold' : 'text-theme-muted'}`}>
        {last
          ? `Last backup: ${new Date(last.at).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })} by ${last.by}${age! > 30 ? ` (${age} days ago, time for a new one)` : ''}.`
          : 'No backup downloaded yet.'}
      </p>
      <button type="button" onClick={download} disabled={busy} className="btn-primary">
        {busy ? <><Loader2 size={14} className="animate-spin"/> Preparing backup…</> : <><DownloadCloud size={14}/> Download backup</>}
      </button>
      <div className="flex gap-2 mt-4 text-xs text-theme-muted">
        <ShieldAlert size={14} className="flex-shrink-0 mt-0.5"/>
        <span>This file holds personal data about learners, parents and staff. Keep it on a device with a password, do not share it on WhatsApp or email, and delete old copies. Every download is recorded.</span>
      </div>
    </div>
  );
}
