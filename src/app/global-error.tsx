'use client';

import { useEffect } from 'react';
import { reportError } from '@/lib/monitoring/error-reporter';

/**
 * Last-resort boundary: replaces the root layout, so it renders its own <html>/<body> and cannot use
 * the app's providers (theme, i18n) — plain inline styles and English text, like app/error.tsx.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportError(error, { boundary: 'app/global-error' });
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 24px',
          textAlign: 'center',
          fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
          background: '#0b1120',
          color: '#e2e8f0',
        }}
      >
        <h1 style={{ fontSize: 28, fontWeight: 600, margin: 0 }}>Something went wrong</h1>
        <p style={{ marginTop: 12, maxWidth: 420, fontSize: 14, lineHeight: 1.6, color: '#94a3b8' }}>
          The application hit an unexpected error. Please try again.
          {error.digest ? ` (Reference: ${error.digest})` : null}
        </p>
        <button
          type="button"
          onClick={reset}
          style={{
            marginTop: 24,
            padding: '10px 18px',
            borderRadius: 8,
            border: 'none',
            background: '#14b8a6',
            color: '#04201d',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
