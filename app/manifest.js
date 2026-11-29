// Makes the app installable: it opens from the home screen with no browser bar.
// Chrome needs 192 and 512 px PNG icons; the maskable one fills Android's adaptive icon shapes.
export default function manifest() {
  return {
    id: '/',
    name: 'VoiceOPD',
    short_name: 'VoiceOPD',
    description: 'Doctor-approved voice explanations for patients',
    start_url: '/patients',
    scope: '/',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#16a34a',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  };
}
