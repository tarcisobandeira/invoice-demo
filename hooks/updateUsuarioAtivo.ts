import { ENDPOINTS } from "@/lib/api";
import { apiFetch } from "@/lib/mock";

// POST /update/usuario/ativo -> ativa (1) ou desativa (0) um usuário.
// Um usuário inativo não consegue logar.
export async function updateUsuarioAtivo(id: number, ativo: number): Promise<void> {
  const res = await apiFetch(ENDPOINTS.updateUsuarioAtivo, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, ativo }),
  });
  if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
}
