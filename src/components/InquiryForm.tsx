"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";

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

type InquiryFormProps = {
  projectId: string;
  onSubmitted: () => void;
};

const initialValues: FormValues = { name: "", email: "", question: "" };

function Field({
  id,
  label,
  type = "text",
  multiline = false,
  autoComplete,
  value,
  error,
  disabled,
  onChange,
}: {
  id: keyof FormValues;
  label: string;
  type?: "text" | "email";
  multiline?: boolean;
  autoComplete?: string;
  value: string;
  error: string | undefined;
  disabled: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}) {
  const describedBy = error ? `${id}-error` : undefined;

  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={id}
          name={id}
          rows={4}
          value={value}
          onChange={onChange}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`field-input mt-1.5 ${error ? "field-input-error" : ""}`}
        />
      ) : (
        <input
          id={id}
          name={id}
          type={type}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`field-input mt-1.5 ${error ? "field-input-error" : ""}`}
        />
      )}
      {error && (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

export default function InquiryForm({
  projectId,
  onSubmitted,
}: InquiryFormProps) {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [failureMessage, setFailureMessage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  function handleFieldChange(field: keyof FormValues) {
    return (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { value } = event.target;
      setValues((previous) => ({ ...previous, [field]: value }));
      setFieldErrors((previous) => ({ ...previous, [field]: undefined }));
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setSuccessMessage(null);
    setFailureMessage(null);
    setFieldErrors({});

    try {
      const response = await fetch(
        `/api/projects/${projectId}/inquiries`,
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
        setSuccessMessage("Thanks! Your question has been posted.");
        setValues(initialValues);
        onSubmitted();
      } else if (response.status === 400 && parsed?.errors) {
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
    <form
      noValidate
      onSubmit={handleSubmit}
      className="card mt-4 flex flex-col gap-4"
    >
      {successMessage && (
        <p role="status" className="banner-success">
          {successMessage}
        </p>
      )}

      {failureMessage && (
        <p role="alert" className="banner-error">
          {failureMessage}
        </p>
      )}

      <Field
        id="name"
        label="Name"
        autoComplete="name"
        value={values.name}
        error={fieldErrors.name}
        disabled={sending}
        onChange={handleFieldChange("name")}
      />

      <Field
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        value={values.email}
        error={fieldErrors.email}
        disabled={sending}
        onChange={handleFieldChange("email")}
      />

      <Field
        id="question"
        label="Question"
        multiline
        value={values.question}
        error={fieldErrors.question}
        disabled={sending}
        onChange={handleFieldChange("question")}
      />

      <button
        type="submit"
        disabled={sending}
        className="btn-primary self-start"
      >
        {sending ? "Asking…" : "Ask"}
      </button>
    </form>
  );
}
