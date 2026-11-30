import { ENDPOINTS } from "@/lib/api";
import { apiFetch } from "@/lib/mock";
import {
  DEFAULT_EMPRESA_CONFIG,
  normalizeEmpresaConfig,
  type EmpresaConfig,
} from "@/types/empresaConfig";

// GET /lista/config/empresa -> config da empresa (exportador, embarque, banco, incoterms).
// Lança em caso de erro (para a tela de edição tratar).
export async function getEmpresaConfig(): Promise<EmpresaConfig> {
  const res = await apiFetch(ENDPOINTS.listConfigEmpresa);
  if (!res.ok) throw new Error(`Erro ${res.status}: ${res.statusText}`);
  const raw = (await res.json()) as Partial<EmpresaConfig>;
  return normalizeEmpresaConfig(raw);
}

// Versão à prova de falha para a geração dos PDFs: nunca lança — se o backend
// não responder, cai no default (que reproduz os valores que eram fixos).
// Assim uma indisponibilidade da config nunca impede gerar os documentos.
export async function getEmpresaConfigSafe(): Promise<EmpresaConfig> {
  try {
    return await getEmpresaConfig();
  } catch {
    return DEFAULT_EMPRESA_CONFIG;
  }
}
