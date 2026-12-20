'use client';
import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  Home, CheckSquare, BarChart3, Calendar, BookOpen, Users,
  Sparkles, X, LogOut, Sun, Moon, UserPlus, ClipboardCheck, ClipboardList, FileText, ListChecks, ArrowLeft, Share2, TrendingUp,
  DollarSign, KeyRound, Award,
} from 'lucide-react';
import { useAuth, isTeacher, isIndividualAccount } from '@/lib/hooks/useAuth';
import { ShareZaroda } from '@/components/ShareZaroda';
import { NotificationBell } from '@/components/NotificationBell';
import { useTheme } from '@/lib/hooks/useTheme';
import apiClient from '@/lib/api/client';
import MobileDrawer from '@/components/ui/MobileDrawer';
import MobileBottomBar from '@/components/ui/MobileBottomBar';
import OfflineStatus from '@/components/OfflineStatus';
import toast from 'react-hot-toast';

// Teacher-only navigation — nothing admin here
const TEACHER_NAV = [
  { href: '/teacher',            icon: Home,        label: 'My Dashboard' },
  { href: '/teacher/records',    icon: Sparkles,    label: 'Professional Records', highlight: true },
  { href: '/teacher/classes',    icon: Users,       label: 'My Classes' },
  { href: '/teacher/learners',   icon: UserPlus,    label: 'My Learners' },
  { href: '/teacher/attendance', icon: CheckSquare, label: 'Attendance' },
  { href: '/teacher/enter-marks', icon: BarChart3,   label: 'Enter Marks' },
  { href: '/teacher/mark-list',  icon: ListChecks,  label: 'Class Mark List' },
  { href: '/teacher/analytics',  icon: TrendingUp,  label: 'Performance Analytics' },
  { href: '/teacher/cats',       icon: ClipboardList, label: 'CATs' },
  { href: '/teacher/assessment', icon: ClipboardCheck, label: 'Assessment Rubric' },
  { href: '/teacher/report-card', icon: FileText, label: 'Report Card' },
  { href: '/teacher/kjsea',      icon: Award,       label: 'KJSEA Results' },
  { href: '/teacher/timetable',  icon: Calendar,    label: 'My Timetable' },
  // The teaching workflow above stays flat — it is the daily job and burying it
  // behind a tile page would cost a click every time. These four are school-wide
  // modules borrowed from the admin side, so they group the way they do there.
  { href: '/teacher/school',     icon: BookOpen,    label: 'School',
    match: ['/dashboard/library', '/dashboard/duty-roster', '/dashboard/hr/leave', '/dashboard/retooling'] },
];
// Shown only to class teachers, and only once their school's HOI/admin has turned
// on the "class teachers collect fees" override (Finance → M-Pesa Settings) — most
// schools route fee collection through a bursar, so this stays hidden by default.
const FEE_COLLECTION_NAV_ITEM = { href: '/dashboard/finance/payments', icon: DollarSign, label: 'Collect Fees' };

// Individual accounts (a teacher without a school tenant) land in this same
// portal after login, and every one of these nav items still shows — but only
// Professional Records (their actual product) and Retooling (platform-wide
// content, nothing school-specific to be missing) have anything real behind
// them. Everything else here is school data an individual account never has,
// so clicking it advises signing up a school instead of opening an empty page.
// '/teacher/school' is here because Retooling now sits inside it — without it an
// individual account could no longer reach the one school-wide module it is
// entitled to. The hub itself hides the tiles such an account cannot use.
const INDIVIDUAL_ALLOWED_HREFS = ['/teacher/records', '/dashboard/retooling', '/teacher/school'];

