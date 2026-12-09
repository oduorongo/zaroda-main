import type { Metadata } from 'next';

const title = 'ZARODA SCHOOL';
const description = 'Every ZARODA school app in one place: ZARODA School (school management), Sports (games and championships), Supplies (ordering from school suppliers) and Books (school accounts).';

/** What a shared link to /apps shows on WhatsApp, Facebook and X: the title, a line and the picture. */
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: '/apps' },
  openGraph: { type: 'website', siteName: 'ZARODA', title, description, url: '/apps', images: [{ url: '/apps-share-2.jpg', width: 1200, height: 630, alt: 'ZARODA SCHOOL: School, Sports and Books' }] },
  twitter: { card: 'summary_large_image', title, description, images: ['/apps-share-2.jpg'] },
};

export default function AppsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
