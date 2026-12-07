import { designApprovals } from "./design-approvals";
import { invoiceRequirements } from "./invoice-requirements";
import { latePaymentInterest } from "./late-payment-interest";
import { makingTaxDigital } from "./making-tax-digital";
import { writeAQuote } from "./quotes";
import { selfAssessmentDeadline } from "./self-assessment-deadline";
import { taxToPutAside } from "./tax-to-put-aside";
import type { Guide } from "./types";

export type { Guide };

/** The guides, newest first. Add a file in this folder and list it here. */
export const GUIDES: Guide[] = [selfAssessmentDeadline, latePaymentInterest, taxToPutAside, makingTaxDigital, invoiceRequirements, writeAQuote, designApprovals].sort((a, b) =>
  b.published.localeCompare(a.published),
);

export const guide = (slug: string) => GUIDES.find((g) => g.slug === slug);
