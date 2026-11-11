import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { appleWalletConfig, authorizeDevice } from "@/lib/wallet/apple";

type Ctx = { params: Promise<{ deviceId: string; passTypeId: string; serial: string }> };

const Body = z.object({ pushToken: z.string().regex(/^[0-9a-fA-F]{32,200}$/) });

/** Apple: Gerät für Updates dieses Passes registrieren. */
export async function POST(request: Request, { params }: Ctx) {
  const { deviceId, passTypeId, serial } = await params;
  if (passTypeId !== appleWalletConfig().passTypeId || deviceId.length > 128) return new Response(null, { status: 404 });
  if (!(await authorizeDevice(request, serial))) return new Response(null, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("wallet_registrations")
    .select("card_id")
    .match({ device_library_id: deviceId, pass_type_id: passTypeId, card_id: serial })
    .maybeSingle();
  await admin.from("wallet_registrations").upsert(
    { device_library_id: deviceId, pass_type_id: passTypeId, card_id: serial, push_token: parsed.data.pushToken, updated_at: new Date().toISOString() },
    { onConflict: "device_library_id,pass_type_id,card_id" },
  );
  return new Response(null, { status: existing ? 200 : 201 });
}

/** Apple: Pass wurde vom Gerät entfernt. */
export async function DELETE(request: Request, { params }: Ctx) {
  const { deviceId, passTypeId, serial } = await params;
  if (!(await authorizeDevice(request, serial))) return new Response(null, { status: 401 });
  await createAdminClient()
    .from("wallet_registrations")
    .delete()
    .match({ device_library_id: deviceId, pass_type_id: passTypeId, card_id: serial });
  return new Response(null, { status: 200 });
}
