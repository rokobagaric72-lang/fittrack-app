import { z } from "zod";
import { assertRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { assertSameOrigin, fail, handleRouteError, json } from "@/lib/http";

const Body = z.object({ ids: z.array(z.uuid()).max(50) });

export async function POST(request: Request) {
  try {
    await assertSameOrigin(request);
    const session = await assertRole(["customer", "staff", "admin"]);
    const parsed = Body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail("invalid_request", "Ungültige Anfrage.");
    const supabase = await createClient();
    // RLS + Spaltenrecht: nur read_at eigener Benachrichtigungen
    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .in("id", parsed.data.ids)
      .eq("user_id", session.userId);
    return json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
