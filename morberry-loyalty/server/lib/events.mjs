/** Server-Sent Events hub: pushes confirmed card changes to the customer's open card page. */
export function createEvents({ maxPerCard = 5 } = {}) {
  const subs = new Map(); // cardId -> Set<res>

  const heartbeat = setInterval(() => {
    for (const set of subs.values()) for (const res of set) res.write(': ping\n\n');
  }, 25_000);
  heartbeat.unref();

  function subscribe(cardId, req, res, initial) {
    let set = subs.get(cardId);
    if (!set) subs.set(cardId, (set = new Set()));
    if (set.size >= maxPerCard) {
      const oldest = set.values().next().value;
      oldest.end();
      set.delete(oldest);
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      'X-Content-Type-Options': 'nosniff',
    });
    res.write('retry: 5000\n\n');
    if (initial) res.write(`event: card\ndata: ${JSON.stringify(initial)}\n\n`);
    set.add(res);
    const cleanup = () => {
      set.delete(res);
      if (set.size === 0) subs.delete(cardId);
    };
    req.on('close', cleanup);
    res.on('close', cleanup);
  }

  function publish(cardId, event, data) {
    const set = subs.get(cardId);
    if (!set) return 0;
    const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const res of set) res.write(msg);
    return set.size;
  }

  function disconnect(cardId) {
    const set = subs.get(cardId);
    if (!set) return;
    for (const res of set) res.end();
    subs.delete(cardId);
  }

  function closeAll() {
    clearInterval(heartbeat);
    for (const set of subs.values()) for (const res of set) res.end();
    subs.clear();
  }

  return { subscribe, publish, disconnect, closeAll };
}
