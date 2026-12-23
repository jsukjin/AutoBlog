"use client";

import type {GetPostsResult} from "@wisp-cms/client";
import {useSearchParams} from "next/navigation";
import {BlogPostList} from "./BlogPostList";
import {FilterBar} from "./FilterBar";

type Category = {label: string; tag: string};

export function StaticPostBrowser({posts, categories, active}: {
  posts: GetPostsResult["posts"];
  categories: Category[];
  active: string;
}) {
  const query = (useSearchParams().get("query") || "").toLowerCase().trim();
  const filteredPosts = query
    ? posts.filter((post) => `${post.title} ${post.description || ""}`.toLowerCase().includes(query))
    : posts;

  return (
    <div className="container mx-auto max-w-6xl">
      <FilterBar active={active} categories={categories} className="my-8" />
      <BlogPostList posts={filteredPosts} />
    </div>
  );
}
