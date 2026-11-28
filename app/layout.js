import './globals.css';

export const metadata = { title: 'VoiceOPD', description: 'Doctor-approved voice explanations for patients' };
export const viewport = { themeColor: '#0f766e', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
