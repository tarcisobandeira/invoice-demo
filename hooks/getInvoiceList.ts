import type { Invoice } from "@/types/invoice";
import { ENDPOINTS } from "@/lib/api";
import { apiFetch } from "@/lib/mock";

// GET lista/invoice -> lista de invoices salvos.
// O Invoice_Response tem os mesmos campos do Invoice.
export async function getInvoiceList(): Promise<Invoice[]> {
  const res = await apiFetch(ENDPOINTS.invoiceList);
  if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
  return res.json() as Promise<Invoice[]>;
}
