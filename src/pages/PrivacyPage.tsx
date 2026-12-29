import React, { useEffect } from 'react';
import logo from '../assets/logo.png';
import PrivacyNoticeText from '../components/PrivacyNoticeText';
import { PRIVACY_NOTICE_DATE } from '../data/privacyNotice';

// /privacy: the data privacy notice, readable by anyone, signed in or not.
// Its own address (main.tsx), so it can be linked and opened in a new tab.
export default function PrivacyPage() {
  useEffect(() => {
    const before = document.title;
    document.title = 'Privacy Policy | AniSkolar';
    return () => { document.title = before; };
  }, []);

  return (
    <div data-admin className="min-h-dvh bg-canvas text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
          <a href="/" className="flex items-center gap-2.5 rounded-control focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
            <img src={logo} alt="" className="size-8 object-contain" />
            <span className="font-display text-base font-bold text-brand-green">AniSkolar</span>
          </a>
          <a href="/" className="text-sm font-medium text-ink-muted hover:text-ink">Go to AniSkolar</a>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Privacy Policy</h1>
        <p className="mt-2 text-sm text-ink-subtle">How AniSkolar, DLSU-D’s scholarship portal, handles your personal information. Updated {PRIVACY_NOTICE_DATE}.</p>
        <div className="mt-6 rounded-xl border border-line bg-surface px-5 py-6 shadow-card sm:px-7">
          <PrivacyNoticeText />
        </div>
      </main>
    </div>
  );
}
