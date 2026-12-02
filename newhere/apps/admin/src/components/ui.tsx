'use client';
import type { ButtonHTMLAttributes, InputHTMLAttributes, PropsWithChildren, ReactNode, TextareaHTMLAttributes } from 'react';

/** Small set of accessible primitives in the style of shadcn/ui, styled with design tokens. */
export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }) {
  const styles = {
    primary: 'bg-brand text-white hover:bg-brand-dark',
    secondary: 'bg-surface text-ink border border-line hover:bg-bg',
    danger: 'bg-danger-bg text-danger hover:brightness-95',
  }[variant];
  return (
    <button
      className={`inline-flex min-h-10 items-center justify-center rounded-full px-5 text-sm font-semibold disabled:opacity-50 ${styles} ${className}`}
      {...props}
    />
  );
}

export function Card({ children, className = '' }: PropsWithChildren<{ className?: string }>) {
  return <section className={`rounded-3xl border border-line bg-surface p-6 ${className}`}>{children}</section>;
}

export function Field({ label, children, hint }: PropsWithChildren<{ label: string; hint?: string }>) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className="min-h-10 rounded-lg border border-line bg-surface px-3 text-sm" {...props} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className="min-h-24 rounded-lg border border-line bg-surface p-3 font-mono text-xs" {...props} />;
}

const STATUS_STYLE: Record<string, string> = {
  draft: 'bg-bg text-muted border border-line',
  pending_review: 'bg-warn-bg text-warn',
  published: 'bg-ok-bg text-ok',
  needs_update: 'bg-danger-bg text-danger',
  archived: 'bg-bg text-muted',
  new: 'bg-warn-bg text-warn',
  in_progress: 'bg-bg text-ink border border-line',
  resolved: 'bg-ok-bg text-ok',
  dismissed: 'bg-bg text-muted',
};

/** Status chip: text label + colour (never colour alone). */
export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[status] ?? 'bg-bg'}`}>
      {status.replace('_', ' ')}
    </span>
  );
}

export function Alert({ tone = 'info', children }: { tone?: 'info' | 'error' | 'success'; children: ReactNode }) {
  const style = {
    info: 'bg-bg border-line text-ink',
    error: 'bg-danger-bg border-danger text-danger',
    success: 'bg-ok-bg border-ok text-ok',
  }[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-lg border p-3 text-sm ${style}`}>
      {children}
    </div>
  );
}

export function PageTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex items-center justify-between gap-4">
      <h1 className="text-2xl font-bold tracking-tight">{children}</h1>
      {action}
    </div>
  );
}
