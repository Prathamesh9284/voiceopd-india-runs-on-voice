import { Geist } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';

const geist = Geist({ subsets: ['latin'] });

export const metadata = {
  title: 'VoiceOPD',
  description: 'Doctor-approved voice explanations for patients',
  icons: { icon: '/icon.svg', apple: '/icon-192.png' },
  appleWebApp: { capable: true, title: 'VoiceOPD', statusBarStyle: 'default' },
};
export const viewport = { themeColor: '#16a34a', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${geist.className} min-h-dvh bg-muted/40 antialiased`}>
        {children}
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
