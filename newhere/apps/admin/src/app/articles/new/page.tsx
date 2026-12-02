'use client';
import { ARTICLE_CATEGORIES } from '@newhere/domain';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Alert, Button, Card, Field, Input, PageTitle } from '@/components/ui';
import { supabase } from '@/lib/supabase';

export default function NewArticle() {
  const router = useRouter();
  const [id, setId] = useState('');
  const [kind, setKind] = useState<'article' | 'authority_guide'>('article');
  const [category, setCategory] = useState<string>('everyday');
  const [germanTerm, setGermanTerm] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const { error: err } = await supabase
      .from('knowledge_articles')
      .insert({ id, slug: id, kind, category, german_term: germanTerm || null, status: 'draft' });
    if (err) setError(err.message);
    else router.push(`/articles/${id}`);
  };

  return (
    <>
      <PageTitle>New article</PageTitle>
      <Card className="max-w-lg">
        <form onSubmit={submit} className="flex flex-col gap-3">
          <Field label="ID / slug" hint="lowercase letters, digits and dashes">
            <Input required pattern="[a-z0-9-]{2,80}" value={id} onChange={(e) => setId(e.target.value)} />
          </Field>
          <Field label="Type">
            <select
              className="min-h-10 rounded-lg border border-line px-3"
              value={kind}
              onChange={(e) => setKind(e.target.value as typeof kind)}
            >
              <option value="article">Article</option>
              <option value="authority_guide">Authority guide</option>
            </select>
          </Field>
          <Field label="Category">
            <select className="min-h-10 rounded-lg border border-line px-3" value={category} onChange={(e) => setCategory(e.target.value)}>
              {ARTICLE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field label="German term (optional)">
            <Input value={germanTerm} onChange={(e) => setGermanTerm(e.target.value)} />
          </Field>
          {error ? <Alert tone="error">{error}</Alert> : null}
          <Button type="submit">Create draft</Button>
        </form>
      </Card>
    </>
  );
}
