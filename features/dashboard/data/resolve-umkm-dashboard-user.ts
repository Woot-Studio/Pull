import { requireRole } from "@/lib/auth/access";

function readMetadataString(
  metadata: Record<string, unknown>,
  key: string,
) {
  const value = metadata[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export async function resolveUmkmDashboardUser() {
  const { profile, user } = await requireRole(["umkm"]);
  const metadata = user.user_metadata ?? {};

  const ownerName =
    profile?.displayName ??
    readMetadataString(metadata, "display_name") ??
    readMetadataString(metadata, "full_name") ??
    "Pemilik UMKM";
  const businessName =
    profile?.businessName ??
    readMetadataString(metadata, "business_name") ??
    "UMKM Pull";
  const headline =
    profile?.headline ??
    readMetadataString(metadata, "headline");
  const phone =
    profile?.phone ??
    readMetadataString(metadata, "phone");

  const completedFields = [ownerName !== "Pemilik UMKM" ? ownerName : null, profile?.businessName ?? readMetadataString(metadata, "business_name"), headline, phone].filter(
    (field) => typeof field === "string" && field.trim().length > 0,
  ).length;

  return {
    userId: user.id,
    ownerName,
    businessName,
    profileCompletion: completedFields * 25,
    verificationLevel: profile?.verificationLevel ?? 0,
    whatsappVerified: Boolean(profile?.whatsappVerifiedAt),
  };
}
