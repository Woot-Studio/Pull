"use client";

import { RouteErrorFeedback } from "@/components/route-error-feedback";

export default function SupplierError({ retry }: { retry: () => void }) {
  return <RouteErrorFeedback title="Workspace supplier belum dapat dibuka" retry={retry} />;
}
