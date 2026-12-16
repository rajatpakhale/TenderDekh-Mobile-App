import type { Metadata, Viewport } from 'next';
import { Providers } from '@/components/Providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'TenderDekho — Maharashtra government tender discovery',
  description: 'Discover relevant government tenders across Maharashtra, track deadlines and manage your bid pipeline.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#1B60E0' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="min-h-dvh font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
