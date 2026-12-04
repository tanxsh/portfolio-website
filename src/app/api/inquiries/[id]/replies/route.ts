import { handleReplyPost } from "@/lib/replyRequest";

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/inquiries/[id]/replies">,
) {
  const { id } = await ctx.params;
  return handleReplyPost(request, id);
}
