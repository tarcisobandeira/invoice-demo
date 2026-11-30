import type { NovoInvoice } from "@/types/invoice";
import { ENDPOINTS } from "@/lib/api";
import { apiFetch } from "@/lib/mock";

// POST save/invoice -> salva um novo snapshot de fatura.
export async function saveInvoice(invoice: NovoInvoice): Promise<void> {
  const res = await apiFetch(ENDPOINTS.saveInvoice, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(invoice),
  });
  if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
}
