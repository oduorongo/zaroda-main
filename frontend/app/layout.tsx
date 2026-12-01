// ============================================================
// app/layout.tsx  — Root layout
// ============================================================
import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import '@/styles/globals.css';
import { Toaster } from 'react-hot-toast';
import InstallPrompt from '@/components/install-prompt';
import PoweredByRibbon from '@/components/powered-by-ribbon';
import { WebAnalytics } from '@/components/web-analytics';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://zarodaschool.com'),
  title:       { default: 'ZARODA School – School Management System for Kenyan Schools', template: '%s | ZARODA School' },
  description: 'ZARODA School is a CBC/CBE school management system for Kenya: marks, report cards, fees, M-Pesa, timetables, AI professional records and parent communication.',
  openGraph:   { siteName: 'ZARODA School', type: 'website', url: 'https://zarodaschool.com' },
  manifest:    '/manifest.json',
  icons:       { icon: '/favicon.ico', apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'ZARODA SCHOOL' },
};

export const viewport: Viewport = {
  themeColor: '#1a2e5a',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Set the theme class before paint to avoid a flash of the wrong theme.
  // The teacher sign-up link (/onboard/...) always opens in light mode; it has no theme switch.
  const noFlash = `(function(){if(location.pathname.indexOf('/onboard/')===0){document.documentElement.classList.remove('dark');return;}try{var s=localStorage.getItem('zaroda-theme');var t='dark';if(s){t=(JSON.parse(s).state||{}).theme||'dark';}if(t==='dark')document.documentElement.classList.add('dark');}catch(e){document.documentElement.classList.add('dark');}})();`;
  return (
    <html lang="en" className={`${inter.className} dark`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFlash }} />
      </head>
      <body>
        <div className="zs-frame">
          <div id="zs-screen" className="zs-screen">{children}</div>
          <PoweredByRibbon />
        </div>
        <InstallPrompt />
        <WebAnalytics tokens={process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN} />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: { borderRadius: '12px', fontSize: '13px', fontWeight: '500' },
            success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } },
            error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
      </body>
    </html>
  );
}
