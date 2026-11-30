// Checagem de coerência dos dados fictícios (npm run mock:checar).
// Toda referência precisa existir no cadastro de origem: o esperado é zero
// inconsistências. Sai com código 1 se encontrar alguma.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "lib", "mock", "data");
const ler = (n) => JSON.parse(readFileSync(join(DIR, `${n}.json`), "utf8"));

const meta = ler("meta");
const clientes = ler("clientes");
const enderecos = ler("enderecos");
const solfats = ler("solfats");
const usuarios = ler("usuarios");
const invoices = ler("invoices");
const empresa = ler("empresa");

const NALADI = new Set(["4811.59.29", "3920.20.19"]); // lib/naladi.ts
const STATUS = new Set([null, "APROVADO", "ERRADO", "REFAZER"]);

const problemas = [];
const erro = (msg) => problemas.push(msg);

// ── Cadastros ──
const porCod = new Map(clientes.map((c) => [c.codCliente, c]));
const porObj = new Map(clientes.map((c) => [c.objId, c]));
if (porCod.size !== clientes.length) erro("codCliente duplicado");
if (porObj.size !== clientes.length) erro("objId de cliente duplicado");

for (const e of enderecos) if (!porObj.has(e.objIdCliente)) erro(`endereço ${e.objId} sem cliente`);
for (const c of clientes) {
  if (!enderecos.some((e) => e.objIdCliente === c.objId)) erro(`cliente ${c.codCliente} sem endereço`);
  if (!c.usr_rut) erro(`cliente ${c.codCliente} sem documento`);
}

const solfatPorId = new Map(solfats.map((s) => [s.id, s]));
if (solfatPorId.size !== solfats.length) erro("id de solfat duplicado");
for (const s of solfats) {
  const c = porCod.get(s.codCliente);
  if (!c) erro(`solfat ${s.id} com cliente inexistente`);
  else if (s.clientes?.objId !== c.objId) erro(`solfat ${s.id} com cliente embutido diferente`);
  if (!NALADI.has(s.classificacaoFiscal)) erro(`solfat ${s.id} com NCM sem NALADI`);
  if (!["KG", "M2"].includes(s.unidadeCusto)) erro(`solfat ${s.id} com unidade inválida`);
  if (s.pBruto <= s.pLiquido) erro(`solfat ${s.id} com peso bruto <= líquido`);
  if (s.dtEmissao > meta.dataReferencia) erro(`solfat ${s.id} emitido no futuro`);
}

const logins = new Set(usuarios.map((u) => u.login));
const demo = usuarios.find((u) => u.login === "demo");
if (!demo || demo.perfil !== "ADMIN" || demo.ativo !== 1) erro("usuário demo ausente, inativo ou sem ADMIN");

// ── Invoices ──
const usoSolfat = new Map();
const exps = new Set();
for (const inv of invoices) {
  const tag = `invoice ${inv.numeroExp}`;
  if (exps.has(inv.numeroExp)) erro(`${tag} duplicado`);
  exps.add(inv.numeroExp);
  if (!STATUS.has(inv.status)) erro(`${tag} com status inválido`);
  for (const a of [inv.criadoPor, inv.alteradoPor]) if (!logins.has(a)) erro(`${tag} com autor ${a} inexistente`);
  if (inv.alteradoEm < inv.criadoEm) erro(`${tag} alterado antes de criado`);
  if (inv.criadoEm.slice(0, 10) > meta.dataReferencia) erro(`${tag} criado no futuro`);

  let p;
  try {
    p = JSON.parse(inv.payload);
  } catch {
    erro(`${tag} com payload inválido`);
    continue;
  }
  if (p.numeroExp !== inv.numeroExp || p.modal.expNumero !== inv.numeroExp) erro(`${tag} com Nº EXP divergente no payload`);
  if (p.geradoEm !== inv.alteradoEm) erro(`${tag} com geradoEm diferente de alteradoEm`);
  const cli = porObj.get(p.modal.objIdCliente);
  if (!cli) erro(`${tag} com cliente inexistente`);
  else {
    if (p.modal.importadorNome !== cli.razaoSocial) erro(`${tag} com importador diferente do cliente`);
    const locais = enderecos
      .filter((e) => e.objIdCliente === cli.objId)
      .map((e) => `${e.cidade} - ${e.pais}`);
    if (!locais.includes(p.modal.localDesembarque)) erro(`${tag} com desembarque fora dos endereços do cliente`);
  }
  if (!p.linhas?.length) erro(`${tag} sem linhas`);
  const idsDoInvoice = new Set(p.linhas.map((l) => l.solfatId));
  for (const l of p.linhas) {
    const s = solfatPorId.get(l.solfatId);
    if (!s) {
      erro(`${tag} com solfat ${l.solfatId} inexistente`);
      continue;
    }
    if (cli && s.codCliente !== cli.codCliente) erro(`${tag} com solfat ${s.id} de outro cliente`);
    if (s.dtEmissao > inv.criadoEm.slice(0, 10)) erro(`${tag} usa solfat ${s.id} emitido depois`);
    if (!idsDoInvoice.has(Number(l.paleteId.slice(1)))) erro(`${tag} com palete ${l.paleteId} fora do invoice`);
    if (!/^\d+(\.\d{3})*,\d{2,4}$/.test(l.usd)) erro(`${tag} com USD fora do formato pt-BR: ${l.usd}`);
    usoSolfat.set(s.id, (usoSolfat.get(s.id) ?? 0) + 1);
  }
}
for (const [id, n] of usoSolfat) if (n > 1) erro(`solfat ${id} usado em ${n} invoices`);

if (!empresa.exportador?.length || !empresa.dadosBancarios?.length) erro("config da empresa incompleta");

// ── Resumo ──
const conta = (lista, chave) =>
  lista.reduce((acc, x) => ((acc[chave(x)] = (acc[chave(x)] ?? 0) + 1), acc), {});
const livres = (c) => solfats.filter((s) => s.codCliente === c.codCliente && !usoSolfat.has(s.id)).length;

console.log("clientes", clientes.length, "| endereços", enderecos.length, "| solfats", solfats.length,
  "| usuários", usuarios.length, "| invoices", invoices.length);
console.log("solfats já usados em EXP:", usoSolfat.size, "| livres:", solfats.length - usoSolfat.size);
console.log("solfats (usados/total) por cliente:",
  clientes.map((c) => `${c.codCliente}:${solfats.filter((s) => s.codCliente === c.codCliente).length - livres(c)}/${solfats.filter((s) => s.codCliente === c.codCliente).length}`).join(" "));
console.log("status:", conta(invoices, (i) => i.status ?? "sem status"));
console.log("invoices por mês:", conta(invoices, (i) => i.criadoEm.slice(0, 7)));
console.log("editados depois de criados:", invoices.filter((i) => i.alteradoEm !== i.criadoEm).length);
console.log(`\ninconsistências: ${problemas.length}`);
for (const p of problemas.slice(0, 30)) console.log(" -", p);
process.exit(problemas.length ? 1 : 0);
