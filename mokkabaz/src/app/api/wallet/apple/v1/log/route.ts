/** Apple: Fehlermeldungen von Geräten (nur Server-Log, max. 20 Einträge). */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const logs: unknown[] = Array.isArray(body?.logs) ? body.logs.slice(0, 20) : [];
  for (const l of logs) console.warn("[wallet:apple]", String(l).slice(0, 500));
  return new Response(null, { status: 200 });
}
