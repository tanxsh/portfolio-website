import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./replyStore", () => ({
  inquiryExists: vi.fn(),
  createReply: vi.fn(),
}));

import { createReply, inquiryExists } from "./replyStore";
import { handleReplyPost } from "./replyRequest";

const storedReply = {
  id: "reply-1",
  name: "Tanish Jagadheshan",
  message: "Not yet, but OCR support is planned.",
  createdAt: "2026-12-03T12:00:00.000Z",
};

const validBody = JSON.stringify({
  name: "Tanish Jagadheshan",
  message: "Not yet, but OCR support is planned.",
});

function postRequest(body: string): Request {
  return new Request("http://localhost/api/inquiries/inquiry-1/replies", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(createReply).mockResolvedValue(storedReply);
  vi.mocked(inquiryExists).mockResolvedValue(true);
});

describe("handleReplyPost", () => {
  it("creates a reply and returns 201", async () => {
    const response = await handleReplyPost(postRequest(validBody), "inquiry-1");
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body).toEqual(storedReply);
    expect(createReply).toHaveBeenCalledWith("inquiry-1", {
      name: "Tanish Jagadheshan",
      message: "Not yet, but OCR support is planned.",
    });
  });

  it("returns 400 for invalid JSON", async () => {
    const response = await handleReplyPost(postRequest("not json"), "inquiry-1");

    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe(
      "Request body must be valid JSON.",
    );
    expect(createReply).not.toHaveBeenCalled();
  });

  it("returns 400 when a field is missing, not a string or blank", async () => {
    for (const body of [
      JSON.stringify({ message: "m" }),
      JSON.stringify({ name: 42, message: "m" }),
      JSON.stringify({ name: "  ", message: "m" }),
      JSON.stringify({ name: "N" }),
      JSON.stringify({ name: "N", message: 7 }),
      JSON.stringify({ name: "N", message: "   " }),
    ]) {
      const response = await handleReplyPost(
        postRequest(body),
        "inquiry-1",
      );
      expect(response.status, body).toBe(400);
    }

    expect(createReply).not.toHaveBeenCalled();
  });

  it("returns 400 when the name exceeds 100 characters", async () => {
    const response = await handleReplyPost(
      postRequest(
        JSON.stringify({ name: "a".repeat(101), message: "m" }),
      ),
      "inquiry-1",
    );

    expect(response.status).toBe(400);
    expect((await response.json()).errors.name).toBeTruthy();
    expect(createReply).not.toHaveBeenCalled();
  });

  it("returns 400 when the message exceeds 1000 characters", async () => {
    const response = await handleReplyPost(
      postRequest(
        JSON.stringify({ name: "N", message: "a".repeat(1001) }),
      ),
      "inquiry-1",
    );

    expect(response.status).toBe(400);
    expect((await response.json()).errors.message).toBeTruthy();
    expect(createReply).not.toHaveBeenCalled();
  });

  it("returns 404 for an unknown question and creates nothing", async () => {
    vi.mocked(inquiryExists).mockResolvedValue(false);

    const response = await handleReplyPost(postRequest(validBody), "missing");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Question not found." });
    expect(createReply).not.toHaveBeenCalled();
  });

  it("returns 500 when saving fails", async () => {
    vi.mocked(createReply).mockRejectedValue(new Error("down"));

    const response = await handleReplyPost(postRequest(validBody), "inquiry-1");

    expect(response.status).toBe(500);
  });
});
