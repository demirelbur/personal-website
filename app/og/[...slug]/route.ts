import { sharePages, socialImagePath } from "@/lib/site-metadata";
import { renderSocialImage } from "@/lib/social-image";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return sharePages.map((page) => ({
    slug: socialImagePath(page.path).slice("/og/".length).split("/"),
  }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string[] }> },
) {
  const { slug } = await params;
  const page = sharePages.find((item) => socialImagePath(item.path) === `/og/${slug.join("/")}`);
  if (!page) return new Response("Not found", { status: 404 });
  return renderSocialImage(page);
}
