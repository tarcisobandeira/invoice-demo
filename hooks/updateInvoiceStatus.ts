import { ENDPOINTS } from "@/lib/api";
import { apiFetch } from "@/lib/mock";

// POST /update/invoice/status -> atualiza o status de conferência do invoice.
// Corpo { id, status }. status = null limpa o status (volta a "sem status").
export async function updateInvoiceStatus(id: number, status: string | null): Promise<void> {
  const res = await apiFetch(ENDPOINTS.updateInvoiceStatus, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, status }),
  });
  if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
}
