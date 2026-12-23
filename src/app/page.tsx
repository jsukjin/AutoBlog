export const dynamic = "force-static";

import { StaticPostBrowser } from "@/components/StaticPostBrowser";
import { getOgImageUrl } from "@/lib/ogImage";
import { wisp } from "@/lib/wisp";
import { Metadata } from "next";
import { FullWidthHeader } from "../components/FullWidthHeader";
import { config } from "../config";

const { title, description } = config;

export const metadata: Metadata = {
  title: `${title} - Blog`,
  description,
  openGraph: {
    title: `${title} - Blog`,
    description,
    images: [getOgImageUrl(title)],
  },
};

export default async function Page() {
  const result = await wisp.getPosts({
    limit: 100,
  });
  const categories = (await wisp.getCategories()).map((category) => ({
    label: category.title,
    tag: category.slug,
  }));

  return (
    <>
      <FullWidthHeader title={title} description={description} />
      <StaticPostBrowser posts={result.posts} categories={categories} active="latest" />
    </>
  );
}
