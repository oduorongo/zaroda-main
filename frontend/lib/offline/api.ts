// Offline mark entry: reads fall back to the last copy kept on the phone, and saves made
// without a connection wait in the outbox until they can be sent. Everything is tagged with
// the signed-in user, so a shared phone never shows or sends one teacher's work as another's.
import apiClient from '@/lib/api/client';
import { idbAll, idbDel, idbGet, idbPut } from './store';

export const OUTBOX_EVENT = 'zs-outbox';

export type OutboxItem = {
  id?: number; userId: string; url: string; body: any; label: string; createdAt: string; error?: string;
};

function userId(): string {
  try { return JSON.parse(localStorage.getItem('zaroda_user') || '{}')?.state?.user?.id || ''; } catch { return ''; }
}

const isNetworkError = (e: any) => !e?.response;
const announce = () => window.dispatchEvent(new Event(OUTBOX_EVENT));

/** GET that remembers its answer and replays it when there is no connection. */
export async function cachedGet<T = any>(url: string, params?: Record<string, any>): Promise<{ data: T; offline: boolean }> {
  const key = `${userId()}|${url}|${JSON.stringify(params || {})}`;
  try {
    const { data } = await apiClient.get(url, { params });
    idbPut('cache', { data, at: new Date().toISOString() }, key).catch(() => {});
    return { data, offline: false };
  } catch (e) {
    if (!isNetworkError(e)) throw e;
    const hit = await idbGet<{ data: T }>('cache', key).catch(() => undefined);
    if (hit) return { data: hit.data, offline: true };
    throw e;
  }
}

/** POST, or keep it on the phone when there is no connection. Saves replace, so sending twice is safe. */
export async function postOrQueue(url: string, body: any, label: string): Promise<{ queued: boolean; data?: any }> {
  const queue = async () => {
    await idbPut('outbox', { userId: userId(), url, body, label, createdAt: new Date().toISOString() } as OutboxItem);
    announce();
    return { queued: true };
  };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return queue();
  try {
    const { data } = await apiClient.post(url, body);
    return { queued: false, data };
  } catch (e) {
    if (isNetworkError(e)) return queue();
    throw e;
  }
}

export async function myOutbox(): Promise<OutboxItem[]> {
  const me = userId();
  return (await idbAll<OutboxItem>('outbox').catch(() => [])).filter(i => i.userId === me);
}

let flushing: Promise<{ sent: number; failed: number }> | null = null;

/** Send this user's waiting saves, oldest first. Stops at the first connection problem.
 *  Saves the school refused wait for the teacher to press Try again (retryRefused). */
export function flushOutbox(retryRefused = false) {
  if (!flushing) {
    flushing = (async () => {
      let sent = 0, failed = 0;
      for (const item of await myOutbox()) {
        if (item.error && !retryRefused) continue;
        try {
          await apiClient.post(item.url, item.body);
          await idbDel('outbox', item.id!);
          sent++;
        } catch (e: any) {
          if (isNetworkError(e)) break;
          failed++;
          const msg = e?.response?.data?.message;
          await idbPut('outbox', { ...item, error: Array.isArray(msg) ? msg.join(', ') : msg || `Refused (${e.response.status})` });
        }
      }
      announce();
      return { sent, failed };
    })().finally(() => { flushing = null; });
  }
  return flushing;
}

export async function discardOutboxItem(id: number) {
  await idbDel('outbox', id);
  announce();
}

/** Lay marks still waiting in the outbox over the saved ones, so the boxes show what was typed. */
export async function withQueuedMarks(rows: any[], q: { streamId: string; term: string; examId: string }) {
  const queued = (await myOutbox())
    .filter(i => i.url === '/academic/assessment-results/bulk')
    .flatMap(i => i.body?.records || [])
    .filter((r: any) => r.streamId === q.streamId && r.term === q.term && r.examId === q.examId);
  if (!queued.length) return rows;
  const key = (r: any) => `${r.learnerId}|${String(r.subject || '').toLowerCase()}|${r.paper || ''}`;
  const merged = new Map(rows.map(r => [key(r), r]));
  for (const r of queued) merged.set(key(r), { ...merged.get(key(r)), ...r });
  return [...merged.values()];
}

/** Keep the teacher pages themselves on the phone (the service worker serves them offline). */
export async function keepTeacherPages() {
  if (typeof caches === 'undefined' || !navigator.onLine) return;
  await caches.open('zs-pages-v1').then(c => c.addAll(['/teacher', '/teacher/enter-marks'])).catch(() => {});
}
