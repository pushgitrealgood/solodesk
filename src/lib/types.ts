export interface Business {
  owner_id: string;
  name: string;
  your_name: string;
  email: string;
  phone: string;
  address: string;
  payment_details: string;
  invoice_prefix: string;
  next_invoice_number: number;
  payment_terms_days: number;
  student_loan_plan: "plan1" | "plan2" | "plan4" | "plan5" | "postgrad" | null;
  scottish_taxpayer: boolean;
  logo_url: string | null;
  business_type: "sole_trader" | "limited";
  calendar_token: string;
  email_chasers: boolean;
  email_on: boolean;
  /** Getting-started tips from DeskPop itself (onboarding emails). */
  tips_email: boolean;
  mtd_on: boolean;
  mtd_calendar: boolean;
  chaser_days: number[];
  stripe_account_id: string | null;
  stripe_ready: boolean;
  plan: "free" | "solo" | "pro";
  plan_status: string;
  plan_renews_at: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  brand_color: string | null;
  send_domain: string | null;
  send_domain_id: string | null;
  send_domain_status: string;
  send_domain_records: { record: string; type: string; name: string; value: string; priority?: number; status: string }[];
  send_from: string;
  portal_domain: string | null;
  portal_domain_status: string;
  /** A company's financial year ends at the end of this month (1–12). */
  year_end_month: number;
  prefs: Prefs;
}

/** Per-account layout: the order of each page's sections and which are hidden. */
export interface SectionPrefs {
  order?: string[];
  hidden?: string[];
}
export interface Prefs {
  overview?: SectionPrefs;
  client?: SectionPrefs;
  /** The activity bell was last opened at (ISO). */
  seen_at?: string;
  /** Activity before this was cleared from the bell (ISO). */
  cleared_at?: string;
  /** Projects pinned to the sidebar, in order. */
  pinned?: string[];
  /** Making Tax Digital quarters marked as sent: "2026-q1" → when. */
  mtd_sent?: Record<string, string>;
}

export type ClientStatus = "lead" | "active" | "past";
export interface Client {
  id: string;
  owner_id: string;
  name: string;
  contact_name: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  status: ClientStatus;
  portal_key: string;
  pin_hash: string | null;
  failed_attempts: number;
  locked_until: string | null;
  lockouts: number;
  created_at: string;
}

export type ProjectStatus = "enquiry" | "quoted" | "active" | "on_hold" | "done";
export interface Project {
  id: string;
  owner_id: string;
  client_id: string | null;
  name: string;
  status: ProjectStatus;
  due: string | null;
  quote: number | null;
  notes: string;
  shared: boolean;
  hourly_rate: number | null;
  /** fixed: one agreed price (quote); items: line items that add up; hourly: rate × hours logged. */
  pricing: "fixed" | "items" | "hourly";
  items: InvoiceItem[];
  created_at: string;
}

export interface Task {
  id: string;
  project_id: string | null;
  client_id: string | null;
  title: string;
  done: boolean;
  due: string | null;
  for_client: boolean;
  visible_to_client: boolean;
  position: number;
  done_at?: string | null;
}

export interface Message {
  id: string;
  project_id: string;
  from_client: boolean;
  author: string;
  body: string;
  created_at: string;
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  unit_price: number;
}
export type InvoiceStatus = "draft" | "sent" | "paid";
export interface Invoice {
  id: string;
  client_id: string | null;
  project_id: string | null;
  number: string;
  issue_date: string;
  due_date: string;
  status: InvoiceStatus;
  paid_date: string | null;
  items: InvoiceItem[];
  total: number;
  notes: string;
  created_at: string;
  share_token: string;
  emailed_at: string | null;
  viewed_at: string | null;
  view_count: number;
  chasers_sent: number;
  repeat: "none" | "weekly" | "monthly" | "quarterly" | "yearly";
  repeat_next: string | null;
  repeat_until: string | null;
  repeat_email: boolean;
  repeat_of: string | null;
  late_fee_added: boolean;
}

export interface Transaction {
  id: string;
  kind: "income" | "expense";
  date: string;
  amount: number;
  category: string;
  description: string;
  client_id: string | null;
  project_id: string | null;
  invoice_id: string | null;
  receipt_path: string | null;
}

export type ProofStatus = "waiting" | "approved" | "changes";
export type ProofKind = "design" | "website" | "document";
export interface Proof {
  id: string;
  project_id: string;
  kind: ProofKind;
  version: number;
  title: string;
  url: string | null;
  file_path: string | null;
  file_type: string | null;
  note: string;
  status: ProofStatus;
  client_comment: string;
  responded_by: string;
  responded_at: string | null;
  created_at: string;
}

export type QuoteStatus = "draft" | "sent" | "accepted" | "declined";
export interface Quote {
  id: string;
  client_id: string;
  project_id: string | null;
  number: string;
  title: string;
  items: InvoiceItem[];
  total: number;
  deposit_percent: number;
  notes: string;
  status: QuoteStatus;
  /** false: marked Sent but not shown on the client's page (the private link still works). */
  on_client_page: boolean;
  valid_until: string | null;
  accepted_by: string;
  responded_at: string | null;
  created_at: string;
  share_token: string;
  emailed_at: string | null;
  viewed_at: string | null;
  view_count: number;
}

export interface TimeEntry {
  id: string;
  project_id: string;
  date: string;
  minutes: number;
  note: string;
  running_since: string | null;
  invoice_id: string | null;
  /** The to-do this time was spent on, if any. */
  task_id: string | null;
  /** Joined in by queries that select `task:tasks(title)`. */
  task?: { title: string } | null;
}

export const PROJECT_STATUS: Record<ProjectStatus, string> = {
  enquiry: "Enquiry",
  quoted: "Quoted",
  active: "In progress",
  on_hold: "On hold",
  done: "Done",
};

export const CLIENT_STATUS: Record<ClientStatus, string> = { lead: "Lead", active: "Active", past: "Past" };

export interface ProofComment {
  id: string;
  proof_id: string;
  /** One of the client's requested changes (a checklist item), ticked when you've done it. */
  is_change: boolean;
  resolved_at: string | null;
  from_client: boolean;
  author: string;
  body: string;
  created_at: string;
}
