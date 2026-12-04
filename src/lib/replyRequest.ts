import { NextResponse } from "next/server";
import { createReply, inquiryExists } from "@/lib/replyStore";
import { validateReply } from "@/lib/validateReply";

function jsonResponse(
  method: string,
  path: string,
  status: number,
  body: unknown,
  headers?: HeadersInit,
): Response {
  console.log(`${method} ${path} ${status}`);
  return NextResponse.json(body, { status, headers });
}

export async function handleReplyPost(
  request: Request,
  id: string,
): Promise<Response> {
  const path = `/api/inquiries/${id}/replies`;
  const body: unknown = await request.json().catch(() => null);

  if (typeof body !== "object" || body === null) {
    return jsonResponse("POST", path, 400, {
      error: "Request body must be valid JSON.",
    });
  }

  const validation = validateReply(body as Record<string, unknown>);

  if (!validation.valid) {
    return jsonResponse("POST", path, 400, {
      error: "Validation failed.",
      errors: validation.errors,
    });
  }

  try {
    const exists = await inquiryExists(id);

    if (!exists) {
      return jsonResponse("POST", path, 404, { error: "Question not found." });
    }

    const reply = await createReply(id, validation.data);
    return jsonResponse("POST", path, 201, reply);
  } catch {
    return jsonResponse("POST", path, 500, {
      error: "Failed to save the reply. Please try again.",
    });
  }
}
