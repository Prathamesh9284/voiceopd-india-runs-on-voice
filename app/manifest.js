// Makes the app installable: it opens from the home screen with no browser bar.
// Chrome needs 192 and 512 px PNG icons; the maskable one fills Android's adaptive icon shapes.
export default function manifest() {
  return {
    id: '/',
    name: 'VoiceOPD',
    short_name: 'VoiceOPD',
    description: 'Doctor-approved voice explanations for patients',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    background_color: '#FAFAF7',
    theme_color: '#0D7D6B',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  };
}
