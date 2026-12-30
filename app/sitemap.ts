import type { MetadataRoute } from "next";
import { projects } from "@/content/projects";
import { posts } from "@/content/blog";
import { siteUrl } from "@/lib/site-metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages = [
    { url: siteUrl, priority: 1.0 },
    { url: `${siteUrl}/about`, priority: 0.8 },
    { url: `${siteUrl}/projects`, priority: 0.9 },
    { url: `${siteUrl}/research`, priority: 0.8 },
    { url: `${siteUrl}/blog`, priority: 0.7 },
    { url: `${siteUrl}/contact`, priority: 0.6 },
    { url: `${siteUrl}/knowledge`, priority: 0.6 },
  ];

  const projectPages = projects.map((project) => ({
    url: `${siteUrl}/projects/${project.slug}`,
    priority: 0.7,
  }));

  const blogPages = posts.map((post) => ({
    url: `${siteUrl}/blog/${post.slug}`,
    lastModified: new Date(post.date),
    priority: 0.6,
  }));

  return [...staticPages, ...projectPages, ...blogPages];
}
