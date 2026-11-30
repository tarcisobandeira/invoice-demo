/**
 * apiFetch(path, init): ponto único de acesso à API.
 * - Demo ligado (padrão; NEXT_PUBLIC_DEMO=false desliga): responde com os JSONs
 *   de lib/mock/data, com atraso de rede simulado. Devolve um Response de
 *   verdade, então as telas continuam usando res.ok / res.json() / res.text().
 * - Demo desligado: fetch(apiUrl(path)) contra o backend real.
 */
import meta from "./data/meta.json";
import { apiUrl, ENDPOINTS } from "@/lib/api";

export const IS_DEMO = process.env.NEXT_PUBLIC_DEMO !== "false";
const DELAY_MS = 300;

type Registro = Record<string, unknown>;
type Rota = (params: URLSearchParams, init?: RequestInit) => Promise<unknown>;

// ── Datas vivas: desloca toda data ISO pela diferença entre a referência e hoje ──
const RE_DATA = /^(\d{4})-(\d{2})-(\d{2})((?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?)$/;
const SENTINELAS = new Set(["2000-01-01"]); // "valores vazios" do backend, se houver

function diasDesdeReferencia(): number {
  const [y, m, d] = meta.dataReferencia.split("-").map(Number);
  const h = new Date();
  return Math.round(
    (Date.UTC(h.getFullYear(), h.getMonth(), h.getDate()) - Date.UTC(y, m - 1, d)) / 86_400_000
  );
}

function deslocarData(valor: string, dias: number): string {
  const r = RE_DATA.exec(valor);
  if (!r) return valor;
  const [, y, m, d, resto] = r;
  if (SENTINELAS.has(`${y}-${m}-${d}`)) return valor;
  return new Date(Date.UTC(+y, +m - 1, +d + dias)).toISOString().slice(0, 10) + resto;
}

function deslocarDatas<T>(dado: T, dias: number): T {
  if (dias === 0) return dado;
  if (typeof dado === "string") {
    // Invoice.payload é JSON guardado numa string: desloca as datas lá dentro também.
    if (dado.startsWith("{")) {
      try {
        return JSON.stringify(deslocarDatas(JSON.parse(dado), dias)) as T;
      } catch {
        return dado;
      }
    }
    return deslocarData(dado, dias) as T;
  }
  if (Array.isArray(dado)) return dado.map((v) => deslocarDatas(v, dias)) as T;
  if (dado && typeof dado === "object") {
    return Object.fromEntries(
      Object.entries(dado).map(([k, v]) => [k, deslocarDatas(v, dias)])
    ) as T;
  }
  return dado;
}

// ── Carga dos JSONs ──────────────────────────────────────────────────────────
// Import dinâmico: fora do demo os JSONs nunca são baixados. As datas já saem
// deslocadas, então filtros por data (solfat) comparam com o calendário de hoje.
const cache = new Map<string, Promise<unknown>>();

interface InvoiceMock {
  numeroExp: string;
  criadoEm: string;
  payload: string;
}

// O Nº EXP ("NNN/AAAA") recomeça a cada ano. Depois do deslocamento as datas
// podem cruzar a virada do ano, então renumera pelo ano do criadoEm já
// deslocado e repete o número dentro do payload.
function renumerarExps(invoices: InvoiceMock[]): InvoiceMock[] {
  const seq: Record<string, number> = {};
  const ordem = [...invoices].sort((a, b) => a.criadoEm.localeCompare(b.criadoEm));
  for (const inv of ordem) {
    const ano = inv.criadoEm.slice(0, 4);
    seq[ano] = (seq[ano] ?? 0) + 1;
    inv.numeroExp = `${String(seq[ano]).padStart(3, "0")}/${ano}`;
    try {
      const p = JSON.parse(inv.payload);
      p.numeroExp = inv.numeroExp;
      if (p.modal) p.modal.expNumero = inv.numeroExp;
      inv.payload = JSON.stringify(p);
    } catch {
      // payload inválido: mantém como veio
    }
  }
  return invoices;
}

const POS_CARGA: Record<string, (dados: never) => unknown> = { invoices: renumerarExps };

function carregar<T = Registro[]>(nome: string): Promise<T> {
  if (!cache.has(nome)) {
    cache.set(
      nome,
      import(`./data/${nome}.json`).then((m) => {
        const dados = deslocarDatas(m.default, diasDesdeReferencia());
        return POS_CARGA[nome] ? POS_CARGA[nome](dados as never) : dados;
      })
    );
  }
  // Cópia: a tela pode mutar o que recebe sem estragar o cache.
  return cache.get(nome)!.then((d) => structuredClone(d) as T);
}

const texto = (v: unknown) => String(v ?? "").trim();

const filtrarPor =
  (nome: string, campo: string, param: string): Rota =>
  async (params) => {
    const lista = await carregar(nome);
    const valor = params.get(param);
    return valor ? lista.filter((item) => texto(item[campo]) === valor) : lista;
  };

// Próximo Nº EXP ("NNN/AAAA"): maior número do ano corrente + 1.
async function proximoExp(): Promise<Response> {
  const ano = new Date().getFullYear();
  const invoices = await carregar<InvoiceMock[]>("invoices");
  const max = invoices.reduce((acc, inv) => {
    const [n, a] = inv.numeroExp.split("/");
    return Number(a) === ano ? Math.max(acc, Number(n) || 0) : acc;
  }, 0);
  const corpo = `${String(max + 1).padStart(3, "0")}/${ano}`;
  return new Response(corpo, { status: 200, headers: { "Content-Type": "text/plain" } });
}

// POST /solfat/usados { ids } -> [{ solfatId, exps[] }], derivado dos payloads salvos.
async function solfatsUsados(_: URLSearchParams, init?: RequestInit) {
  let ids: number[] = [];
  try {
    ids = (JSON.parse(String(init?.body ?? "{}")) as { ids?: number[] }).ids ?? [];
  } catch {
    // corpo inválido: nenhum id
  }
  const pedidos = new Set(ids);
  const usados = new Map<number, Set<string>>();
  for (const inv of await carregar<InvoiceMock[]>("invoices")) {
    let linhas: { solfatId: number }[] = [];
    try {
      linhas = (JSON.parse(inv.payload) as { linhas?: { solfatId: number }[] }).linhas ?? [];
    } catch {
      continue;
    }
    for (const { solfatId } of linhas) {
      if (!pedidos.has(solfatId)) continue;
      if (!usados.has(solfatId)) usados.set(solfatId, new Set());
      usados.get(solfatId)!.add(inv.numeroExp);
    }
  }
  return [...usados].map(([solfatId, exps]) => ({ solfatId, exps: [...exps] }));
}

// Solfats de um cliente, com filtro opcional por data de emissão (AAAA-MM-DD).
const solfats: Rota = async (params) => {
  const cod = params.get("codCliente");
  const de = params.get("dtEmissaoAfter");
  const ate = params.get("dtEmissaoBefore");
  return (await carregar("solfats")).filter((s) => {
    const dt = texto(s.dtEmissao).slice(0, 10);
    return (
      (!cod || texto(s.codCliente) === cod) && (!de || dt >= de) && (!ate || dt <= ate)
    );
  });
};

const exato = (p: string) => new RegExp(`^${p.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}$`);

/** Rotas GET. A primeira que casar vence. Handler que devolve undefined = 404. */
const ROTAS: [RegExp, Rota][] = [
  [exato(ENDPOINTS.clientes), () => carregar("clientes")],
  [exato(ENDPOINTS.solfat), solfats],
  [exato(ENDPOINTS.enderecos), filtrarPor("enderecos", "objIdCliente", "objIdCliente")],
  [exato(ENDPOINTS.invoiceList), () => carregar("invoices")],
  [
    exato(ENDPOINTS.invoiceByExp),
    async (p) =>
      (await carregar("invoices")).find((i) => texto(i.numeroExp) === p.get("numeroExp")),
  ],
  [exato(ENDPOINTS.nextExp), proximoExp],
  [exato(ENDPOINTS.listUsuarios), () => carregar("usuarios")],
  [
    exato(ENDPOINTS.usuarioById),
    async (p) => (await carregar("usuarios")).find((u) => texto(u.id) === p.get("id")),
  ],
  [exato(ENDPOINTS.listConfigEmpresa), () => carregar<Registro>("empresa")],
];

/** POSTs que só consultam: respondem como leitura e não disparam o aviso de escrita. */
const LEITURAS_POST: [RegExp, Rota][] = [[exato(ENDPOINTS.solfatsUsados), solfatsUsados]];

// ── Escritas: nada é gravado; ecoa o corpo + id do path e avisa a página ──────
export const EVENTO_ESCRITA_DEMO = "demo:escrita";

function respostaEscrita(path: string, init?: RequestInit): unknown {
  let corpo: Registro = {};
  if (typeof init?.body === "string") {
    try {
      corpo = JSON.parse(init.body);
    } catch {
      // FormData etc.
    }
  }
  const id = path.match(/\/(\d+)(?:\/|$)/)?.[1];
  return { ...corpo, ...(id ? { id: Number(id) } : {}) };
}

function esperar(ms: number, signal?: AbortSignal | null) {
  return new Promise<void>((resolve, reject) => {
    const abortar = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    if (signal?.aborted) return abortar();
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abortar);
      resolve();
    }, ms);
    signal?.addEventListener("abort", abortar, { once: true });
  });
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

async function responder(rota: Rota, params: URLSearchParams, init?: RequestInit) {
  const dados = await rota(params, init);
  if (dados instanceof Response) return dados;
  if (dados === undefined) return json({ message: "Não encontrado" }, 404);
  return json(dados);
}

async function mockFetch(path: string, init?: RequestInit): Promise<Response> {
  await esperar(DELAY_MS, init?.signal);
  const url = new URL(path, "http://demo.local");
  const metodo = (init?.method ?? "GET").toUpperCase();
  const rotas = metodo === "GET" ? ROTAS : LEITURAS_POST;

  for (const [padrao, rota] of rotas) {
    if (padrao.test(url.pathname)) return responder(rota, url.searchParams, init);
  }

  if (metodo !== "GET") {
    // Guarda para quando apiFetch roda no servidor (sem window).
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(EVENTO_ESCRITA_DEMO, { detail: { metodo, path: url.pathname } })
      );
    }
    return json(respostaEscrita(url.pathname, init));
  }

  console.warn(`[demo] rota sem mock: ${metodo} ${url.pathname}`);
  return json({ message: "Rota não disponível no modo demo" }, 404);
}

export function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  if (IS_DEMO) return mockFetch(path, init);
  return fetch(apiUrl(path), init);
}
