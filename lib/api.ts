// ── Documento geral das conexões com o backend ───────────────────────────────
// Fonte única do endereço principal e dos caminhos de todos os endpoints.
// Ao mudar de ambiente (produção, homologação), basta ajustar aqui — ou definir
// NEXT_PUBLIC_API_URL no .env, que tem prioridade sobre o padrão local.

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "http://localhost:8080";

// Registro central dos endpoints (caminhos relativos ao API_BASE_URL).
export const ENDPOINTS = {
  clientes: "/lista/clientes",       // GET  — lista de clientes
  solfat: "/lista/solfat",           // GET  — solfats (filtra por cliente/datas)
  enderecos: "/lista/enderecos",     // GET  — endereços de um cliente
  invoiceList: "/lista/invoice",     // GET  — invoices salvos
  invoiceByExp: "/get/invoice",      // GET  — snapshot por Nº EXP (?numeroExp=)
  nextExp: "/get/nextNumb",          // GET  — próximo Nº EXP (texto puro)
  saveInvoice: "/save/invoice",      // POST — grava o snapshot da fatura
  updateInvoice: "/update/invoice",  // POST — atualiza um invoice existente (edição)
  updateInvoiceStatus: "/update/invoice/status", // POST — { id, status } atualiza o status
  saveUsuario: "/cadastro/usuario",  // POST — cadastra usuário (backend hasheia a senha)
  listUsuarios: "/listar/usuario",   // GET  — lista usuários
  usuarioById: "/get/usuario",       // GET  — usuário por id (?id=)
  updateUsuario: "/update/usuario",  // POST — atualiza usuário
  updateUsuarioAtivo: "/update/usuario/ativo", // POST — { id, ativo } ativa/desativa
  updateConta: "/update/usuario",    // POST — { id, nome, senha? } edita a própria conta
  login: "/login",                   // POST — autentica (login, senha)
  solfatsUsados: "/solfat/usados",   // POST — { ids } -> [{ solfatId, exps[] }]
  listConfigEmpresa: "/lista/config/empresa",   // GET  — config da empresa (PDFs)
  updateConfigEmpresa: "/update/config/empresa", // POST — salva a config da empresa
} as const;

// Monta a URL completa a partir de um caminho ("/lista/clientes" ou "lista/clientes").
export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
