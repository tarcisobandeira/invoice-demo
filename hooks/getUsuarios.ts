import type { UsuarioLista } from "@/types/usuario";
import { ENDPOINTS } from "@/lib/api";
import { apiFetch } from "@/lib/mock";

// GET /listar/usuario -> lista todos os usuários (para a administração).
export async function getUsuarios(): Promise<UsuarioLista[]> {
  const res = await apiFetch(ENDPOINTS.listUsuarios);
  if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
  return res.json() as Promise<UsuarioLista[]>;
}
