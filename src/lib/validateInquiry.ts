export type InquiryFields = {
  name: string;
  email: string;
  question: string;
};

export type InquiryInput = {
  name?: unknown;
  email?: unknown;
  question?: unknown;
};

export type InquiryErrors = {
  name?: string;
  email?: string;
  question?: string;
};

export type InquiryValidation = {
  valid: boolean;
  errors: InquiryErrors;
  data: InquiryFields;
};

export function validateInquiry(input: InquiryInput): InquiryValidation {
  const data: InquiryFields = {
    name: typeof input.name === "string" ? input.name.trim() : "",
    email: typeof input.email === "string" ? input.email.trim() : "",
    question: typeof input.question === "string" ? input.question.trim() : "",
  };

  const errors: InquiryErrors = {};

  if (data.name.length === 0) {
    errors.name = "Name is required.";
  } else if (data.name.length > 100) {
    errors.name = "Name must be at most 100 characters.";
  }

  if (data.question.length === 0) {
    errors.question = "Question is required.";
  } else if (data.question.length > 1000) {
    errors.question = "Question must be at most 1000 characters.";
  }

  const emailError = validateEmail(data.email);
  if (emailError !== undefined) {
    errors.email = emailError;
  }

  return { valid: Object.keys(errors).length === 0, errors, data };
}

function validateEmail(email: string): string | undefined {
  if (email.length === 0) {
    return "Email is required.";
  }

  if (/\s/.test(email)) {
    return "Email must not contain whitespace.";
  }

  if (email.split("@").length - 1 !== 1) {
    return "Email must contain exactly one @.";
  }

  const atIndex = email.indexOf("@");
  const localPart = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);

  if (localPart.length === 0) {
    return "Email must have text before the @.";
  }

  if (!domain.includes(".")) {
    return "Email domain must contain a dot.";
  }

  for (const label of domain.split(".")) {
    if (label.length === 0) {
      return "Email domain must not contain empty labels.";
    }
  }

  return undefined;
}
