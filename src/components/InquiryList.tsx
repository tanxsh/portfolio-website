import { formatDate } from "@/lib/blogFormat";
import type { ProjectInquiriesResponse } from "@/lib/inquiryRequest";

type InquiryListProps = {
  data: ProjectInquiriesResponse | null;
  loadError: string | null;
};

export default function InquiryList({ data, loadError }: InquiryListProps) {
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
      <h3 className="mt-6 text-sm font-medium text-foreground">
        Technologies
      </h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {data.project.technologies.map((technology) => (
          <li
            key={technology}
            className="rounded-full border border-zinc-300 px-3 py-1 text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400"
          >
            {technology}
          </li>
        ))}
      </ul>

      <h3 className="mt-6 text-sm font-medium text-foreground">Questions</h3>
      {data.inquiries.length === 0 ? (
        <p className="mt-2 text-sm text-muted">
          No questions yet. Be the first to ask about this project.
        </p>
      ) : (
        <ul className="mt-2 flex flex-col gap-3">
          {data.inquiries.map((inquiry) => (
            <li key={inquiry.id} className="card p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-medium text-foreground">
                  {inquiry.name}
                </p>
                <p className="text-xs text-muted">
                  {formatDate(inquiry.createdAt)}
                </p>
              </div>
              <p className="mt-1.5 text-sm leading-6 text-muted">
                {inquiry.question}
              </p>
              {inquiry.replies.length > 0 && (
                <ul className="mt-3 flex flex-col gap-2 border-l-2 border-zinc-200 pl-3 dark:border-zinc-700">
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
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
