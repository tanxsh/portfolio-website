import { formatDate } from "@/lib/blogFormat";
import type { InquirySummary } from "@/lib/inquiryStore";

type ThreadProps = {
  inquiry: InquirySummary;
  onReply: (inquiry: InquirySummary) => void;
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?"
  );
}

export default function Thread({ inquiry, onReply }: ThreadProps) {
  const replyCount = inquiry.replies.length;

  return (
    <li className="card p-4">
      <div className="flex gap-3">
        <div
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600/10 text-sm font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
        >
          {initials(inquiry.name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-medium text-foreground">{inquiry.name}</p>
            <p className="text-xs text-muted">{formatDate(inquiry.createdAt)}</p>
          </div>
          <p className="mt-1.5 text-sm leading-6 text-muted">
            {inquiry.question}
          </p>

          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={() => onReply(inquiry)}
              className="inline-flex items-center rounded-full border border-zinc-300 px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-emerald-600 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:hover:border-emerald-400 dark:hover:text-emerald-300"
            >
              Reply
            </button>
            <p className="text-xs text-muted">
              {replyCount} {replyCount === 1 ? "reply" : "replies"}
            </p>
          </div>

          {replyCount > 0 && (
            <ul className="ml-12 mt-3 flex flex-col gap-3 border-l-2 border-zinc-200 pl-4 dark:border-zinc-700">
              {inquiry.replies.map((reply) => (
                <li key={reply.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-xs font-medium text-foreground">
                      {reply.name}
                    </p>
                    <p className="text-xs text-muted">
                      {formatDate(reply.createdAt)}
                    </p>
                  </div>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    {reply.message}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </li>
  );
}
