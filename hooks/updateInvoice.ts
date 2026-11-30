import type { AtualizaInvoice } from "@/types/invoice";
import { ENDPOINTS } from "@/lib/api";
import { apiFetch } from "@/lib/mock";

// POST /update/invoice -> sobrescreve um invoice existente (mesmo Nº EXP).
// Atualiza payload, versaoTemplate, alteradoEm e alteradoPor; o backend mantém
// id, criadoEm, criadoPor e status.
export async function updateInvoice(inv: AtualizaInvoice): Promise<void> {
  const res = await apiFetch(ENDPOINTS.updateInvoice, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(inv),
  });
  if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
}
