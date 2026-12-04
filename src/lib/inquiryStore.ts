import { prisma } from "./prisma";
import type { InquiryFields } from "./validateInquiry";

export type InquirySummary = {
  id: string;
  name: string;
  question: string;
  createdAt: string;
};

export type ProjectWithInquiries = {
  id: string;
  slug: string;
  title: string;
  technologies: string[];
  inquiries: InquirySummary[];
};

export async function projectExists(id: string): Promise<boolean> {
  const row = await prisma.project.findUnique({
    where: { id },
    select: { id: true },
  });

  return row !== null;
}

export async function createInquiry(
  projectId: string,
  fields: InquiryFields,
): Promise<InquirySummary> {
  const inquiry = await prisma.inquiry.create({
    data: {
      name: fields.name,
      email: fields.email,
      question: fields.question,
      projectId,
    },
  });

  return {
    id: inquiry.id,
    name: inquiry.name,
    question: inquiry.question,
    createdAt: inquiry.createdAt.toISOString(),
  };
}

export async function getProjectWithInquiries(
  id: string,
): Promise<ProjectWithInquiries | undefined> {
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      technologies: { orderBy: { name: "asc" } },
      inquiries: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!project) {
    return undefined;
  }

  return {
    id: project.id,
    slug: project.slug,
    title: project.title,
    technologies: project.technologies.map((technology) => technology.name),
    inquiries: project.inquiries.map((inquiry) => ({
      id: inquiry.id,
      name: inquiry.name,
      question: inquiry.question,
      createdAt: inquiry.createdAt.toISOString(),
    })),
  };
}
