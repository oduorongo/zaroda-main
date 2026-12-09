// app/page.tsx — Homepage route: SEO metadata + structured data around the client HomePage
import type { Metadata } from 'next';
import { Playfair_Display } from 'next/font/google';
import HomePage from '@/components/home-page';

export const metadata: Metadata = { alternates: { canonical: '/' } };

const serif = Playfair_Display({ subsets: ['latin'], display: 'swap', variable: '--font-serif' });

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'ZARODA School',
  alternateName: ['ZARODA School Management System', 'ZARODA SMS', 'Zaroda School'],
  url: 'https://zarodaschool.com',
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Web',
  publisher: {
    '@type': 'Organization',
    name: 'ZARODA Solutions',
    telephone: '+254724282065',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Ongo Place, Uriri Center',
      addressRegion: 'Migori County',
      addressCountry: 'KE',
    },
  },
};

export default function Page() {
  return (
    <div className={serif.variable}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <HomePage />
    </div>
  );
}
