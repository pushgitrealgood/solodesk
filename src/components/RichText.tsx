import { Fragment, type ReactNode } from "react";

/** Inline formatting: **bold**, _italic_, [text](https://link) and bare https:// links. Built as React elements, never raw HTML. */
function inline(text: string, key = ""): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|_(.+?)_|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${i++}`;
    if (m[1] !== undefined) out.push(<strong key={k} className="font-semibold">{inline(m[1], k)}</strong>);
    else if (m[2] !== undefined) out.push(<em key={k}>{inline(m[2], k)}</em>);
    else if (m[3] !== undefined)
      out.push(
        <a key={k} href={m[4]} target="_blank" rel="noreferrer noopener" className="text-brand underline">
          {m[3]}
        </a>,
      );
    else
      out.push(
        <a key={k} href={m[5]} target="_blank" rel="noreferrer noopener" className="break-all text-brand underline">
          {m[5]}
        </a>,
      );
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** A message with simple formatting: paragraphs, "- " bullet lists, bold, italic and links. */
export function RichText({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length)
      blocks.push(
        <ul key={`l${blocks.length}`} className="list-disc space-y-0.5 pl-5">
          {list.map((l, i) => (
            <li key={i}>{inline(l, `l${blocks.length}-${i}`)}</li>
          ))}
        </ul>,
      );
    list = [];
  };
  text.split(/\r?\n/).forEach((line, i) => {
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    if (bullet) return list.push(bullet[1]);
    flush();
    blocks.push(line.trim() ? <p key={`p${i}`}>{inline(line, `p${i}`)}</p> : <Fragment key={`b${i}`} />);
  });
  flush();
  return <div className="space-y-1 break-words">{blocks}</div>;
}
