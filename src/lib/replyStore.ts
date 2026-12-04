import { prisma } from "./prisma";
import type { ReplyFields } from "./validateReply";

export type ReplySummary = {
  id: string;
  name: string;
  message: string;
  createdAt: string;
};

export async function inquiryExists(id: string): Promise<boolean> {
  const row = await prisma.inquiry.findUnique({
    where: { id },
    select: { id: true },
  });

  return row !== null;
}

export async function createReply(
  inquiryId: string,
  fields: ReplyFields,
): Promise<ReplySummary> {
  const reply = await prisma.reply.create({
    data: {
      name: fields.name,
      message: fields.message,
      inquiryId,
    },
  });

  return {
    id: reply.id,
    name: reply.name,
    message: reply.message,
    createdAt: reply.createdAt.toISOString(),
  };
}
