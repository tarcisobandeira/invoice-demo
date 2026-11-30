// Prefixo de caminho quando o app é servido sob um subcaminho
// (ex.: https://exemplo.com/invoice). Vem de NEXT_PUBLIC_BASE_PATH e é "assado" no
// build. Vazio em desenvolvimento (app na raiz). Precisa bater com o `basePath`
// do next.config.ts.
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

// Prefixa um caminho de asset público (/logo.png -> /invoice/logo.png).
// Next NÃO prefixa automaticamente strings cruas (ex.: <img src>, URL do PDF),
// então usamos isso nesses pontos.
export function asset(path: string): string {
  return `${BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
}
