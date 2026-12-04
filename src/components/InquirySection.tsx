"use client";

import { useEffect, useState } from "react";
import InquiryForm from "@/components/InquiryForm";
import InquiryList from "@/components/InquiryList";
import type { ProjectInquiriesResponse } from "@/lib/inquiryRequest";

type InquirySectionProps = {
  projectId: string;
};

export default function InquirySection({ projectId }: InquirySectionProps) {
  const [data, setData] = useState<ProjectInquiriesResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadInquiries() {
      try {
        const response = await fetch(
          `/api/projects/${projectId}/inquiries`,
        );
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }
        const body = (await response.json()) as ProjectInquiriesResponse;
        if (!cancelled) {
          setData(body);
          setLoadError(null);
        }
      } catch {
        if (!cancelled) {
          setLoadError("Failed to load the questions. Please try again later.");
        }
      }
    }

    loadInquiries();

    return () => {
      cancelled = true;
    };
  }, [projectId, refreshKey]);

  return (
    <section className="mt-12">
      <h2 className="text-lg font-medium">Ask about this project</h2>
      <p className="mt-2 text-sm text-muted">
        Your name and question will be public. Your email will not be shown.
      </p>

      <InquiryForm projectId={projectId} onSubmitted={() => setRefreshKey((key) => key + 1)} />

      <InquiryList data={data} loadError={loadError} />
    </section>
  );
}
