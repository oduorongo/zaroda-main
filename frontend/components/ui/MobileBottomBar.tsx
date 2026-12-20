'use client';
import { useState } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { LayoutGrid, KeyRound, LogOut, Sun, Moon, X, type LucideIcon } from 'lucide-react';
import { useAuth } from '@/lib/hooks/useAuth';
import { useTheme } from '@/lib/hooks/useTheme';

export type BarLink = { href: string; icon: LucideIcon; label: string; active: boolean };

const ORANGE = '#f5820a';

// Phone and small-tablet navigation along the bottom: the area's own links, Profile and Menu
// (which opens the full side menu). Computers keep the sidebar and never see this bar.
// While it is on screen the "Powered by" ribbon is hidden on small screens (globals.css).
export default function MobileBottomBar({ links, onMenu, className = '' }: {
  links: BarLink[];
  onMenu: () => void;
  className?: string;
}) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const [profileOpen, setProfileOpen] = useState(false);

  const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase() || '?';
  const tab = 'flex-1 flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold';

  return (
    <>
      <nav aria-label="Quick menu"
        className={`zs-bottom-bar no-print lg:hidden flex-shrink-0 flex items-stretch ${className}`}
        style={{ background: '#0f1f45', borderTop: '2px solid #d4af37', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {links.map(l => {
          const Icon = l.icon;
          return (
            <Link key={l.href} href={l.href} className={tab} style={{ color: l.active ? ORANGE : 'rgba(255,255,255,0.75)' }}
              aria-current={l.active ? 'page' : undefined}>
              <Icon size={20}/>{l.label}
            </Link>
          );
        })}
        <button onClick={() => setProfileOpen(true)} className={tab} style={{ color: profileOpen ? ORANGE : 'rgba(255,255,255,0.75)' }}>
          <span className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black"
            style={{ background: '#d4af37', color: '#0f1f45' }}>{initials}</span>
          Profile
        </button>
        <button onClick={onMenu} className={tab} style={{ color: 'rgba(255,255,255,0.75)' }}>
          <LayoutGrid size={20}/>Menu
        </button>
      </nav>

      {profileOpen && typeof document !== 'undefined' && createPortal(
        <div className="lg:hidden fixed inset-0 z-[110] no-print">
          <div className="absolute inset-0 bg-black/50" onClick={() => setProfileOpen(false)}/>
          <div className="absolute left-0 right-0 bottom-0 rounded-t-2xl p-4 shadow-2xl"
            style={{ background: '#0f1f45', borderTop: '2px solid #d4af37', paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
            <button onClick={() => setProfileOpen(false)} aria-label="Close" className="absolute top-3 right-3 text-white/50 hover:text-white">
              <X size={20}/>
            </button>
            <div className="flex items-center gap-3 mb-4">
              <span className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-black"
                style={{ background: '#d4af37', color: '#0f1f45' }}>{initials}</span>
              <div className="min-w-0">
                <div className="text-white font-semibold truncate">{user?.firstName} {user?.lastName}</div>
                <div className="text-xs text-white/50 capitalize truncate">{(user?.role || '').replace(/_/g, ' ')}</div>
                {user?.email && <div className="text-xs text-white/40 truncate">{user.email}</div>}
              </div>
            </div>
            <div className="space-y-1">
              <Link href="/auth/change-password" onClick={() => setProfileOpen(false)} className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-white/80 hover:bg-white/10">
                <KeyRound size={18}/> Change password
              </Link>
              <button onClick={toggle} className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-white/80 hover:bg-white/10">
                {theme === 'dark' ? <Sun size={18}/> : <Moon size={18}/>} {theme === 'dark' ? 'Light mode' : 'Dark mode'}
              </button>
              <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-red-300 hover:bg-red-500/10">
                <LogOut size={18}/> Sign out
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
