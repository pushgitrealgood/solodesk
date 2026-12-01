/** A Figma link as an embeddable URL (Figma's public embed; viewers need access to the file or a public link). */
export function figmaEmbed(url: string | null) {
  if (!url || !/^https:\/\/([\w-]+\.)?figma\.com\//i.test(url)) return null;
  return `https://www.figma.com/embed?embed_host=solodesk&url=${encodeURIComponent(url)}`;
}

export const PROOF_STATUS = {
  waiting: { label: "Waiting for approval", tone: "bg-warn-soft text-warn" },
  approved: { label: "Approved", tone: "bg-good-soft text-good" },
  changes: { label: "Changes asked", tone: "bg-bad-soft text-bad" },
} as const;
