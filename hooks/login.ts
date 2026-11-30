import type { UsuarioResponse } from "@/types/usuario";
import { apiUrl, ENDPOINTS } from "@/lib/api";

// POST /login -> autentica. Corpo { login, senha } (casa com Login_Response no
// backend). Retorna o usuário (Usuarios_Response) em 200; lança em 401/erro.
export async function login(loginStr: string, senha: string): Promise<UsuarioResponse> {
  const res = await fetch(apiUrl(ENDPOINTS.login), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ login: loginStr, senha }),
  });
  if (res.status === 401) throw new Error("Login ou senha inválidos.");
  if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
  return res.json() as Promise<UsuarioResponse>;
}
