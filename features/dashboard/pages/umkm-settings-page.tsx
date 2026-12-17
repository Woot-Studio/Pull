import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronRight,
  Clock3,
  LogOut,
  PackageOpen,
  ReceiptText,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Star,
  Store,
} from "lucide-react";
import { DeleteAccountSection } from "@/features/account/delete-account-section";
import { signOutAction } from "@/features/auth/actions";
import {
  saveUmkmNotificationPreferencesAction,
  saveUmkmSettingsProfileAction,
} from "@/features/dashboard/actions";
import { UmkmDashboardShell } from "@/features/dashboard/components/umkm-dashboard-shell";
import type {
  UmkmNotificationPreferences,
  UmkmSettingsData,
  UmkmSettingsProfile,
} from "@/features/dashboard/data/get-umkm-settings";

type SettingsSection = "profile" | "verification" | "operations";

const sections = [
  { id: "profile", label: "Profil Usaha", href: "/dashboard/settings/profile", icon: Store },
  { id: "verification", label: "Verifikasi Usaha", href: "/dashboard/settings/verification", icon: BadgeCheck },
  { id: "operations", label: "Operasional", href: "/dashboard/settings/operations", icon: SlidersHorizontal },
] as const;

const BUSINESS_CATEGORIES = [
  "Makanan dan Minuman",
  "Batik / Tekstil",
  "Kuliner",
  "Kerajinan",
  "Fashion",
  "Jasa",
  "Retail",
  "Lainnya",
];

const inputClass =
  "h-12 w-full rounded-lg border border-[#d8e1dc] bg-white px-4 text-base font-semibold text-[#17251f] outline-none transition placeholder:text-[#8b9892] focus:border-[#69a982] focus:ring-4 focus:ring-[#dff0e5] sm:text-sm";

const RESULT_NOTICE: Record<string, { message: string; success?: boolean }> = {
  saved: { message: "Perubahan pengaturan berhasil disimpan.", success: true },
  validation: { message: "Periksa kembali format dan panjang isian pengaturan Anda." },
  duplicate: { message: "Slug profil publik sudah dipakai usaha lain. Sesuaikan dari halaman Profil Bisnis." },
  save: { message: "Pengaturan belum dapat disimpan saat ini. Silakan coba lagi." },
};

function SettingsNotice({ result }: { result?: string }) {
  if (!result || !RESULT_NOTICE[result]) return null;
  const notice = RESULT_NOTICE[result];
  return (
    <p
      role="status"
      className={`mb-5 flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-extrabold ${
        notice.success
          ? "border-[#c8e2d1] bg-[#eef8f1] text-[#08783f]"
          : "border-[#efcfd4] bg-[#fff4f5] text-[#a72e43]"
      }`}
    >
      {notice.success ? (
        <CheckCircle2 className="h-4 w-4 shrink-0" />
      ) : (
        <AlertCircle className="h-4 w-4 shrink-0" />
      )}
      {notice.message}
    </p>
  );
}

