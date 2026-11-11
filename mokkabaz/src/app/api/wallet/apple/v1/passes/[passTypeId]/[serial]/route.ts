import { appleWalletConfig, authorizeDevice, buildPass, loadWalletCard } from "@/lib/wallet/apple";

type Ctx = { params: Promise<{ passTypeId: string; serial: string }> };

/** Apple: aktuelle Version des Passes ausliefern. */
export async function GET(request: Request, { params }: Ctx) {
  const { passTypeId, serial } = await params;
  if (passTypeId !== appleWalletConfig().passTypeId) return new Response(null, { status: 404 });
  if (!(await authorizeDevice(request, serial))) return new Response(null, { status: 401 });
  const card = await loadWalletCard({ cardId: serial });
  if (!card) return new Response(null, { status: 404 });
  const modified = new Date(card.updatedAt);
  const since = request.headers.get("if-modified-since");
  if (since && Math.floor(modified.getTime() / 1000) <= Math.floor(new Date(since).getTime() / 1000)) {
    return new Response(null, { status: 304 });
  }
  return new Response(new Uint8Array(buildPass(card)), {
    headers: {
      "Content-Type": "application/vnd.apple.pkpass",
      "Last-Modified": modified.toUTCString(),
      "Cache-Control": "no-store",
    },
  });
}
