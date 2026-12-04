export type ReplyFields = {
  name: string;
  message: string;
};

export type ReplyInput = {
  name?: unknown;
  message?: unknown;
};

export type ReplyErrors = {
  name?: string;
  message?: string;
};

export type ReplyValidation = {
  valid: boolean;
  errors: ReplyErrors;
  data: ReplyFields;
};

export function validateReply(input: ReplyInput): ReplyValidation {
  const data: ReplyFields = {
    name: typeof input.name === "string" ? input.name.trim() : "",
    message: typeof input.message === "string" ? input.message.trim() : "",
  };

  const errors: ReplyErrors = {};

  if (data.name.length === 0) {
    errors.name = "Name is required.";
  } else if (data.name.length > 100) {
    errors.name = "Name must be at most 100 characters.";
  }

  if (data.message.length === 0) {
    errors.message = "Message is required.";
  } else if (data.message.length > 1000) {
    errors.message = "Message must be at most 1000 characters.";
  }

  return { valid: Object.keys(errors).length === 0, errors, data };
}
