import { useState, type FormEvent } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { errorMessage } from '../lib/errors';
import { Alert, Button, Field } from './ui';

export function Login({ title, subtitle, onLogin }: { title: string; subtitle: string; onLogin: (u: string, p: string) => Promise<unknown> }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onLogin(username.trim().toLowerCase(), password);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="app-bg flex min-h-[100svh] items-center justify-center px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-[380px]">
        <div className="text-center">
          <BrandLogo />
          <h1 className="mt-6 font-display text-[28px] font-bold text-plum-900">{title}</h1>
          <p className="mt-1.5 text-[14.5px] text-plum-700/70">{subtitle}</p>
        </div>
        <div className="mt-8 space-y-4 rounded-panel bg-white/90 p-5 shadow-soft ring-1 ring-plum-900/[0.06]">
          <Field label="Benutzername" autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} required />
          <Field label="Passwort" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <Alert>{error}</Alert>}
          <Button type="submit" variant="dark" size="lg" block loading={busy}>
            Anmelden
          </Button>
        </div>
        <p className="mt-5 text-center text-[12.5px] text-plum-700/55">Zugang nur für das Morberry Team. Zugänge vergibt ein Admin.</p>
      </form>
    </div>
  );
}
