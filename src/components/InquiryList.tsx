import Thread from "@/components/Thread";
import type { ProjectInquiriesResponse } from "@/lib/inquiryRequest";
import type { InquirySummary } from "@/lib/inquiryStore";

type InquiryListProps = {
  data: ProjectInquiriesResponse | null;
  loadError: string | null;
  onReply: (inquiry: InquirySummary) => void;
};

export default function InquiryList({ data, loadError, onReply }: InquiryListProps) {
  if (loadError) {
    return (
      <p
        role="alert"
        className="mt-6 rounded-lg border border-red-600 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-300"
      >
        {loadError}
      </p>
    );
  }

  if (data === null) {
    return <p className="mt-6 text-zinc-600 dark:text-zinc-400">Loading questions…</p>;
  }

  return (
    <div>
      <h3 className="mt-6 text-sm font-medium text-foreground">Questions</h3>
      {data.inquiries.length === 0 ? (
        <p className="mt-2 text-sm text-muted">
          No questions yet. Be the first to ask about this project.
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {data.inquiries.map((inquiry) => (
            <Thread key={inquiry.id} inquiry={inquiry} onReply={onReply} />
          ))}
        </ul>
      )}
    </div>
  );
}
