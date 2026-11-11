/**
 * Apple Push Notification service client for Wallet pass updates.
 * Wallet pushes are empty ({}) and authenticated with the Pass Type ID certificate (TLS client cert);
 * the device then asks our web service which passes changed and downloads them.
 */
import http2 from 'node:http2';

export function createApnsSender({ certPem, keyPem, keyPassphrase, topic, host = 'https://api.push.apple.com', log = console }) {
  let session = null;

  function connect() {
    if (session && !session.closed && !session.destroyed) return session;
    session = http2.connect(host, { cert: certPem, key: keyPem, passphrase: keyPassphrase });
    session.on('error', (err) => log.warn?.(`APNs connection error: ${err.message}`));
    session.on('goaway', () => session?.close());
    session.unref?.();
    return session;
  }

  /** @returns {Promise<{ status: number, reason?: string }>} */
  function send(pushToken) {
    return new Promise((resolve) => {
      let req;
      try {
        req = connect().request({
          ':method': 'POST',
          ':path': `/3/device/${pushToken}`,
          'apns-topic': topic,
          'content-type': 'application/json',
        });
      } catch (err) {
        resolve({ status: 0, reason: err.message });
        return;
      }
      let status = 0;
      let body = '';
      req.setEncoding('utf8');
      req.setTimeout(10_000, () => req.close(http2.constants.NGHTTP2_CANCEL));
      req.on('response', (h) => (status = Number(h[':status'])));
      req.on('data', (d) => (body += d));
      req.on('end', () => {
        let reason;
        try {
          reason = body ? JSON.parse(body).reason : undefined;
        } catch {
          reason = body || undefined;
        }
        resolve({ status, reason });
      });
      req.on('error', (err) => resolve({ status: 0, reason: err.message }));
      req.end('{}');
    });
  }

  function close() {
    session?.close();
  }

  return { send, close };
}
