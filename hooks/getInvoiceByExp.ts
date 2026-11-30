import type { Invoice } from "@/types/invoice";
import { ENDPOINTS } from "@/lib/api";
import { apiFetch } from "@/lib/mock";

// GET get/invoice?numeroExp=... -> snapshot completo pelo Nº EXP.
export async function getInvoiceByExp(numeroExp: string): Promise<Invoice> {
  const res = await apiFetch(
    `${ENDPOINTS.invoiceByExp}?numeroExp=${encodeURIComponent(numeroExp)}`
  );
  if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
  return res.json() as Promise<Invoice>;
}
