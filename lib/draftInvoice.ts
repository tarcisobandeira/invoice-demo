// Rascunhos de invoice guardados no navegador (localStorage) quando o envio ao
// backend falha (ex.: sem conexão). Ficam pendentes para reenvio posterior.

export interface DraftInvoice {
  numeroExp: string;
  payload: string; // JSON serializado (InvoicePayload)
  versaoTemplate: number;
  alteradoEm: string;
  alteradoPor: string | null;
  criadoPor: string | null; // usado só no reenvio de um "novo"
  tipo: "novo" | "edicao";
  salvoEm: string; // quando o rascunho foi guardado (ISO)
}

const KEY = "invoiceDrafts";

export function getDrafts(): DraftInvoice[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as DraftInvoice[]) : [];
  } catch {
    return [];
  }
}

// Guarda (ou substitui) o rascunho de um Nº EXP. Retorna false se o navegador
// recusar gravar (navegação privada, cota cheia).
export function saveDraft(d: DraftInvoice): boolean {
  if (typeof window === "undefined") return false;
  const drafts = getDrafts().filter((x) => x.numeroExp !== d.numeroExp);
  drafts.push(d);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(drafts));
    return true;
  } catch {
    return false;
  }
}

export function removeDraft(numeroExp: string): void {
  if (typeof window === "undefined") return;
  const drafts = getDrafts().filter((x) => x.numeroExp !== numeroExp);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(drafts));
  } catch {
    // sem storage não há rascunho para remover
  }
}
