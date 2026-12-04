"use client";

import { useEffect, useState } from "react";
import AskDialog from "@/components/AskDialog";
import InquiryList from "@/components/InquiryList";
import ReplyDialog from "@/components/ReplyDialog";
import type { ProjectInquiriesResponse } from "@/lib/inquiryRequest";
import type { InquirySummary } from "@/lib/inquiryStore";

type DialogState =
  | { kind: "ask" }
  | { kind: "reply"; inquiry: InquirySummary }
  | null;

type InquirySectionProps = {
  projectId: string;
};

export default function InquirySection({ projectId }: InquirySectionProps) {
  const [data, setData] = useState<ProjectInquiriesResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [notice, setNotice] = useState<string | null>(null);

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

  function handlePosted(message: string) {
    setDialog(null);
    setNotice(message);
    setRefreshKey((key) => key + 1);
  }

  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-medium">Project Chat</h2>
        <button
          type="button"
          onClick={() => {
            setNotice(null);
            setDialog({ kind: "ask" });
          }}
          className="inline-flex items-center rounded-full bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Ask a question
        </button>
      </div>

      {notice && (
        <p role="status" className="banner-success mt-4">
          {notice}
        </p>
      )}

      <InquiryList
        data={data}
        loadError={loadError}
        onReply={(inquiry) => {
          setNotice(null);
          setDialog({ kind: "reply", inquiry });
        }}
      />

      {dialog?.kind === "ask" && (
        <AskDialog
          projectId={projectId}
          onClose={() => setDialog(null)}
          onPosted={() => handlePosted("Question posted.")}
        />
      )}
      {dialog?.kind === "reply" && (
        <ReplyDialog
          inquiry={dialog.inquiry}
          onClose={() => setDialog(null)}
          onPosted={() => handlePosted("Reply posted.")}
        />
      )}
    </section>
  );
}
