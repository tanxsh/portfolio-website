import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./inquiryStore", () => ({
  projectExists: vi.fn(),
  createInquiry: vi.fn(),
  getProjectWithInquiries: vi.fn(),
}));

import {
  createInquiry,
  getProjectWithInquiries,
  projectExists,
} from "./inquiryStore";
import {
  handleProjectInquiriesGet,
  handleProjectInquiriesPost,
} from "./inquiryRequest";

const storedInquiry = {
  id: "inquiry-1",
  name: "Jordan Lee",
  question: "Could this handle scanned PDFs?",
  createdAt: "2026-12-03T12:00:00.000Z",
};

const validBody = JSON.stringify({
  name: "Jordan Lee",
  email: "jordan.lee@example.com",
  question: "Could this handle scanned PDFs?",
});

function postRequest(body: string): Request {
  return new Request("http://localhost/api/projects/project-1/inquiries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(createInquiry).mockResolvedValue(storedInquiry);
  vi.mocked(projectExists).mockResolvedValue(true);
});

describe("handleProjectInquiriesGet", () => {
  it("returns the project with its technologies and inquiries, newest first, without emails", async () => {
    vi.mocked(getProjectWithInquiries).mockResolvedValue({
      id: "project-1",
      slug: "sample-project",
      title: "Sample Project",
      technologies: ["Go", "Python"],
      inquiries: [
        {
          id: "inquiry-2",
          name: "Newest",
          question: "q2",
          createdAt: "2026-12-02T00:00:00.000Z",
          replies: [
            {
              id: "reply-1",
              name: "Tanish",
              message: "Answer",
              createdAt: "2026-12-02T01:00:00.000Z",
            },
          ],
        },
        {
          id: "inquiry-1",
          name: "Older",
          question: "q1",
          createdAt: "2026-12-01T00:00:00.000Z",
          replies: [],
        },
      ],
    });

    const response = await handleProjectInquiriesGet("project-1");
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(body.project).toEqual({
      id: "project-1",
      slug: "sample-project",
      title: "Sample Project",
      technologies: ["Go", "Python"],
    });
    expect(body.inquiries).toHaveLength(2);
    expect(body.inquiries[0].name).toBe("Newest");
    expect(body.inquiries[0].replies[0].message).toBe("Answer");
    expect(JSON.stringify(body)).not.toContain("email");
  });

  it("returns 404 for an unknown project id", async () => {
    vi.mocked(getProjectWithInquiries).mockResolvedValue(undefined);

    const response = await handleProjectInquiriesGet("missing");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Project not found." });
  });

  it("returns 500 when the database fails", async () => {
    vi.mocked(getProjectWithInquiries).mockRejectedValue(new Error("down"));

    const response = await handleProjectInquiriesGet("project-1");

    expect(response.status).toBe(500);
  });
});

describe("handleProjectInquiriesPost", () => {
  it("creates an inquiry and returns 201 without the email", async () => {
    const response = await handleProjectInquiriesPost(
      postRequest(validBody),
      "project-1",
    );
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body).toEqual(storedInquiry);
    expect(JSON.stringify(body)).not.toContain("email");
    expect(createInquiry).toHaveBeenCalledWith("project-1", {
      name: "Jordan Lee",
      email: "jordan.lee@example.com",
      question: "Could this handle scanned PDFs?",
    });
  });

  it("returns 400 with field errors for invalid JSON", async () => {
    const response = await handleProjectInquiriesPost(
      postRequest("not json"),
      "project-1",
    );

    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe(
      "Request body must be valid JSON.",
    );
    expect(createInquiry).not.toHaveBeenCalled();
  });

  it("returns 400 when a field is missing or not a string", async () => {
    for (const body of [
      JSON.stringify({ email: "a@b.com", question: "q" }),
      JSON.stringify({ name: 42, email: "a@b.com", question: "q" }),
      JSON.stringify({ name: "  ", email: "a@b.com", question: "q" }),
      JSON.stringify({ name: "N", email: "a@b.com" }),
      JSON.stringify({ name: "N", email: "a@b.com", question: 7 }),
      JSON.stringify({ name: "N", email: "a@b.com", question: "   " }),
    ]) {
      const response = await handleProjectInquiriesPost(
        postRequest(body),
        "project-1",
      );
      expect(response.status, body).toBe(400);
    }

    expect(createInquiry).not.toHaveBeenCalled();
  });

  it("returns 400 when the name exceeds 100 characters", async () => {
    const response = await handleProjectInquiriesPost(
      postRequest(
        JSON.stringify({
          name: "a".repeat(101),
          email: "a@b.com",
          question: "q",
        }),
      ),
      "project-1",
    );

    expect(response.status).toBe(400);
    expect((await response.json()).errors.name).toBeTruthy();
    expect(createInquiry).not.toHaveBeenCalled();
  });

  it("returns 400 when the question exceeds 1000 characters", async () => {
    const response = await handleProjectInquiriesPost(
      postRequest(
        JSON.stringify({
          name: "N",
          email: "a@b.com",
          question: "a".repeat(1001),
        }),
      ),
      "project-1",
    );

    expect(response.status).toBe(400);
    expect((await response.json()).errors.question).toBeTruthy();
    expect(createInquiry).not.toHaveBeenCalled();
  });

  it("applies the same email rules as the contact validator", async () => {
    for (const email of [
      "",
      "no-at-symbol",
      "two@@example.com",
      "no-domain@",
      "missing-dot@example",
      "with space@example.com",
    ]) {
      const response = await handleProjectInquiriesPost(
        postRequest(
          JSON.stringify({ name: "N", email, question: "q" }),
        ),
        "project-1",
      );
      expect(response.status, email).toBe(400);
    }

    expect(createInquiry).not.toHaveBeenCalled();
  });

  it("returns 404 for an unknown project and creates nothing", async () => {
    vi.mocked(projectExists).mockResolvedValue(false);

    const response = await handleProjectInquiriesPost(
      postRequest(validBody),
      "missing",
    );

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Project not found." });
    expect(createInquiry).not.toHaveBeenCalled();
  });

  it("returns 500 when saving fails", async () => {
    vi.mocked(createInquiry).mockRejectedValue(new Error("down"));

    const response = await handleProjectInquiriesPost(
      postRequest(validBody),
      "project-1",
    );

    expect(response.status).toBe(500);
  });
});
