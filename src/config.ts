import urlJoin from "url-join";
const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://auto-blog-steel.vercel.app";

export const config = {
  blogId: process.env.NEXT_PUBLIC_BLOG_ID || "",
  baseUrl,
  logoUrl: urlJoin(baseUrl, "logo.png"),
  organization: process.env.NEXT_PUBLIC_BLOG_ORGANIZATION || "Kurtblog",
  title: process.env.NEXT_PUBLIC_BLOG_TITLE || "Kurtblog",
  description:
    process.env.NEXT_PUBLIC_BLOG_DESCRIPTION ||
    "블로그 자동화와 개발 경험을 기록하는 Kurtblog",
};
