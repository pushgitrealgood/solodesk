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
  created_at: string;
}

export interface Task {
  id: string;
  project_id: string;
  title: string;
  done: boolean;
  due: string | null;
  for_client: boolean;
  visible_to_client: boolean;
  position: number;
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
}

export const PROJECT_STATUS: Record<ProjectStatus, string> = {
  enquiry: "Enquiry",
  quoted: "Quoted",
  active: "In progress",
  on_hold: "On hold",
  done: "Done",
};

export const CLIENT_STATUS: Record<ClientStatus, string> = { lead: "Lead", active: "Active", past: "Past" };
