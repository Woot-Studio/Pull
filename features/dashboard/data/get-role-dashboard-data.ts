import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { activityEventLabel, parseActivityStatus } from "@/lib/activity/events";
import { createClient } from "@/lib/supabase/server";

export type RoleActivityItem = {
  id: string;
  category: "Akun" | "Keamanan" | "Lamaran" | "Lowongan" | "Penawaran" | "Pool" | "Profil";
  title: string;
  detail: string;
  time: string;
  createdAt: string;
  icon: "badge" | "briefcase" | "check" | "shield" | "user";
  tone: "brand" | "muted" | "warm";
  read: true;
};

export type UmkmDashboardData = {
  totalJobs: number;
  activeJobs: number;
  totalApplications: number;
  pendingApplications: number;
  activities: RoleActivityItem[];
};

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

function formatTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Waktu tidak tersedia" : `${dateTimeFormatter.format(date)} WIB`;
}

function activityPresentation(eventType: string, category: string) {
  if (eventType === "access.denied") {
    return { category: "Keamanan" as const, icon: "shield" as const, tone: "warm" as const };
  }
  if (eventType === "profile.updated") {
    return { category: "Profil" as const, icon: "user" as const, tone: "brand" as const };
  }
  if (eventType.startsWith("job.") || eventType === "application.accepted" || eventType === "application.rejected") {
    return { category: "Lowongan" as const, icon: "briefcase" as const, tone: "brand" as const };
  }
  if (eventType.startsWith("application.") || eventType === "work.confirmed" || eventType === "rating.submitted") {
    return { category: "Lamaran" as const, icon: "briefcase" as const, tone: "brand" as const };
  }
  if (eventType.startsWith("pool.")) {
    return { category: "Pool" as const, icon: "badge" as const, tone: "brand" as const };
  }
  if (eventType.startsWith("supplier.")) {
    return { category: "Penawaran" as const, icon: "badge" as const, tone: "brand" as const };
  }
  if (category === "security") {
    return { category: "Keamanan" as const, icon: "shield" as const, tone: "warm" as const };
  }
  return { category: "Akun" as const, icon: "check" as const, tone: "muted" as const };
}

async function getActivities(client: SupabaseClient, userId: string, limit = 12) {
  const { data, error } = await client
    .from("activity_logs")
    .select("id,event_type,category,description,status,created_at")
    .eq("actor_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Aktivitas role belum dapat dimuat (${error.code}).`);

  return (data ?? []).map((row) => {
    const presentation = activityPresentation(row.event_type, row.category);
    const status = parseActivityStatus(row.status);
    return {
      id: row.id,
      ...presentation,
      title: activityEventLabel(row.event_type),
      detail: row.description,
      time: formatTime(row.created_at),
      createdAt: row.created_at,
      read: true as const,
      ...(status === "success" ? {} : { tone: "warm" as const }),
    };
  });
}

export async function getUmkmDashboardData(userId: string): Promise<UmkmDashboardData> {
  const client = await createClient();
  const [{ data: jobs, error: jobsError }, activities] = await Promise.all([
    client
      .from("job_postings")
      .select("id,status")
      .eq("owner_id", userId),
    getActivities(client, userId),
  ]);

  if (jobsError) throw new Error(`Ringkasan lowongan belum dapat dimuat (${jobsError.code}).`);

  const jobRows = jobs ?? [];
  const jobIds = jobRows.map((job) => job.id);
  let applications: Array<{ status: string }> = [];

  if (jobIds.length) {
    const { data, error } = await client
      .from("job_applications")
      .select("status")
      .in("job_id", jobIds);
    if (error) throw new Error(`Ringkasan pelamar belum dapat dimuat (${error.code}).`);
    applications = data ?? [];
  }

  return {
    totalJobs: jobRows.length,
    activeJobs: jobRows.filter((job) => job.status === "published").length,
    totalApplications: applications.length,
    pendingApplications: applications.filter((application) => application.status === "submitted").length,
    activities,
  };
}
