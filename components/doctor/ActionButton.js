'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, ErrorText } from '@/components/ui';
import { api } from '@/lib/client/api';

// One-click POST action that refreshes the server-rendered page afterwards.
export default function ActionButton({ url, children, variant = 'secondary' }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run() {
    setBusy(true);
    setError('');
    try {
      await api(url);
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <span className="inline-flex flex-col gap-1">
      <Button variant={variant} className="px-3 py-1 text-sm" onClick={run} disabled={busy}>
        {children}
      </Button>
      <ErrorText>{error}</ErrorText>
    </span>
  );
}
