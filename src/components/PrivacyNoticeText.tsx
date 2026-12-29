import React from 'react';
import { DPO_EMAIL, PRIVACY_NOTICE, UNIVERSITY_PRIVACY_URL } from '../data/privacyNotice';

// The notice itself, the same on the consent step and at /privacy.
const link = 'font-medium text-accent underline underline-offset-2 hover:text-accent-hover';

export default function PrivacyNoticeText() {
  return (
    <div className="space-y-6 text-sm leading-relaxed text-ink-muted">
      {PRIVACY_NOTICE.map(s => (
        <section key={s.title}>
          <h2 className="font-semibold text-ink">{s.title}</h2>
          {/* "Your rights" introduces its list; elsewhere the text follows it. */}
          {s.text?.endsWith(':') && <p className="mt-1.5">{s.text}</p>}
          {s.points && (
            <ul className="mt-1.5 list-disc space-y-1 pl-5 marker:text-ink-subtle">
              {s.points.map(p => <li key={p}>{p}</li>)}
            </ul>
          )}
          {s.text && !s.text.endsWith(':') && <p className="mt-1.5">{s.text}</p>}
        </section>
      ))}
      <section>
        <h2 className="font-semibold text-ink">Questions or requests</h2>
        <p className="mt-1.5">
          Email the University’s Data Protection Officer at{' '}
          <a href={`mailto:${DPO_EMAIL}`} className={link}>{DPO_EMAIL}</a>, or read the{' '}
          <a href={UNIVERSITY_PRIVACY_URL} target="_blank" rel="noopener noreferrer" className={link}>DLSU-D privacy policy<span className="sr-only"> (opens in a new tab)</span></a>.
        </p>
      </section>
    </div>
  );
}
