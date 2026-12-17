import { createClient } from "@/lib/supabase/server";

const noStore = { "Cache-Control": "no-store" };

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ ok: false }, { status: 401, headers: noStore });
  }

  const { error } = await supabase.rpc("touch_current_user_presence");

  if (error) {
    return Response.json({ ok: false }, { status: 503, headers: noStore });
  }

  return Response.json({ ok: true }, { headers: noStore });
}
