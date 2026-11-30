import { ENDPOINTS } from "@/lib/api";
import { apiFetch } from "@/lib/mock";
import type { EmpresaConfig } from "@/types/empresaConfig";

// POST /update/config/empresa -> salva a config da empresa.
export async function saveEmpresaConfig(config: EmpresaConfig): Promise<void> {
  const res = await apiFetch(ENDPOINTS.updateConfigEmpresa, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(config),
  });
  if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
}
