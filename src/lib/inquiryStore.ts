import { prisma } from "./prisma";
import type { InquiryFields } from "./validateInquiry";
import type { ReplySummary } from "./replyStore";

export type InquirySummary = {
  id: string;
  name: string;
  question: string;
  createdAt: string;
  replies: ReplySummary[];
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

export type InquiryCreated = Omit<InquirySummary, "replies">;

export async function createInquiry(
  projectId: string,
  fields: InquiryFields,
): Promise<InquiryCreated> {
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
      inquiries: {
        orderBy: { createdAt: "desc" },
        include: { replies: { orderBy: { createdAt: "asc" } } },
      },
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
      replies: inquiry.replies.map((reply) => ({
        id: reply.id,
        name: reply.name,
        message: reply.message,
        createdAt: reply.createdAt.toISOString(),
      })),
    })),
  };
}
