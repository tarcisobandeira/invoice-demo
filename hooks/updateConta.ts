import type { UsuarioResponse } from "@/types/usuario";
import { ENDPOINTS } from "@/lib/api";
import { apiFetch } from "@/lib/mock";

// POST /update/usuario -> edita a própria conta (nome e, opcionalmente, senha).
// senha vazia = não altera a senha. O backend re-hasheia a senha quando enviada.
// Retorna o usuário atualizado (para refrescar a sessão).
export async function updateConta(
  id: number,
  nome: string,
  senha: string
): Promise<UsuarioResponse> {
  const res = await apiFetch(ENDPOINTS.updateConta, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, nome, senha: senha || null }),
  });
  if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
  return res.json() as Promise<UsuarioResponse>;
}
