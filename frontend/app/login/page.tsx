'use client';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveToken } from '@/lib/storage';

export default function LoginPage(): JSX.Element {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault();
    const trimmed = token.trim();
    if (!trimmed) {
      setError('Token is required');
      return;
    }
    saveToken(trimmed);
    router.replace('/');
  };

  return (
    <main
      style={{
        maxWidth: 420,
        margin: '4rem auto',
        padding: '2rem',
        background: '#fff',
        borderRadius: 10,
        boxShadow: '0 1px 3px rgba(0,0,0,.08)',
      }}
    >
      <h1 style={{ marginTop: 0 }}>Operator login</h1>
      <p style={{ color: '#6b7280', fontSize: 14, marginTop: 0 }}>
        Paste your API token to sign in.
      </p>
      <form onSubmit={handleSubmit}>
        <label style={{ display: 'block', marginBottom: '.75rem', fontSize: 13, fontWeight: 500 }}>
          API token
          <input
            data-testid="login-token-input"
            type="text"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            style={{
              display: 'block',
              width: '100%',
              boxSizing: 'border-box',
              marginTop: '.25rem',
              padding: '.5rem .6rem',
              border: '1px solid #d1d5db',
              borderRadius: 6,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: 13,
            }}
          />
        </label>
        <button
          data-testid="login-submit"
          type="submit"
          style={{
            padding: '.5rem 1rem',
            background: '#2563eb',
            color: '#fff',
            border: 0,
            borderRadius: 6,
            cursor: 'pointer',
          }}
        >
          Login
        </button>
        {error && (
          <div
            data-testid="login-error"
            role="alert"
            style={{ marginTop: '1rem', color: '#b91c1c', fontSize: 13 }}
          >
            {error}
          </div>
        )}
      </form>
    </main>
  );
}
