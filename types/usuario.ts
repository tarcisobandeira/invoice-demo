// Resposta do backend ao autenticar/consultar um usuário (sem a senha).
export interface UsuarioResponse {
  id: number;
  login: string;
  nome: string;
  perfil: string;
}

// Corpo enviado ao cadastrar um usuário. A senha vai em texto puro e o backend
// é quem faz o hash (BCrypt) — o front nunca hasheia.
export interface NovoUsuario {
  nome: string;
  login: string;
  senha: string;
  perfil: string;
}

// Usuário como retornado na listagem da administração. Inclui `ativo`
// (1 = ativo, 0 = inativo) para permitir ativar/desativar.
export interface UsuarioLista {
  id: number;
  login: string;
  nome: string;
  perfil: string;
  ativo: number;
}

// Perfis disponíveis. Interno e simples: um usuário comum e um administrador.
export const PERFIS = ["USUARIO", "ADMIN"] as const;
