// Makes the app installable: it opens from the home screen with no browser bar.
export default function manifest() {
  return {
    name: 'VoiceOPD',
    short_name: 'VoiceOPD',
    start_url: '/patients',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#0f766e',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
