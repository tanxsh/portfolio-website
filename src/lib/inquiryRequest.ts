import { NextResponse } from "next/server";
import {
  createInquiry,
  getProjectWithInquiries,
  projectExists,
  type InquirySummary,
} from "@/lib/inquiryStore";
import { validateInquiry } from "@/lib/validateInquiry";

export type ProjectInquiriesResponse = {
  project: {
    id: string;
    slug: string;
    title: string;
    technologies: string[];
  };
  inquiries: InquirySummary[];
};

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

export async function handleProjectInquiriesGet(id: string): Promise<Response> {
  const path = `/api/projects/${id}/inquiries`;

  try {
    const project = await getProjectWithInquiries(id);

    if (!project) {
      return jsonResponse("GET", path, 404, { error: "Project not found." });
    }

    const response: ProjectInquiriesResponse = {
      project: {
        id: project.id,
        slug: project.slug,
        title: project.title,
        technologies: project.technologies,
      },
      inquiries: project.inquiries,
    };

    return jsonResponse("GET", path, 200, response, {
      "Cache-Control": "no-store",
    });
  } catch {
    return jsonResponse("GET", path, 500, {
      error: "Failed to load the project.",
    });
  }
}

export async function handleProjectInquiriesPost(
  request: Request,
  id: string,
): Promise<Response> {
  const path = `/api/projects/${id}/inquiries`;
  const body: unknown = await request.json().catch(() => null);

  if (typeof body !== "object" || body === null) {
    return jsonResponse("POST", path, 400, {
      error: "Request body must be valid JSON.",
    });
  }

  const validation = validateInquiry(body as Record<string, unknown>);

  if (!validation.valid) {
    return jsonResponse("POST", path, 400, {
      error: "Validation failed.",
      errors: validation.errors,
    });
  }

  try {
    const exists = await projectExists(id);

    if (!exists) {
      return jsonResponse("POST", path, 404, { error: "Project not found." });
    }

    const inquiry = await createInquiry(id, validation.data);
    return jsonResponse("POST", path, 201, inquiry);
  } catch {
    return jsonResponse("POST", path, 500, {
      error: "Failed to save the question. Please try again.",
    });
  }
}
