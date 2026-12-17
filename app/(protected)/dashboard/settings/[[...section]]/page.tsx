import { getUmkmSettingsData } from "@/features/dashboard/data/get-umkm-settings";
import { UmkmSettingsPage } from "@/features/dashboard/pages/umkm-settings-page";

export default async function SettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ section?: string[] }>;
  searchParams: Promise<{ account?: string | string[]; result?: string | string[] }>;
}) {
  const [{ section }, query, settingsData] = await Promise.all([
    params,
    searchParams,
    getUmkmSettingsData(),
  ]);
  const result = Array.isArray(query.result) ? query.result[0] : query.result;

  return (
    <UmkmSettingsPage
      {...settingsData}
      accountStatus={query.account}
      result={result}
      section={section?.[0] ?? "profile"}
    />
  );
}
