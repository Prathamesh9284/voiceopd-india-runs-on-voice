import { Fraunces, Geist, Noto_Sans_Devanagari } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-display', display: 'swap', weight: ['400', '500', '600'] });
const devanagari = Noto_Sans_Devanagari({ subsets: ['devanagari'], variable: '--font-deva', display: 'swap' });

export const metadata = {
  title: 'VoiceOPD',
  description: 'Doctor-approved voice explanations for patients',
  icons: { icon: '/icon.svg', apple: '/icon-192.png' },
  appleWebApp: { capable: true, title: 'VoiceOPD', statusBarStyle: 'default' },
};
// Teal to match the redesigned palette (--primary #0D7D6B).
export const viewport = { themeColor: '#0D7D6B', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${geist.variable} ${fraunces.variable} ${devanagari.variable} font-sans min-h-dvh bg-background text-foreground antialiased`}>
        {children}
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
