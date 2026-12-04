"use client";

import { useState, type FormEvent } from "react";
import Dialog, { DialogField } from "@/components/Dialog";

type FieldErrors = {
  name?: string;
  email?: string;
  question?: string;
};

type FormValues = {
  name: string;
  email: string;
  question: string;
};

type AskDialogProps = {
  projectId: string;
  onClose: () => void;
  onPosted: () => void;
};

const initialValues: FormValues = { name: "", email: "", question: "" };

export default function AskDialog({
  projectId,
  onClose,
  onPosted,
}: AskDialogProps) {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [failureMessage, setFailureMessage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  function handleFieldChange(field: keyof FormValues) {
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
      const response = await fetch(`/api/projects/${projectId}/inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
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
    <Dialog open title="Ask a question" onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
        {failureMessage && (
          <p role="alert" className="banner-error">
            {failureMessage}
          </p>
        )}

        <DialogField
          id="ask-name"
          label="Name"
          autoComplete="name"
          value={values.name}
          error={fieldErrors.name}
          disabled={sending}
          onChange={handleFieldChange("name")}
        />

        <DialogField
          id="ask-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          error={fieldErrors.email}
          disabled={sending}
          onChange={handleFieldChange("email")}
        />

        <DialogField
          id="ask-question"
          label="Question"
          multiline
          value={values.question}
          error={fieldErrors.question}
          disabled={sending}
          onChange={handleFieldChange("question")}
        />

        <p className="text-xs text-muted">
          Your name and question are public. Your email is never shown.
        </p>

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
            {sending ? "Posting…" : "Post question"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