export default function TeacherLayoutClient({ children }: { children: React.ReactNode }) {
  const { user, logout, refreshUser } = useAuth();
  const [showShare, setShowShare] = useState(false);
  const { theme, toggle } = useTheme();
  const router   = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [ready, setReady] = useState(false);

  // Guard: only teachers may use this portal
  useEffect(() => {
    if (user === null) { router.replace('/auth/login'); return; }
    if (user?.mustChangePassword) { router.replace('/auth/change-password'); return; }
    if (user && !isTeacher(user.role)) {
      // Admins/bursars/etc. belong in the admin dashboard
      router.replace('/dashboard');
      return;
    }
    if (user) setReady(true);
  }, [user, router]);

  // The cached session is otherwise frozen at whatever it was at login — refresh it
  // once per portal load so role/accountType/subjects changes made server-side
  // actually show up (same fix applied to the admin/HOI dashboard layout).
  useEffect(() => {
    if (ready && user) refreshUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const isClassTeacher = ['class_teacher', 'overall_class_teacher'].includes(user?.role || '');
  const [feeCollectionEnabled, setFeeCollectionEnabled] = useState(false);
  useEffect(() => {
    if (!ready || !isClassTeacher) return;
    apiClient.get('/finance/settings/class-teacher-override')
      .then(r => setFeeCollectionEnabled(!!r.data?.enabled))
      .catch(() => setFeeCollectionEnabled(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, isClassTeacher]);
  const navItems = isClassTeacher && feeCollectionEnabled
    ? [...TEACHER_NAV, FEE_COLLECTION_NAV_ITEM]
    : TEACHER_NAV;

  if (!ready) {
    return <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
      <div className="text-theme-muted text-sm">Loading your workspace…</div>
    </div>;
  }

  const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase();
  const isActive = (href: string, match?: string[]) =>
    href === '/teacher'
      ? pathname === '/teacher'
      : pathname.startsWith(href) || (match || []).some(m => pathname.startsWith(m));

  const Sidebar = () => (
    <>
      <div className="p-5 flex items-center gap-2.5">
        <img src="/zaroda-logo.png" alt="ZARODA" className="w-10 h-10 rounded-xl object-cover flex-shrink-0"/>
        <div>
          <div className="font-black text-white leading-tight text-[11px]">ZARODA SCHOOL</div>
          <div className="font-black text-[#fdba74] leading-tight text-[11px]">MANAGEMENT SYSTEM</div>
        </div>
      </div>
      {/* Menu and bottom links scroll together on every screen. */}
      <div className="flex-1 min-h-0 overflow-y-auto">
      <nav className="px-3 space-y-1">
        {navItems.map(n => {
          const Icon = n.icon;
          const blocked = isIndividualAccount(user?.accountType) && !INDIVIDUAL_ALLOWED_HREFS.includes(n.href);
          return (
            <Link key={n.href} href={blocked ? '#' : n.href}
              onClick={(e) => {
                if (blocked) {
                  e.preventDefault();
                  toast((t) => (
                    <div className="text-sm">
                      <div className="font-semibold text-theme-heading">This needs a school account</div>
                      <div className="text-xs text-theme-muted mt-0.5 mb-2">Your individual account only includes Professional Records and Retooling. Sign up your school to unlock the rest — or sign in if you already have a Zaroda school account.</div>
                      <div className="flex gap-3">
                        <button onClick={() => { router.push('/auth/signup'); toast.dismiss(t.id); }} className="text-xs font-bold text-[#1a2e5a] underline">Sign up your school →</button>
                        <button onClick={() => { router.push('/auth/login'); toast.dismiss(t.id); }} className="text-xs font-bold text-[#1a2e5a] underline">Sign in →</button>
                      </div>
                    </div>
                  ), { duration: 8000 });
                  return;
                }
                setSidebarOpen(false);
              }}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all
                ${isActive(n.href, (n as any).match) ? 'bg-[#2563eb] text-white' : (n as any).highlight ? 'text-[#d4af37] hover:bg-white/10' : 'text-white/65 hover:bg-white/10 hover:text-white'}`}>
              <Icon size={18}/> {n.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-2 mb-1">
          <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-xs font-bold text-[#d4af37]">{initials}</div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">{user?.firstName} {user?.lastName}</div>
            <div className="text-[10px] text-white/40">{user?.streamName || 'Teacher'}</div>
          </div>
        </div>
        <button onClick={() => setShowShare(true)}
          className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-[#d4af37] hover:bg-white/10 w-full">
          <Share2 size={18}/> Refer a School
        </button>
        <Link href="/auth/change-password"
          className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-white/65 hover:bg-white/10 hover:text-white w-full">
          <KeyRound size={18}/> Change password
        </Link>
        <button onClick={() => { logout(); router.replace('/auth/login'); }}
          className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-white/65 hover:bg-white/10 hover:text-white w-full">
          <LogOut size={18}/> Sign out
        </button>
      </div>
      </div>
    </>
  );

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--bg)' }}>
      <aside className="no-print hidden lg:flex flex-col w-64 flex-shrink-0" style={{ background: 'var(--sidebar)' }}>
        {Sidebar()}
      </aside>

      <MobileDrawer open={sidebarOpen} onClose={() => setSidebarOpen(false)}>
        {Sidebar()}
      </MobileDrawer>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="no-print flex-shrink-0 h-14 px-4 flex items-center justify-between bg-surface" style={{ borderBottom: '2px solid #d4af37' }}>
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden px-2 py-1.5 rounded-lg text-sm font-semibold text-theme-heading hover:bg-surface-2">Menu</button>
            {pathname !== '/teacher' && (
              <button onClick={() => router.back()} title="Back" aria-label="Back"
                className="flex items-center gap-1 p-1.5 rounded-lg text-theme-muted hover:bg-surface-2 hover:text-theme-heading transition-colors">
                <ArrowLeft size={18}/>
                <span className="hidden sm:inline text-sm">Back</span>
              </button>
            )}
            <span className="text-sm font-medium text-theme-heading">
              {navItems.find(n => isActive(n.href, (n as any).match))?.label || 'My Dashboard'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={toggle} className="p-2 rounded-xl text-theme-muted hover:bg-surface-2 hover:text-theme-heading">
              {theme === 'dark' ? <Sun size={18}/> : <Moon size={18}/>}
            </button>
            <NotificationBell/>
            <div className="w-8 h-8 rounded-xl bg-[#1a2e5a] flex items-center justify-center text-xs font-bold text-[#d4af37]">{initials}</div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto">
          <div className="p-4 sm:p-6 max-w-6xl mx-auto"><OfflineStatus/>{children}</div>
        </main>
        <MobileBottomBar onMenu={() => setSidebarOpen(true)} links={[
          { href: '/teacher', icon: Home, label: 'Home', active: pathname === '/teacher' },
          isIndividualAccount(user?.accountType)
            ? { href: '/teacher/records', icon: Sparkles, label: 'Records', active: isActive('/teacher/records') }
            : { href: '/teacher/enter-marks', icon: BarChart3, label: 'Enter marks', active: isActive('/teacher/enter-marks') },
        ]}/>
      </div>
      {showShare && <ShareZaroda onClose={() => setShowShare(false)} />}
    </div>
  );
}
