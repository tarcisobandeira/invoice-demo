/**
 * Agrupa itens por uma chave, preservando a ordem da 1ª aparição de cada chave.
 * Base dos agrupamentos da Fatura, do Romaneio (paletes), do Excel e da reabertura de paletes na edição.
 */
export function agruparEmOrdem<T>(itens: T[], chave: (item: T) => string): T[][] {
  const grupos = new Map<string, T[]>();
  for (const item of itens) {
    const k = chave(item);
    const grupo = grupos.get(k);
    if (grupo) grupo.push(item);
    else grupos.set(k, [item]);
  }
  return [...grupos.values()];
}
