'use client';

import { useRouter } from 'next/navigation';
import { api } from '@/lib/client/api';
import { t } from '@/lib/i18n';

export default function LogoutButton() {
  const router = useRouter();
  async function logout() {
    await api('/api/auth/login', { method: 'DELETE' });
    router.push('/login');
    router.refresh();
  }
  return (
    <button type="button" onClick={logout} className="text-slate-600 hover:text-slate-900">
      {t('en', 'nav.logout')}
    </button>
  );
}
