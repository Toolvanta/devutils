import type { Faq } from "#shared/seo";

export type CopyStep = { title: string; text: string };

/** Page copy for one tool in one language: rendered as HTML at build time around the client tool. */
export type ToolCopy = {
  steps: CopyStep[];
  faqs: Faq[];
  /** One-line privacy note shown under the tool: what stays in memory, what is saved, nothing uploaded. */
  privacy: string;
};

/** Localised head copy for a tool page (English lives in site.config.ts). */
export type ToolHead = { name: string; title: string; description: string; h1: string; intro: string };
