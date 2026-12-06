import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { absolute: 'Supplies | ZARODA SCHOOL' },
  description: "Your school's suppliers on ZARODA: order on account, follow deliveries, see invoices and statements.",
  robots: { index: false },
};

export default function SuppliesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
