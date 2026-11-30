import type { UsuarioResponse } from "@/types/usuario";
import { IS_DEMO } from "@/lib/mock";

// Sessão simples, sem token: guarda o usuário logado no localStorage.
// Persiste entre reloads e é compartilhada entre as páginas. Como é programa
// interno e sem exigência de segurança, isso basta por enquanto.

const KEY = "usuarioLogado";

// Modo demo: o visitante já entra logado com o perfil de maior acesso, sem ler
// nem gravar o localStorage. Também é devolvido no servidor, para o HTML já vir
// desenhado como logado (sem piscar "Entrar" nem erro de hidratação).
// Precisa bater com o usuário "demo" de lib/mock/data/usuarios.json.
export const USUARIO_DEMO: UsuarioResponse = {
  id: 1,
  login: "demo",
  nome: "Usuário Demo",
  perfil: "ADMIN",
};

export function getUsuarioLogado(): UsuarioResponse | null {
  if (IS_DEMO) return USUARIO_DEMO;
  if (typeof window === "undefined") return null; // SSR
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as UsuarioResponse) : null;
  } catch {
    return null;
  }
}

// Lança se o storage recusar: o login precisa mostrar o erro em vez de "entrar"
// e cair de volta na tela de login sem explicação.
export function setUsuarioLogado(u: UsuarioResponse): void {
  if (IS_DEMO) return;
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(u));
}

export function logout(): void {
  if (IS_DEMO) return;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // storage indisponível: não há sessão gravada para apagar
  }
}
