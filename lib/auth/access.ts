import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

import {
  dashboardPathForRole,
  isRoleAllowed,
  resolveUserRole,
  type AppRole,
} from "@/lib/auth/roles";

export type AccountStatus = "active" | "suspended";

type ProfileAccessRow = {
  account_status: string | null;
  business_name: string | null;
  delivery_area: string | null;
  display_name: string | null;
  headline: string | null;
  kyc_status: string | null;
  phone: string | null;
  role: string | null;
  verification_level: number | null;
  whatsapp_verified_at: string | null;
};

export type CurrentProfileSummary = {
  businessName: string | null;
  deliveryArea: string | null;
  displayName: string | null;
  headline: string | null;
  kycStatus: string;
  phone: string | null;
  verificationLevel: number;
  whatsappVerifiedAt: string | null;
};

export type CurrentAccess = {
  accountStatus: AccountStatus;
  profile: CurrentProfileSummary | null;
  role: AppRole | null;
  user: User;
};

function parseAccountStatus(value: unknown): AccountStatus {
  return value === "suspended" ? "suspended" : "active";
}

function optionalText(value: string | null | undefined) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export const getCurrentAccess = cache(async (): Promise<CurrentAccess | null> => {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const profileResult = await supabase
    .from("profiles")
    .select(
      "role, account_status, verification_level, whatsapp_verified_at, kyc_status, display_name, business_name, headline, delivery_area, phone",
    )
    .eq("id", user.id)
    .maybeSingle<ProfileAccessRow>();

  if (profileResult.error) {
    throw new Error("Profil akses belum dapat diverifikasi.");
  }

  const profile = profileResult.data;

  return {
    accountStatus: parseAccountStatus(profile?.account_status),
    profile: profile
      ? {
          businessName: optionalText(profile.business_name),
          deliveryArea: optionalText(profile.delivery_area),
          displayName: optionalText(profile.display_name),
          headline: optionalText(profile.headline),
          kycStatus: optionalText(profile.kyc_status) ?? "not_submitted",
          phone: optionalText(profile.phone),
          verificationLevel: Number.isFinite(Number(profile.verification_level))
            ? Number(profile.verification_level)
            : 0,
          whatsappVerifiedAt: optionalText(profile.whatsapp_verified_at),
        }
      : null,
    role: resolveUserRole({
      appMetadataRole: user.app_metadata?.role,
      hasProfile: Boolean(profile),
      profileRole: profile?.role,
      userMetadataRole: user.user_metadata?.role,
    }),
    user,
  };
});

export async function requireUser() {
  const access = await getCurrentAccess();

  if (!access) {
    redirect("/");
  }

  if (access.accountStatus === "suspended") {
    redirect("/account-suspended");
  }

  return access;
}

export async function requireRole(allowed: AppRole | readonly AppRole[]) {
  const allowedRoles = typeof allowed === "string" ? [allowed] : allowed;
  const access = await requireUser();

  if (!access.role) {
    redirect("/onboarding");
  }

  if (!isRoleAllowed(access.role, allowedRoles)) {
    const [requiredRole] = allowedRoles;

    if (requiredRole) {
      const supabase = await createClient();
      await supabase.rpc("record_access_denied", {
        required_role: requiredRole,
      });
    }

    redirect(dashboardPathForRole(access.role));
  }

  return { ...access, role: access.role };
}

export async function redirectToRoleDashboard(): Promise<never> {
  const access = await requireUser();

  if (!access.role) {
    redirect("/onboarding");
  }

  redirect(dashboardPathForRole(access.role));
}
