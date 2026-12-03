import type { ReactNode } from "react";

export interface Guide {
  slug: string;
  title: string;
  /** Meta description and the summary on the guides list. */
  description: string;
  published: string;
  updated: string;
  readMins: number;
  /** A free tool to point to from the guide. */
  tool?: { href: string; label: string };
  /** The DeskPop nudge at the end. */
  cta: { heading: string; text: string };
  body: () => ReactNode;
}
