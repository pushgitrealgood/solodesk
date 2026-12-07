import type { ReactNode } from "react";

export interface Guide {
  slug: string;
  title: string;
  /** The summary on the guides list (and the meta description, unless metaDescription is set). */
  description: string;
  /** A shorter title for search results and link previews, when `title` is over ~50 characters. */
  seoTitle?: string;
  /** A meta description of up to ~155 characters, when `description` is longer. */
  metaDescription?: string;
  published: string;
  updated: string;
  readMins: number;
  /** A free tool to point to from the guide. */
  tool?: { href: string; label: string };
  /** The DeskPop nudge at the end. */
  cta: { heading: string; text: string };
  body: () => ReactNode;
}
