'use client';
import { useEffect, useState } from 'react';
import { WifiOff, UploadCloud, Loader2, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { OUTBOX_EVENT, OutboxItem, discardOutboxItem, flushOutbox, keepTeacherPages, myOutbox } from '@/lib/offline/api';

// Strip at the top of teacher pages: says when the phone is offline, how many saves are
// waiting, and sends them as soon as there is a connection. Silent when all is sent.
export default function OfflineStatus() {
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine);
  const [items, setItems] = useState<OutboxItem[]>([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let alive = true;
    const refresh = () => myOutbox().then(i => { if (alive) setItems(i); });
    const send = async (retryRefused = false) => {
      if (!navigator.onLine) return;
      const { sent, failed } = await flushOutbox(retryRefused);
      if (sent) toast.success(`${sent} saved ${sent === 1 ? 'batch' : 'batches'} of marks sent to the school.`);
      if (failed) toast.error('Some marks were refused by the school. See the note at the top.');
    };
    const goOnline = () => { setOnline(true); send(); };
    const goOffline = () => setOnline(false);
    const manual = () => { setSending(true); send(true).finally(() => setSending(false)); };

    if (!sessionStorage.getItem('zs-pages-kept')) { sessionStorage.setItem('zs-pages-kept', '1'); keepTeacherPages(); }
    refresh();
    send();
    window.addEventListener(OUTBOX_EVENT, refresh);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    window.addEventListener('zs-outbox-send', manual);
    const timer = setInterval(() => send(), 60_000);
    return () => {
      alive = false;
      window.removeEventListener(OUTBOX_EVENT, refresh);
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('zs-outbox-send', manual);
      clearInterval(timer);
    };
  }, []);

  const waiting = items.filter(i => !i.error);
  const refused = items.filter(i => i.error);
  if (online && !items.length) return null;

  return (
    <div className="no-print space-y-2 mb-4">
      {(!online || waiting.length > 0) && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 text-sm"
          style={{ background: '#0f1f45', color: '#fff', borderLeft: '4px solid #f5820a' }}>
          {online ? <UploadCloud size={16} className="text-[#d4af37]"/> : <WifiOff size={16} className="text-[#d4af37]"/>}
          <span className="flex-1">
            {!online && 'You are offline. Marks you save stay on this phone. '}
            {waiting.length > 0 && `${waiting.length} saved ${waiting.length === 1 ? 'batch' : 'batches'} of marks waiting to send.`}
            {!online && !waiting.length && 'Class lists show the last copy kept on this phone.'}
          </span>
          {online && waiting.length > 0 && (
            <button onClick={() => window.dispatchEvent(new Event('zs-outbox-send'))} disabled={sending}
              className="px-3 py-1 rounded-lg text-xs font-bold" style={{ background: '#f5820a', color: '#fff' }}>
              {sending ? <Loader2 size={12} className="animate-spin"/> : 'Send now'}
            </button>
          )}
        </div>
      )}
      {refused.map(i => (
        <div key={i.id} className="flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 text-sm bg-red-500/10 text-red-700 dark:text-red-300">
          <AlertTriangle size={16}/>
          <span className="flex-1">Not accepted: {i.label}. {i.error}</span>
          <button onClick={() => window.dispatchEvent(new Event('zs-outbox-send'))} className="text-xs font-bold underline">Try again</button>
          <button onClick={() => { if (confirm('Throw away these marks? They have not reached the school.')) discardOutboxItem(i.id!); }}
            className="text-xs font-bold underline">Discard</button>
        </div>
      ))}
    </div>
  );
}
