import type { Guide } from "./types";

export const designApprovals: Guide = {
  slug: "client-approval-process-for-designers",
  title: "A client approval process for designers (without the email chains)",
  description:
    "How to get clear sign-off from clients on designs and websites: rounds of changes, one place for feedback, version numbers, written approval and what to do when feedback goes quiet.",
  seoTitle: "A client approval process for designers",
  metaDescription:
    "Get clear sign-off on designs and websites: rounds of changes, one place for feedback, version numbers, written approval and chasing quiet clients.",
  published: "2026-12-03",
  updated: "2026-12-03",
  readMins: 5,
  cta: {
    heading: "Approvals with change checklists",
    text: "Share a Figma link, image, PDF or website in DeskPop. Your client approves it or lists changes, which become a checklist you tick off, with every version kept.",
  },
  body: () => (
    <>
      <p>
        Most design projects that go wrong don&apos;t go wrong on the design. They go wrong on feedback: scattered across emails and messages, contradicting
        itself, or never quite turning into a clear &ldquo;yes&rdquo;. A simple approval process fixes most of it.
      </p>

      <h2>1. Agree the rounds up front</h2>
      <p>
        Put the number of rounds of changes in your quote (two is common) and what happens after that (an hourly rate). It sets expectations without you having
        to be the bad guy later.
      </p>

      <h2>2. One place for each version</h2>
      <p>
        Send each version as a numbered link or file (v1, v2…) with a short note on what changed and exactly what you need from them: &ldquo;Please choose a
        route&rdquo; or &ldquo;Check the copy on the About page&rdquo;. Ask for all feedback in one reply, from one person who speaks for the client.
      </p>

      <h2>3. Turn feedback into a checklist</h2>
      <p>
        Split their reply into separate changes, one per line, and tick each off as you do it. When you send the next version, they can see every point was
        dealt with, and you can see what was asked for if there&apos;s a disagreement later.
      </p>

      <h2>4. Get approval in writing</h2>
      <p>
        &ldquo;Looks good&rdquo; in a call isn&apos;t sign-off. Ask for an explicit approval of a specific version (&ldquo;v3 approved&rdquo;) before moving on to
        the next stage or sending files to print or putting a site live. Note who approved and when.
      </p>

      <h2>5. When feedback goes quiet</h2>
      <ul>
        <li>Give a date when you send each version: &ldquo;Feedback by Thursday keeps us on track for launch on the 20th.&rdquo;</li>
        <li>Send one friendly reminder, then explain what the delay does to the timeline.</li>
        <li>Put a line in your terms: if there&apos;s no feedback within, say, 30 days, you&apos;ll invoice for the work done so far.</li>
      </ul>

      <h2>6. Websites are different</h2>
      <p>
        For websites, share a staging link and say which pages and devices to check. Ask for screenshots with notes for anything that looks wrong; &ldquo;it&apos;s
        broken on my phone&rdquo; is much easier to fix with the page and phone model.
      </p>
    </>
  ),
};
