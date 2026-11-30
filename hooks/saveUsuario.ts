import type { NovoUsuario } from "@/types/usuario";
import { ENDPOINTS } from "@/lib/api";
import { apiFetch } from "@/lib/mock";

// POST /cadastro/usuario -> cadastra um novo usuário.
// O backend recebe a entidade Usuarios e lê a senha crua do campo `senhaHash`,
// aplicando o hash (BCrypt) antes de gravar. Por isso a senha vai em `senhaHash`.
// `ativo: 1` garante que o usuário já nasce ativo (senão o login falha).
export async function saveUsuario(usuario: NovoUsuario): Promise<void> {
  const body = {
    login: usuario.login,
    nome: usuario.nome,
    perfil: usuario.perfil,
    senhaHash: usuario.senha, // senha crua; o backend hasheia
    ativo: 1,
  };
  const res = await apiFetch(ENDPOINTS.saveUsuario, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
}
