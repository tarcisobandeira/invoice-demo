// Mapa NCM -> NALADI.
//
// O NALADI NÃO é derivável do NCM (é um código próprio de classificação).
// No escopo atual só existem dois NCMs em uso, então mantemos um mapa fixo
// aqui no frontend em vez de um campo no backend.
//
// Se aparecer um NCM fora desta lista, o NALADI fica vazio ("") e, por
// consequência, não é exibido no PDF da fatura.
export const NALADI_POR_NCM: Record<string, string> = {
  "4811.59.29": "4811.59.00",
  "3920.20.19": "3920.20.90",
};

// Retorna o NALADI correspondente ao NCM, ou "" quando o NCM não está mapeado.
export function naladiFromNcm(ncm: string): string {
  return NALADI_POR_NCM[(ncm || "").trim()] ?? "";
}