function SettingsNavigation({ activeSection }: { activeSection: SettingsSection }) {
  return (
    <aside className="overflow-hidden rounded-[18px] border border-[#dce5e0] bg-white p-2 shadow-[0_8px_26px_rgba(16,66,45,.025)] lg:p-3">
      <nav className="grid grid-cols-3 lg:grid-cols-1" aria-label="Bagian pengaturan">
        {sections.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;

          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl px-2 text-center text-[10px] font-extrabold transition lg:flex-row lg:justify-start lg:gap-4 lg:px-4 lg:text-left lg:text-sm ${
                isActive
                  ? "bg-[#edf7f0] text-[#08783f] lg:before:absolute lg:before:-left-3 lg:before:inset-y-0 lg:before:w-1 lg:before:bg-[#0a954e]"
                  : "text-[#52645c] hover:bg-[#f7faf8] hover:text-[#08783f]"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="truncate lg:whitespace-normal">{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <form action={signOutAction}>
        <button
          type="submit"
          className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-t border-[#edf0ee] px-3 pt-2 text-[11px] font-extrabold text-[#bd3f4c] transition hover:bg-[#fff1f2] lg:mt-4 lg:justify-start lg:gap-4 lg:px-4 lg:text-xs"
        >
          <LogOut className="h-[18px] w-[18px]" />
          Keluar dari akun
        </button>
      </form>
    </aside>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <span className="mb-2 block text-xs font-extrabold text-[#34473e]">{children}</span>;
}

function ProfileSettings({ profile }: { profile: UmkmSettingsProfile }) {
  const initials =
    profile.businessName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "UM";
  const phoneDigits = profile.phone.replace(/^\+?62\s?/, "").replace(/^0+/, "").replace(/\D/g, "");
  const categoryOptions =
    profile.category && !BUSINESS_CATEGORIES.includes(profile.category)
      ? [profile.category, ...BUSINESS_CATEGORIES]
      : BUSINESS_CATEGORIES;

  return (
    <section className="rounded-[18px] border border-[#dce5e0] bg-white p-5 shadow-[0_8px_26px_rgba(16,66,45,.025)] sm:p-7">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-[#17251f]">Profil Usaha</h2>
          <p className="mt-1 text-xs font-medium text-[#6b7c74]">
            Perubahan disimpan langsung ke profil usaha Anda di database Pull.
          </p>
        </div>
        <Link
          href="/dashboard/profile"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#b8cec1] px-3.5 text-xs font-extrabold text-[#08783f] transition hover:bg-[#f0f8f3]"
        >
          Kelola etalase & produk <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <form
        action={saveUmkmSettingsProfileAction}
        className="mt-6 grid gap-7 md:grid-cols-[190px_minmax(0,1fr)] lg:grid-cols-[210px_minmax(0,1fr)]"
      >
        <div>
          <p className="text-xs font-extrabold text-[#34473e]">Identitas Etalase</p>
          <div className="mx-auto mt-4 grid h-28 w-28 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-[#08783f] to-[#003d2a] text-3xl font-medium text-white shadow-[0_8px_24px_rgba(8,92,53,.2)] sm:mx-0">
            {initials}
          </div>
          <Link
            href="/dashboard/profile"
            className="mt-5 flex min-h-10 w-full items-center justify-center rounded-lg border border-[#65a77f] px-3 text-center text-xs font-extrabold text-[#08783f] transition hover:bg-[#f0f8f3]"
          >
            Atur Logo & Foto Sampul
          </Link>
          <p className="mt-2 text-center text-[11px] font-medium leading-4 text-[#718079] sm:text-left">
            {profile.publicSlug ? `Slug publik: /umkm/${profile.publicSlug}` : "Slug publik dibuat otomatis saat disimpan."}
          </p>
        </div>

        <div className="space-y-5">
          <label className="block">
            <FieldLabel>Nama Usaha</FieldLabel>
            <input
              name="businessName"
              required
              minLength={2}
              maxLength={120}
              defaultValue={profile.businessName}
              placeholder="Masukkan nama usaha"
              className={inputClass}
            />
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <FieldLabel>Kategori Usaha</FieldLabel>
              <select name="category" defaultValue={profile.category} className={inputClass}>
                <option value="">Pilih kategori usaha</option>
                {categoryOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <FieldLabel>Kecamatan / Area</FieldLabel>
              <input
                name="district"
                maxLength={120}
                defaultValue={profile.district}
                placeholder="Contoh: Laweyan, Surakarta"
                className={inputClass}
              />
            </label>
          </div>
          <label className="block">
            <FieldLabel>Nomor WhatsApp Usaha</FieldLabel>
            <span className="flex h-12 overflow-hidden rounded-lg border border-[#d8e1dc] bg-white transition focus-within:border-[#69a982] focus-within:ring-4 focus-within:ring-[#dff0e5]">
              <span className="grid place-items-center border-r border-[#e0e6e2] bg-[#f5f8f6] px-3 text-sm font-extrabold text-[#52645c]">
                +62
              </span>
              <input
                name="phoneDigits"
                type="tel"
                inputMode="numeric"
                maxLength={13}
                defaultValue={phoneDigits}
                placeholder="81234567890"
                className="min-w-0 flex-1 border-0 bg-transparent px-4 text-base font-semibold text-[#17251f] outline-none sm:text-sm"
              />
            </span>
          </label>
          <label className="block">
            <FieldLabel>Alamat Operasional</FieldLabel>
            <input
              name="address"
              maxLength={300}
              defaultValue={profile.address}
              placeholder="Alamat lengkap toko atau tempat produksi"
              className={inputClass}
            />
          </label>
          <label className="block">
            <FieldLabel>Deskripsi Usaha</FieldLabel>
            <textarea
              name="description"
              maxLength={1500}
              defaultValue={profile.description}
              rows={4}
              placeholder="Ceritakan produk atau layanan utama usaha Anda"
              className="w-full resize-y rounded-lg border border-[#d8e1dc] bg-white px-4 py-3 text-base font-semibold leading-6 text-[#17251f] outline-none transition focus:border-[#69a982] focus:ring-4 focus:ring-[#dff0e5] sm:text-sm"
            />
          </label>
          <div className="flex justify-end">
            <button
              type="submit"
              className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#08783f] px-6 text-xs font-extrabold text-white shadow-[0_7px_16px_rgba(8,120,63,.16)] transition hover:bg-[#066f3a]"
            >
              <Save className="h-[15px] w-[15px]" /> Simpan Perubahan
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}

function VerificationRow({
  icon: Icon,
  title,
  description,
  status,
  complete,
  actionHref,
  actionLabel,
}: {
  icon: typeof Smartphone;
  title: string;
  description: string;
  status: string;
  complete?: boolean;
  actionHref?: string;
  actionLabel?: string;
}) {
  const StatusIcon = complete ? CheckCircle2 : Clock3;

  return (
    <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1.3fr)_auto_minmax(120px,.65fr)_auto] sm:items-center">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${
            complete ? "bg-[#e8f5eb] text-[#08783f]" : "bg-[#eef0f3] text-[#68737d]"
          }`}
        >
          <Icon className="h-[21px] w-[21px]" />
        </span>
        <span className="min-w-0">
          <strong className="block text-xs font-extrabold text-[#273830]">{title}</strong>
          <span className="mt-1 block break-words text-[11px] font-medium text-[#718079]">{description}</span>
        </span>
      </div>
      <span
        className={`inline-flex w-fit items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-extrabold ${
          complete ? "bg-[#e8f5eb] text-[#08783f]" : "bg-[#eef0f3] text-[#68737d]"
        }`}
      >
        {status} <StatusIcon className="h-3.5 w-3.5" />
      </span>
      <span className="text-[11px] font-semibold leading-5 text-[#718079]">
        {complete ? "Tersimpan pada profil usaha" : "Tidak menghalangi fitur inti"}
      </span>
      <span className="flex items-center justify-end gap-2">
        {actionLabel && actionHref ? (
          <Link
            href={actionHref}
            className="inline-flex min-h-10 items-center gap-1 whitespace-nowrap rounded-lg border border-[#65a77f] px-3.5 text-[11px] font-extrabold text-[#08783f] transition hover:bg-[#f0f8f3]"
          >
            {actionLabel}
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        ) : null}
      </span>
    </div>
  );
}

function VerificationSettings({
  profile,
  phoneVerificationEnabled,
}: {
  profile: UmkmSettingsProfile;
  phoneVerificationEnabled: boolean;
}) {
  const storefrontReady = Boolean(profile.publicSlug) && profile.storefrontEnabled;
  const whatsappAction = !profile.phone
    ? { href: "/dashboard/settings/profile", label: "Isi nomor" }
    : !profile.whatsappVerified && phoneVerificationEnabled
      ? { href: "/verify-phone", label: "Verifikasi OTP" }
      : undefined;

  return (
    <section className="rounded-[18px] border border-[#dce5e0] bg-white p-5 shadow-[0_8px_26px_rgba(16,66,45,.025)] sm:p-7">
      <div>
        <h2 className="text-lg font-extrabold text-[#17251f]">Verifikasi Usaha</h2>
        <p className="mt-1 text-xs font-medium leading-5 text-[#6b7c74]">
          Status di bawah ini membaca data verifikasi aktual akun UMKM Anda.
        </p>
      </div>
      <div className="mt-6 divide-y divide-[#e3eae6] overflow-hidden rounded-xl border border-[#dce5e0]">
        <VerificationRow
          icon={Smartphone}
          title="Verifikasi WhatsApp"
          description={profile.phone || "Nomor WhatsApp belum diisi"}
          status={
            profile.whatsappVerified
              ? "Terverifikasi"
              : phoneVerificationEnabled
                ? "Belum diverifikasi"
                : "Menunggu layanan OTP"
          }
          complete={profile.whatsappVerified}
          actionHref={whatsappAction?.href}
          actionLabel={whatsappAction?.label}
        />
        <VerificationRow
          icon={Store}
          title="Profil Publik Usaha"
          description={
            profile.publicSlug
              ? `Alamat publik /umkm/${profile.publicSlug}`
              : "Lengkapi nama dan slug usaha agar etalase publik aktif"
          }
          status={storefrontReady ? "Aktif" : "Belum aktif"}
          complete={storefrontReady}
          actionHref="/dashboard/profile"
          actionLabel="Kelola profil"
        />
        <VerificationRow
          icon={ShieldCheck}
          title="Level Kepercayaan & Reputasi"
          description={`Level verifikasi ${profile.verificationLevel}/2 · Status KYC: ${
            profile.kycStatus === "verified"
              ? "Terverifikasi"
              : profile.kycStatus === "pending"
                ? "Menunggu tinjauan"
                : "Belum diajukan"
          }`}
          status={`Level ${profile.verificationLevel}/2`}
          complete={profile.verificationLevel >= 1}
          actionHref="/dashboard/trust"
          actionLabel="Lihat Trust Score"
        />
      </div>
    </section>
  );
}

function OperationsSettings({ preferences }: { preferences: UmkmNotificationPreferences }) {
  const settings = [
    {
      name: "inApp",
      title: "Notifikasi dalam aplikasi",
      description: "Sakelar utama untuk seluruh pembaruan kotak masuk UMKM Anda.",
      enabled: preferences.inApp,
      icon: Bell,
    },
    {
      name: "jobs",
      title: "Pelamar & papan loker",
      description: "Beritahu saat ada lamaran kerja masuk atau konfirmasi penyelesaian pekerjaan.",
      enabled: preferences.jobs,
      icon: BriefcaseBusiness,
    },
    {
      name: "pools",
      title: "Update pool patungan",
      description: "Beritahu saat anggota bergabung, ambang kuota tercapai, atau batas waktu pool tiba.",
      enabled: preferences.pools,
      icon: PackageOpen,
    },
    {
      name: "orders",
      title: "Pesanan bahan baku supplier",
      description: "Pembaruan status penerimaan, pemrosesan, dan pengiriman pesanan pool.",
      enabled: preferences.orders,
      icon: ReceiptText,
    },
    {
      name: "ratings",
      title: "Rating & ulasan transaksi",
      description: "Pemberitahuan saat pekerja atau mitra memberikan penilaian transaksi.",
      enabled: preferences.ratings,
      icon: Star,
    },
  ] as const;

  return (
    <section className="rounded-[18px] border border-[#dce5e0] bg-white p-5 shadow-[0_8px_26px_rgba(16,66,45,.025)] sm:p-7">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-[#17251f]">Operasional & Notifikasi</h2>
          <p className="mt-1 text-xs font-medium leading-5 text-[#6b7c74]">
            Preferensi ini disimpan ke <code className="font-bold">notification_preferences</code> akun Anda.
          </p>
        </div>
        <Link
          href="/dashboard/notifications"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#b8cec1] px-3.5 text-xs font-extrabold text-[#08783f] transition hover:bg-[#f0f8f3]"
        >
          Buka kotak notifikasi <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <form action={saveUmkmNotificationPreferencesAction} className="mt-6 space-y-5">
        <div className="grid gap-3">
          {settings.map((setting) => {
            const Icon = setting.icon;
            return (
              <label
                key={setting.name}
                className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#dce5e0] p-4 transition hover:bg-[#f7faf8]"
              >
                <span className="flex min-w-0 items-center gap-3.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e8f5ec] text-[#08783f]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-extrabold text-[#273830]">{setting.title}</span>
                    <span className="mt-1 block text-[11px] font-medium leading-5 text-[#718079]">
                      {setting.description}
                    </span>
                  </span>
                </span>
                <input
                  type="checkbox"
                  name={setting.name}
                  defaultChecked={setting.enabled}
                  className="h-5 w-5 shrink-0 accent-[#08783f]"
                />
              </label>
            );
          })}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#08783f] px-6 text-xs font-extrabold text-white shadow-[0_7px_16px_rgba(8,120,63,.16)] transition hover:bg-[#066f3a]"
          >
            <Save className="h-[15px] w-[15px]" /> Simpan Preferensi
          </button>
        </div>
      </form>
    </section>
  );
}

function resolveSection(section: string): SettingsSection {
  if (section === "verification" || section === "operations") return section;
  return "profile";
}

export function UmkmSettingsPage({
  accountStatus,
  businessName,
  ownerName,
  phoneVerificationEnabled,
  preferences,
  profile,
  profileCompletion,
  result,
  section,
  verificationLevel,
  whatsappVerified,
}: UmkmSettingsData & {
  accountStatus?: string | string[];
  result?: string;
  section: string;
}) {
  const activeSection = resolveSection(section);

  return (
    <UmkmDashboardShell
      ownerName={ownerName}
      businessName={businessName}
      profileCompletion={profileCompletion}
      verificationLevel={verificationLevel}
      whatsappVerified={whatsappVerified}
    >
      <SettingsNotice result={result} />
      <div className="grid items-start gap-5 lg:grid-cols-[250px_minmax(0,1fr)]">
        <SettingsNavigation activeSection={activeSection} />
        {activeSection === "profile" ? <ProfileSettings profile={profile} /> : null}
        {activeSection === "verification" ? (
          <VerificationSettings
            profile={profile}
            phoneVerificationEnabled={phoneVerificationEnabled}
          />
        ) : null}
        {activeSection === "operations" ? (
          <OperationsSettings preferences={preferences} />
        ) : null}
      </div>
      <DeleteAccountSection returnTo="/dashboard/settings" status={accountStatus} />
    </UmkmDashboardShell>
  );
}
