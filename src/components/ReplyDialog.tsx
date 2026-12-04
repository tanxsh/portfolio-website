"use client";

import { useState, type FormEvent } from "react";
import Dialog, { DialogField } from "@/components/Dialog";
import type { InquirySummary } from "@/lib/inquiryStore";

type FieldErrors = {
  name?: string;
  message?: string;
};

type ReplyDialogProps = {
  inquiry: InquirySummary;
  onClose: () => void;
  onPosted: () => void;
};

const initialValues = { name: "", message: "" };

export default function ReplyDialog({
  inquiry,
  onClose,
  onPosted,
}: ReplyDialogProps) {
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [failureMessage, setFailureMessage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  function handleFieldChange(field: keyof typeof initialValues) {
    return (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { value } = event.target;
      setValues((previous) => ({ ...previous, [field]: value }));
      setFieldErrors((previous) => ({ ...previous, [field]: undefined }));
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setFailureMessage(null);
    setFieldErrors({});

    try {
      const response = await fetch(
        `/api/inquiries/${inquiry.id}/replies`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
        },
      );
      const parsed = (await response
        .json()
        .catch(() => null)) as {
        error?: unknown;
        errors?: FieldErrors;
      } | null;

      if (response.ok) {
        onPosted();
        return;
      }

      if (response.status === 400 && parsed?.errors) {
        setFieldErrors(parsed.errors);
      } else {
        setFailureMessage(
          typeof parsed?.error === "string"
            ? parsed.error
            : "Something went wrong. Please try again later.",
        );
      }
    } catch {
      setFailureMessage(
        "Network error. Please check your connection and try again.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open title="Reply" onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
        {failureMessage && (
          <p role="alert" className="banner-error">
            {failureMessage}
          </p>
        )}

        <blockquote className="rounded-lg bg-accent-soft px-3 py-2 text-sm leading-6 text-foreground">
          <span className="font-medium">{inquiry.name}</span> asked:{" "}
          {inquiry.question}
        </blockquote>

        <DialogField
          id="reply-name"
          label="Name"
          autoComplete="name"
          value={values.name}
          error={fieldErrors.name}
          disabled={sending}
          onChange={handleFieldChange("name")}
        />

        <DialogField
          id="reply-message"
          label="Reply"
          multiline
          value={values.message}
          error={fieldErrors.message}
          disabled={sending}
          onChange={handleFieldChange("message")}
        />

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            className="rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={sending}
            className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending ? "Posting…" : "Post reply"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
