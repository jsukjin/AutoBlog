export const dynamic = "force-static";
export const dynamicParams = false;

import {Metadata} from "next";
import {getOgImageUrl} from "@/lib/ogImage";
import {wisp} from "@/lib/wisp";
import {StaticPostBrowser} from "@/components/StaticPostBrowser";
import {FullWidthHeader} from "../../../components/FullWidthHeader";
import {config} from "../../../config";

export async function generateStaticParams() {
  return (await wisp.getCategories()).map((category) => ({tag: category.slug}));
}

export async function generateMetadata(props: {params: Promise<{tag: string}>}): Promise<Metadata> {
  const {tag} = await props.params;
  return {
    title: `Blog posts tagged with #${tag}`,
    description: `List of all blog posts on ${config.organization} tagged with #${tag}`,
    openGraph: {
      title: `Blog posts tagged with #${tag}`,
      description: `List of all blog posts on ${config.organization} tagged with #${tag}`,
      images: [getOgImageUrl(`#${tag}`)],
    },
  };
}

export default async function Page(props: {params: Promise<{tag: string}>}) {
  const {tag} = await props.params;
  const categories = await wisp.getCategories();
  const category = categories.find((item) => item.slug === tag);
  const label = category?.title || `#${tag}`;
  const description = category?.description || `Blog posts tagged with #${tag}`;
  const result = await wisp.getPosts({limit: 100, tags: [tag]});

  return (
    <>
      <FullWidthHeader
        title={label}
        description={description}
        breadcrumb={[
          {label: "Home", href: "/"},
          {label: "Category", href: "/category/"},
          {label, href: `/category/${tag}`},
        ]}
      />
      <StaticPostBrowser
        posts={result.posts}
        categories={categories.map((item) => ({label: item.title, tag: item.slug}))}
        active={tag}
      />
    </>
  );
}
