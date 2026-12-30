import type { Metadata } from "next";
import { profile } from "@/content/profile";
import { projects, type Project } from "@/content/projects";
import { posts } from "@/content/blog";

export const siteUrl = "https://burakdemirel.dev";

export interface SharePage {
  path: string;
  title: string;
  description: string;
  category: string;
  publishedTime?: string;
}

export const sitePages = {
  home: {
    path: "/",
    title: profile.name,
    description: profile.summary,
    category: "Research-to-Production AI",
  },
  about: {
    path: "/about",
    title: "About",
    description: "ML Systems Engineer building production-grade AI for telecom networks. Background in reinforcement learning, distributed systems, and control.",
    category: "About",
  },
  projects: {
    path: "/projects",
    title: "Projects",
    description: "Research-to-production AI systems — distributed RL training, AI-native link adaptation, agentic AI for autonomous networks.",
    category: "Engineering",
  },
  research: {
    path: "/research",
    title: "Research & Publications",
    description: `${profile.stats.papers} peer-reviewed papers and ${profile.stats.patents} patents in reinforcement learning, control systems, RAN optimization, and production ML. ${profile.stats.citations} citations.`,
    category: "Research",
  },
  blog: {
    path: "/blog",
    title: "Blog",
    description: "Technical deep-dives on distributed RL, agentic AI, model compression, and production ML systems engineering.",
    category: "Writing",
  },
  contact: {
    path: "/contact",
    title: "Contact",
    description: "Get in touch for research collaborations, consulting, or engineering challenges in production RL, agentic AI, and ML infrastructure.",
    category: "Let’s connect",
  },
  knowledge: {
    path: "/knowledge",
    title: "Knowledge Base",
    description: "Explore Burak Demirel’s projects, research, experience, and writing by topic, with source links and an Open Knowledge Format export.",
    category: "Knowledge",
  },
} satisfies Record<string, SharePage>;

export function projectSharePage(project: Project): SharePage {
  return {
    path: `/projects/${project.slug}`,
    title: project.title,
    description: project.description,
    category: "Project",
  };
}

export function postSharePage(post: (typeof posts)[number]): SharePage {
  return {
    path: `/blog/${post.slug}`,
    title: post.title,
    description: post.excerpt,
    category: "Article",
    publishedTime: post.date,
  };
}

export const sharePages: SharePage[] = [
  ...Object.values(sitePages),
  ...projects.map(projectSharePage),
  ...posts.map(postSharePage),
];

export function socialImagePath(path: string) {
  return `/og${path === "/" ? "/home" : path}`;
}

export function createPageMetadata(page: SharePage): Metadata {
  const title = page.path === "/"
    ? `${profile.name} — ${profile.role}`
    : `${page.title} — ${profile.name}`;
  const image = {
    url: socialImagePath(page.path),
    width: 1200,
    height: 630,
    type: "image/png",
    alt: `${page.title} — ${page.category}`,
  };

  return {
    title: page.path === "/" ? { absolute: title } : page.title,
    description: page.description,
    alternates: { canonical: page.path },
    openGraph: {
      type: page.category === "Article" || page.category === "Project" ? "article" : "website",
      locale: "en_US",
      siteName: profile.name,
      title,
      description: page.description,
      url: page.path,
      images: [image],
      ...(page.publishedTime ? { publishedTime: page.publishedTime, authors: [profile.name] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: page.description,
      images: [{ url: image.url, alt: image.alt }],
    },
  };
}
