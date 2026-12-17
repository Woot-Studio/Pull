"use client";

import { useEffect, useMemo, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { AppRole } from "@/lib/auth/roles";
import { realtimeSubscriptions } from "@/lib/realtime/subscriptions";
import { createClient } from "@/lib/supabase/browser";

/**
 * Refreshes the server-rendered page when a relevant row changes. The set of
 * streams depends on the role and the current page (lib/realtime/subscriptions).
 */
export function RealtimeRefresh({ role, userId }: { role: AppRole | null; userId: string }) {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const subscriptions = useMemo(() => realtimeSubscriptions(role, pathname, userId), [role, pathname, userId]);
  const key = JSON.stringify(subscriptions);
  const channelSeq = useRef(0);

  useEffect(() => {
    const parsedSubscriptions = JSON.parse(key) as typeof subscriptions;
    if (!parsedSubscriptions.length) return;

    const supabase = createClient();
    channelSeq.current += 1;
    const channel = supabase.channel(`pull-workspace-${userId}-${channelSeq.current}`);
    let cancelled = false;
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    const refresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => router.refresh(), 300);
    };

    for (const subscription of parsedSubscriptions) {
      channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: subscription.table,
          ...(subscription.filter ? { filter: subscription.filter } : {}),
        },
        refresh,
      );
    }

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event: string, session: { access_token: string } | null) => {
        if (!cancelled && session?.access_token) {
          void supabase.realtime.setAuth(session.access_token);
        }
      },
    );

    // Join with the user's token. Realtime checks filtered columns against the
    // joining role, so a join that raced ahead of the session would be refused.
    void supabase.auth.getSession().then(async ({ data }: { data: { session: { access_token: string } | null } }) => {
      if (cancelled) return;
      if (data.session) await supabase.realtime.setAuth(data.session.access_token);
      if (cancelled) return;
      channel.subscribe((status: string, error?: Error) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Realtime subscription failed", status, error?.message);
        }
      });
    });

    return () => {
      cancelled = true;
      if (refreshTimer) clearTimeout(refreshTimer);
      authListener.subscription.unsubscribe();
      void supabase.removeChannel(channel);
    };
  }, [router, key, userId]);

  return null;
}
