import {
  handleProjectInquiriesGet,
  handleProjectInquiriesPost,
} from "@/lib/inquiryRequest";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/projects/[id]/inquiries">,
) {
  const { id } = await ctx.params;
  return handleProjectInquiriesGet(id);
}

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/projects/[id]/inquiries">,
) {
  const { id } = await ctx.params;
  return handleProjectInquiriesPost(request, id);
}
