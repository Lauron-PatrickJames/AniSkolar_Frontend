import React, { useState } from 'react';
import { useAuth, useUser } from '@clerk/react';
import { ArrowRight, LogOut } from 'lucide-react';
import { StudentProfile } from '../types';
import logo from '../assets/logo.png';
import PrivacyNoticeText from '../components/PrivacyNoticeText';
import { PRIVACY_NOTICE_VERSION } from '../data/privacyNotice';
import { Alert, Button, Checkbox } from './admin/AdminUI';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

// The Data Privacy Act notice, agreed to before anything else: by a new
// student before the profile form, and by an existing one who hasn't agreed
// to the current version yet.
//
// `existing`: the agreement is saved right away. A new student has no record
// to save it on, so it's sent with their profile (CompleteProfilePage).
interface PrivacyConsentPageProps {
  existing: boolean;
  onAgreed: (student?: StudentProfile) => void;
  onLogout: () => void;
}

export default function PrivacyConsentPage({ existing, onAgreed, onLogout }: PrivacyConsentPageProps) {
  const { getToken } = useAuth();
  const { user } = useUser();
  const [agreed, setAgreed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) { setError('Tick the box to agree before continuing.'); return; }
    if (!existing) { onAgreed(); return; }
    setSaving(true);
    setError('');
    try {
      const token = await getToken();
      const res = await fetch(`${API_BASE_URL}/api/students/me/privacy-consent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ version: PRIVACY_NOTICE_VERSION }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) { onAgreed(data.student); return; }
      setError(data.error || 'Your agreement couldn’t be saved. Please try again.');
    } catch {
      setError('Couldn’t reach the server. Check your connection and try again.');
    }
    setSaving(false);
  };

  return (
    <div data-admin className="min-h-dvh bg-canvas text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="" className="size-8 object-contain" />
            <span className="font-display text-base font-bold text-brand-green">AniSkolar</span>
          </div>
          <div className="flex min-w-0 items-center gap-3">
            <span className="hidden max-w-[16rem] truncate text-sm text-ink-muted sm:block">{user?.primaryEmailAddress?.emailAddress}</span>
            <Button variant="ghost" size="sm" icon={LogOut} onClick={onLogout}>Sign out</Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="font-display text-2xl font-bold tracking-tight text-balance sm:text-3xl">Your data privacy</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-pretty text-ink-muted">
          Before you {existing ? 'continue' : 'start'}, please read how AniSkolar uses your personal information. You need to agree to use the portal.
        </p>

        <form onSubmit={submit} noValidate className="mt-6 overflow-hidden rounded-xl border border-line bg-surface shadow-card">
          <div className="px-5 py-6 sm:px-7">
            <PrivacyNoticeText />
          </div>
          <div className="space-y-4 border-t border-line px-5 py-5 sm:px-7">
            {error && <Alert tone="danger">{error}</Alert>}
            <Checkbox
              checked={agreed}
              onChange={v => { setAgreed(v); setError(''); }}
              disabled={saving}
              label="I have read this notice, and I agree to the collection and use of my personal information as described."
            />
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-ink-subtle">You can read this again any time from the Privacy Policy link.</p>
              <Button type="submit" variant="primary" loading={saving} iconRight={ArrowRight}>Agree and continue</Button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
