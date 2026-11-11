/**
 * Builds signed Apple Wallet passes (.pkpass):
 *   pass.json + images → manifest.json (SHA-1 per file) → signature (detached PKCS#7, signed with the
 *   Pass Type ID certificate, Apple WWDR intermediate included) → ZIP.
 */
import { createHash } from 'node:crypto';
import forge from 'node-forge';
import { zip } from './zip.mjs';

export function loadSigner({ certPem, keyPem, keyPassphrase, wwdrPem }) {
  const cert = forge.pki.certificateFromPem(certPem);
  const key = keyPassphrase ? forge.pki.decryptRsaPrivateKey(keyPem, keyPassphrase) : forge.pki.privateKeyFromPem(keyPem);
  if (!key) throw new Error('Wallet: private key could not be read (wrong passphrase?)');
  const wwdr = forge.pki.certificateFromPem(wwdrPem);
  return { cert, key, wwdr, notAfter: cert.validity.notAfter, subject: cert.subject.getField('UID')?.value ?? null };
}

export function signManifest(signer, manifest) {
  const p7 = forge.pkcs7.createSignedData();
  p7.content = forge.util.createBuffer(manifest.toString('binary'));
  p7.addCertificate(signer.cert);
  p7.addCertificate(signer.wwdr);
  p7.addSigner({
    key: signer.key,
    certificate: signer.cert,
    digestAlgorithm: forge.pki.oids.sha256,
    authenticatedAttributes: [
      { type: forge.pki.oids.contentType, value: forge.pki.oids.data },
      { type: forge.pki.oids.messageDigest },
      { type: forge.pki.oids.signingTime, value: new Date() },
    ],
  });
  p7.sign({ detached: true });
  return Buffer.from(forge.asn1.toDer(p7.toAsn1()).getBytes(), 'binary');
}

/**
 * @param {{ passJson: object, images: Record<string, Buffer>, signer: ReturnType<typeof loadSigner> }} p
 */
export function buildPkpass({ passJson, images, signer }) {
  const files = { 'pass.json': Buffer.from(JSON.stringify(passJson), 'utf8'), ...images };
  const manifest = {};
  for (const [name, data] of Object.entries(files)) manifest[name] = createHash('sha1').update(data).digest('hex');
  const manifestBuf = Buffer.from(JSON.stringify(manifest), 'utf8');
  const signature = signManifest(signer, manifestBuf);
  return zip([
    ...Object.entries(files).map(([name, data]) => ({ name, data })),
    { name: 'manifest.json', data: manifestBuf },
    { name: 'signature', data: signature },
  ]);
}
