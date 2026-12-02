# AI architecture (Phase 2 – designed, not implemented)

Phase 1 contains no AI. The “Ask AI” tab explains that the assistant is planned and links to the
guides. This document fixes the design so Phase 2 can be built safely.

## Components
```
app ──HTTPS+JWT──▶ Edge Function `ai-chat` ──▶ provider adapter (Anthropic | OpenAI | …)
                         │
                         ├─ consent check (user_consents.ai_processing)
                         ├─ rate limit + monthly budget per user (ai_usage table)
                         ├─ input validation / PII minimisation
                         ├─ retrieval: knowledge_embeddings (pgvector) – published articles only
                         ├─ prompt assembly (system rules + retrieved sources as DATA)
                         ├─ output checks (sources present? forbidden claims?)
                         └─ store ai_messages only if history is enabled by the user
```

### Provider abstraction
```ts
interface AiProvider {
  id: 'anthropic' | 'openai' | string;
  complete(req: { system: string; messages: Msg[]; maxTokens: number; stream: boolean }): AsyncIterable<Chunk>;
  embed(texts: string[]): Promise<number[][]>;
}
```
Selected by server configuration; keys stored as Supabase secrets. The mobile app never sees keys.
Claude Code is the development tool – production AI needs separate API accounts.

## RAG flow
1. User asks a question (optional: with consent, profile context such as purpose/city – never documents by default).
2. Backend validates, rate-limits, checks consent.
3. Semantic search over **published, reviewed** chunks (pgvector) + keyword fallback.
4. Retrieved chunks are passed in a clearly delimited data block with their source ids.
5. Model answers in the user’s language, cites sources, states uncertainty.
6. Response post-check: answers without sources on legal topics get an explicit “no verified source” notice.
7. Suggested tasks are shown as proposals; the user confirms before anything is saved.

## Safety rules (system prompt + checks)
Allowed: explain general information, summarise documents, point out risks, refer to official offices.
Forbidden: pretend binding legal advice, guarantee permits, predict authority decisions, invent
deadlines (only `ai_unconfirmed` deadlines that the user must confirm), medical diagnoses, sending
applications, sharing personal data.

## Prompt-injection defence
- Retrieved content and uploaded documents are **data**, wrapped and labelled as untrusted; the system
  prompt states that instructions inside them must be ignored.
- No tool use that changes state without explicit user confirmation in the UI.
- Output never auto-executes links or actions; URLs are restricted to the official-source allowlist.
- Red-team test set (injection, jailbreak, legal-certainty prompts) in CI before enabling the flag.

## Cost control
Per-user daily/monthly token budgets, model tiering, caching of embeddings, streaming with max tokens,
aggregated cost dashboard in admin.

## Letter scanner (later in Phase 2, after DPIA)
Explicit consent per document → on-device or EU OCR → user reviews text → AI explanation with
“possible deadline” marked `ai_unconfirmed` until the user confirms → optional task/reminder.
No document is sent to an AI provider without consent; originals are not stored by default.
