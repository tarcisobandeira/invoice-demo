// Gera os dados fictícios da demo em lib/mock/data (npm run mock:gerar).
// Semente fixa: rodar de novo produz exatamente os mesmos arquivos. Cada bloco
// tem a própria semente, para que mudar um bloco não altere os anteriores.
// As datas giram em torno de DATA_REF; o apiFetch as desloca até "hoje".

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DATA_REF = "2026-11-29";
const SEMENTE = 20261129;
const SAIDA = join(dirname(fileURLToPath(import.meta.url)), "..", "lib", "mock", "data");

function criarRandom(semente) {
  // mulberry32
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rnd = criarRandom(SEMENTE);
const entre = (min, max) => min + Math.floor(rnd() * (max - min + 1));
const real = (min, max) => min + rnd() * (max - min);
const escolher = (lista) => lista[Math.floor(rnd() * lista.length)];
const chance = (p) => rnd() < p;
const arred = (n, casas = 0) => Math.round(n * 10 ** casas) / 10 ** casas;
const pad = (n, t) => String(n).padStart(t, "0");

const DIA = 86_400_000;
const REF = Date.parse(`${DATA_REF}T00:00:00Z`); // UTC usado só como relógio "de parede"
const dataIso = (ms) => new Date(ms).toISOString().slice(0, 10);
const dataHoraIso = (ms) => new Date(ms).toISOString().slice(0, 19);
// Empurra para o próximo dia útil (seg–sex).
function diaUtil(ms) {
  const d = new Date(ms).getUTCDay();
  return d === 6 ? ms + 2 * DIA : d === 0 ? ms + DIA : ms;
}
// Horário comercial em minutos "redondos" a partir da meia-noite de `dia`.
const horario = (dia) => dia + entre(8 * 60, 17 * 60 + 30) * 60_000 + entre(0, 59) * 1000;

const usdBr = (n) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 });

function salvar(nome, dados) {
  writeFileSync(join(SAIDA, `${nome}.json`), JSON.stringify(dados, null, 2) + "\n");
  console.log(`${nome}.json`.padEnd(18), Array.isArray(dados) ? `${dados.length} registros` : "");
}

// ═══ Bloco 1 — prioridade alta: clientes, endereços, catálogo e solfats ═══════

const PAISES = {
  Chile: {
    doc: () => `76.${pad(entre(100, 999), 3)}.${pad(entre(100, 999), 3)}-${entre(0, 9)}`,
    fone: (ddd) => `+56 ${ddd} ${entre(2200, 2999)} ${pad(entre(0, 9999), 4)}`,
    cep: () => pad(entre(1000000, 9999999), 7),
    via: "Marítimo",
  },
  Argentina: {
    doc: () => `30-${entre(50000000, 71999999)}-${entre(0, 9)}`,
    fone: (ddd) => `+54 ${ddd} ${entre(4000, 4999)}-${pad(entre(0, 9999), 4)}`,
    cep: () => `S${entre(2000, 2999)}${escolher(["ABC", "DEF", "GHJ"])}`,
    via: "Rodoviário",
  },
  Uruguay: {
    doc: () => `21 ${pad(entre(100000, 999999), 6)} 00${entre(10, 19)}`,
    fone: (ddd) => `+598 ${ddd} ${entre(200, 999)} ${pad(entre(0, 9999), 4)}`,
    cep: () => pad(entre(11000, 15999), 5),
    via: "Rodoviário",
  },
  Paraguay: {
    doc: () => `800${pad(entre(10000, 99999), 5)}-${entre(0, 9)}`,
    fone: (ddd) => `+595 ${ddd} ${entre(200, 999)} ${pad(entre(0, 999), 3)}`,
    cep: () => pad(entre(1000, 2999), 4),
    via: "Rodoviário",
  },
  Perú: {
    doc: () => `20${pad(entre(100000000, 999999999), 9)}`,
    fone: (ddd) => `+51 ${ddd} ${entre(200, 799)} ${pad(entre(0, 9999), 4)}`,
    cep: () => pad(entre(15000, 15999), 5),
    via: "Marítimo",
  },
  Colombia: {
    doc: () => `900.${pad(entre(100, 999), 3)}.${pad(entre(100, 999), 3)}-${entre(0, 9)}`,
    fone: (ddd) => `+57 ${ddd} ${entre(200, 799)} ${pad(entre(0, 9999), 4)}`,
    cep: () => pad(entre(50000, 89999), 6),
    via: "Marítimo",
  },
  Bolivia: {
    doc: () => `10${pad(entre(10000000, 99999999), 8)}`,
    fone: (ddd) => `+591 ${ddd} ${entre(200, 299)} ${pad(entre(0, 9999), 4)}`,
    cep: () => "",
    via: "Rodoviário",
  },
};

// Importadores inventados. `seg` liga o cliente aos produtos que ele compraria.
const CLIENTES_BASE = [
  { razao: "Lácteos Río de la Plata S.R.L.", nome: "Lácteos RDP", pais: "Uruguay", seg: "lacteos", ddd: "2",
    locais: [["Montevideo", "Av. Gral. Rivera 3480"], ["Canelones", "Ruta 5 km 32,500"]] },
  { razao: "Alimentos del Pacífico S.A.", nome: "Alipac", pais: "Chile", seg: "alimentos", ddd: "2",
    locais: [["Santiago", "Av. Américo Vespucio 1250, Quilicura"], ["San Antonio", "Camino Lo Gallardo 880"]] },
  { razao: "Conservas Andinas S.A.", nome: "Conservas Andinas", pais: "Perú", seg: "conservas", ddd: "1",
    locais: [["Lima", "Av. Argentina 2715, Cercado"], ["Callao", "Av. Néstor Gambetta 6420"], ["Chimbote", "Zona Industrial Gran Trapecio Mz. B"]] },
  { razao: "Golosinas La Pampa S.A.", nome: "La Pampa", pais: "Argentina", seg: "golosinas", ddd: "341",
    locais: [["Rosario", "Av. Circunvalación 25 de Mayo 4100"]] },
  { razao: "Cafetera del Valle S.A.S.", nome: "Café del Valle", pais: "Colombia", seg: "cafe", ddd: "604",
    locais: [["Medellín", "Carrera 50 # 12 Sur-45"], ["Cartagena", "Zona Franca La Candelaria, Bodega 14"]] },
  { razao: "Galletitas Mburucuyá S.A.", nome: "Mburucuyá", pais: "Paraguay", seg: "galletas", ddd: "21",
    locais: [["Asunción", "Av. Artigas 3950"], ["Luque", "Ruta Luque–San Bernardino km 4"]] },
  { razao: "Snacks Altiplano S.R.L.", nome: "Altiplano", pais: "Bolivia", seg: "snacks", ddd: "2",
    locais: [["El Alto", "Av. Juan Pablo II 2850, Zona Industrial"], ["Santa Cruz de la Sierra", "Parque Industrial PI-12"]] },
  { razao: "Higiene Austral SpA", nome: "Higiene Austral", pais: "Chile", seg: "higiene", ddd: "41",
    locais: [["Concepción", "Camino a Penco 1720"]] },
  { razao: "Molinos del Sur S.A.", nome: "Molinos del Sur", pais: "Argentina", seg: "molinos", ddd: "351",
    locais: [["Córdoba", "Ruta Nacional 9 km 695"], ["Villa María", "Bv. Sarmiento 1540"]] },
  { razao: "Bebidas Costa Verde S.A.C.", nome: "Costa Verde", pais: "Perú", seg: "bebidas", ddd: "54",
    locais: [["Arequipa", "Parque Industrial Mz. F Lote 7"], ["Lima", "Av. Separadora Industrial 1985, Ate"]] },
  { razao: "Cosmética Oriental S.A.", nome: "Cosmética Oriental", pais: "Uruguay", seg: "cosmetica", ddd: "2",
    locais: [["Montevideo", "Camino Carrasco 6120"]] },
  { razao: "Panificadora Caribe S.A.S.", nome: "Pan Caribe", pais: "Colombia", seg: "panificados", ddd: "605",
    locais: [["Barranquilla", "Vía 40 # 73-290"], ["Santa Marta", "Km 3 Vía Ciénaga, Bodega 2"]] },
];

// Catálogo de embalagens flexíveis. g = gramatura (g/m²), un = área por unidade (m²).
const PAPEL = "4811.59.29";
const FILME = "3920.20.19";
const PRODUTOS = [
  ["EMB-0101", "LAM. PAPEL/AL/PE TAPA YOGURT 0,32M", PAPEL, "KG", 95, 0.006, ["lacteos"]],
  ["EMB-0102", "LAM. PAPEL/PE SACHE AZUCAR 0,48M", PAPEL, "KG", 70, 0.004, ["cafe", "alimentos"]],
  ["EMB-0103", "LAM. PAPEL/AL/PE STICK CAFE 0,60M", PAPEL, "KG", 88, 0.003, ["cafe"]],
  ["EMB-0104", "PAPEL ENCERADO GALLETITA 0,72M", PAPEL, "KG", 45, 0.03, ["galletas", "panificados"]],
  ["EMB-0105", "LAM. PAPEL/PE HARINA 1KG 0,90M", PAPEL, "KG", 110, 0.09, ["molinos"]],
  ["EMB-0106", "LAM. PAPEL/AL MANTEQUILLA 0,40M", PAPEL, "M2", 60, 0.02, ["lacteos"]],
  ["EMB-0107", "LAM. PAPEL/PE SOBRE TOALLITA 0,52M", PAPEL, "M2", 75, 0.012, ["higiene", "cosmetica"]],
  ["EMB-0108", "LAM. PAPEL/AL/PE SOPA DESHIDRATADA 0,64M", PAPEL, "KG", 92, 0.025, ["alimentos", "conservas"]],
  ["EMB-0201", "BOPP METALIZADO SNACK 0,62M", FILME, "KG", 40, 0.05, ["snacks"]],
  ["EMB-0202", "BOPP TRANSP. GALLETITA 0,48M", FILME, "KG", 30, 0.035, ["galletas", "molinos"]],
  ["EMB-0203", "BOPP PERLADO HELADO 0,36M", FILME, "KG", 35, 0.018, ["lacteos", "golosinas"]],
  ["EMB-0204", "BOPP MATE ETIQUETA BOTELLA 0,70M", FILME, "M2", 38, 0.015, ["bebidas", "conservas"]],
  ["EMB-0205", "BOPP/BOPP MET. CHOCOLATE 0,42M", FILME, "KG", 50, 0.012, ["golosinas"]],
  ["EMB-0206", "BOPP CAFE MOLIDO 250G 0,58M", FILME, "KG", 62, 0.04, ["cafe"]],
  ["EMB-0207", "BOPP SHAMPOO SACHE 0,44M", FILME, "M2", 55, 0.008, ["higiene", "cosmetica"]],
  ["EMB-0208", "BOPP TERMOCONTRAIBLE PACK 0,80M", FILME, "KG", 45, 0.12, ["bebidas"]],
  ["EMB-0209", "BOPP METALIZADO CARAMELO 0,30M", FILME, "KG", 25, 0.004, ["golosinas", "snacks"]],
  ["EMB-0210", "BOPP TRANSP. PAN DE MOLDE 0,52M", FILME, "KG", 35, 0.11, ["panificados", "molinos"]],
  ["EMB-0211", "BOPP ETIQUETA CONSERVA 0,26M", FILME, "M2", 40, 0.02, ["conservas", "alimentos"]],
  ["EMB-0212", "BOPP MATE CREMA FACIAL 0,34M", FILME, "M2", 48, 0.006, ["cosmetica"]],
].map(([codItem, descricao, ncm, unidade, g, un, segs]) => ({ codItem, descricao, ncm, unidade, g, un, segs }));

const PRAZOS = ["30", "45", "60", "90", "120"];
const INCOTERM_POR_VIA = { Marítimo: ["FOB", "CFR", "CIF"], Rodoviário: ["CPT", "DAP", "FCA"] };

let objId = 1000;
let objIdEndereco = 5000;
const clientes = [];
const enderecos = [];
const perfis = []; // dados comerciais por cliente (não vão para o JSON de clientes)

CLIENTES_BASE.forEach((c, i) => {
  const p = PAISES[c.pais];
  const dominio = c.nome.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "") + ".example";
  const cliente = {
    objId: ++objId,
    codCliente: 3101 + i * 7,
    razaoSocial: c.razao.toUpperCase(),
    nome: c.nome,
    documento: "",
    inscEst: "ISENTO",
    email: `compras@${dominio}`,
    emailCobranca: `cuentasporpagar@${dominio}`,
    telefone: p.fone(c.ddd),
    fax: chance(0.3) ? p.fone(c.ddd) : "",
    tipoCliente: "EXTERIOR",
    usr_rut: p.doc(),
  };
  cliente.documento = cliente.usr_rut;
  clientes.push(cliente);

  const ends = c.locais.map(([cidade, endereco]) => ({
    objId: ++objIdEndereco,
    objIdCliente: cliente.objId,
    endereco,
    pais: c.pais.toUpperCase(),
    cidade: cidade.toUpperCase(),
    cep: p.cep(),
  }));
  enderecos.push(...ends);

  // Tabela de preço do cliente: um preço por produto do segmento.
  const produtos = PRODUTOS.filter((pr) => pr.segs.includes(c.seg)).map((pr) => ({
    ...pr,
    preco: pr.unidade === "KG" ? arred(real(3.2, 11.8), 2) : arred(real(0.08, 0.34), 3),
    codFornecedor: `${c.nome.slice(0, 3).toUpperCase().normalize("NFD").replace(/[^A-Z]/g, "")}-${pad(entre(1000, 9999), 5)}`,
  }));
  const via = p.via;
  perfis.push({
    cliente,
    ends,
    produtos,
    via,
    incoterm: escolher(INCOTERM_POR_VIA[via]),
    prazo: escolher(PRAZOS),
    poSap: chance(0.5), // estilo do nº da ordem de compra do cliente
  });
});

// Packings: ~8 embarques por cliente desde o começo do ano (~325 dias), de 3–4 itens cada.
const packings = [];
for (const perfil of perfis) {
  const n = entre(7, 9);
  const passo = 325 / n;
  for (let k = 0; k < n; k++) {
    const diasAtras = Math.max(2, Math.round(325 - k * passo - real(0, passo * 0.7)));
    packings.push({ perfil, dia: diaUtil(REF - diasAtras * DIA) });
  }
  // Embarque recente, ainda sem EXP: é o que aparece livre na tela inicial.
  packings.push({ perfil, dia: Math.min(diaUtil(REF - entre(3, 12) * DIA), REF - DIA) });
}
packings.sort((a, b) => a.dia - b.dia || a.perfil.cliente.objId - b.perfil.cliente.objId);

const solfats = [];
let nPacking = 41250;
let nSolFat = 86400;
let numPedido = 5800;
const seqOp = {};
const seqComessa = {};
for (const pk of packings) {
  const { perfil } = pk;
  pk.nPacking = ++nPacking;
  pk.numPedido = `PV-${++numPedido}`;
  pk.ordemCompra = chance(0.1)
    ? ""
    : perfil.poSap
      ? `45${pad(entre(0, 99999999), 8)}`
      : `OC ${new Date(pk.dia).getUTCFullYear()}-${pad(entre(1, 999), 4)}`;
  pk.solfats = [];
  const itens = entre(3, 4);
  const aa = String(new Date(pk.dia).getUTCFullYear()).slice(2);
  const aamm = dataIso(pk.dia).slice(2, 7).replace("-", "");
  for (let j = 0; j < itens; j++) {
    const pr = perfil.produtos[j % perfil.produtos.length];
    const qtdBobina = entre(8, 48);
    const kgBobina = real(22, 85);
    const pLiquido = arred(qtdBobina * kgBobina, 1);
    const qPallets = Math.ceil(qtdBobina / entre(8, 14));
    const m2 = Math.round((pLiquido * 1000) / pr.g);
    seqOp[aa] = (seqOp[aa] ?? 1000) + entre(1, 9);
    seqComessa[aamm] = (seqComessa[aamm] ?? 0) + 1;
    const s = {
      id: 10001 + solfats.length,
      nPacking: pk.nPacking,
      numOrdem: `OP-${aa}${pad(seqOp[aa], 4)}`,
      codRecurso: pr.ncm === PAPEL ? escolher(["LAM-01", "LAM-02", "COR-01"]) : escolher(["IMP-01", "IMP-02", "COR-02", "COR-03"]),
      codCliente: perfil.cliente.codCliente,
      dtEmissao: dataIso(pk.dia),
      codItem: pr.codItem,
      pLiquido,
      pBruto: arred(pLiquido * real(1.03, 1.05) + qPallets * 22, 1),
      m2,
      milheiros: arred(m2 / pr.un / 1000, 1),
      qVolumes: qtdBobina,
      qPallets,
      nSolFat: ++nSolFat,
      numPedido: pk.numPedido,
      descricao: pr.descricao,
      comessa: `C${aamm}-${pad(seqComessa[aamm], 2)}`,
      classificacaoFiscal: pr.ncm,
      clientes: perfil.cliente,
      qtdBobina,
      unidadeCusto: pr.unidade,
      codFornecedor: pr.codFornecedor,
      numOrdemCompraCliente: pk.ordemCompra,
      ...(chance(0.9) ? { precoUnitario: pr.preco } : {}),
    };
    solfats.push(s);
    pk.solfats.push({ s, pr });
  }
}

// ═══ Bloco 2 — prioridade média: usuários e invoices ═══════════════════════════
rnd = criarRandom(SEMENTE + 1);

const usuarios = [
  { id: 1, login: "demo", nome: "Usuário Demo", perfil: "ADMIN", ativo: 1 },
  { id: 2, login: "mcosta", nome: "Mariana Costa", perfil: "ADMIN", ativo: 1 },
  { id: 3, login: "rsilveira", nome: "Rafael Silveira", perfil: "ADMIN", ativo: 1 },
  { id: 4, login: "jalmeida", nome: "Juliana Almeida", perfil: "USUARIO", ativo: 1 },
  { id: 5, login: "tnogueira", nome: "Tiago Nogueira", perfil: "USUARIO", ativo: 1 },
  { id: 6, login: "pferraz", nome: "Patrícia Ferraz", perfil: "USUARIO", ativo: 0 },
];
// Autores por índice (não consome o sorteio). A usuária inativa só aparece no
// começo do ano, antes de "sair da empresa".
const AUTORES = ["mcosta", "jalmeida", "demo", "tnogueira", "rsilveira", "jalmeida", "demo"];

// Packings do ano corrente com mais de 12 dias viram invoice; 1–3 packings
// seguidos do mesmo cliente formam um EXP.
const ANO = new Date(REF).getUTCFullYear();
const elegiveis = packings.filter(
  (pk) => new Date(pk.dia).getUTCFullYear() === ANO && pk.dia < REF - 12 * DIA
);
const grupos = [];
for (const perfil of perfis) {
  const meus = elegiveis.filter((pk) => pk.perfil === perfil);
  for (let i = 0; i < meus.length; ) {
    const t = Math.min(meus.length - i, escolher([1, 2, 2, 3]));
    grupos.push(meus.slice(i, i + t));
    i += t;
  }
}
// O EXP é criado 1–3 dias depois do último embarque; id e Nº EXP seguem essa ordem.
const criacoes = grupos
  .map((grupo) => ({ grupo, criadoMs: horario(diaUtil(grupo.at(-1).dia + entre(1, 3) * DIA)) }))
  .sort((a, b) => a.criadoMs - b.criadoMs);

const invoices = criacoes.map(({ grupo, criadoMs }, idx) => {
  const { perfil } = grupo[0];
  const criadoPor =
    new Date(criadoMs).getUTCMonth() < 3 && idx % 5 === 0 ? "pferraz" : AUTORES[idx % AUTORES.length];
  const editado = chance(0.35);
  let alteradoMs = criadoMs;
  if (editado) {
    const dia = Math.min(diaUtil(criadoMs - (criadoMs % DIA) + entre(0, 5) * DIA), REF - DIA);
    alteradoMs = Math.max(horario(dia), criadoMs + entre(20, 180) * 60_000);
  }
  const alteradoPor = editado ? AUTORES[(idx + 2) % AUTORES.length] : criadoPor;
  const numeroExp = `${pad(idx + 1, 3)}/${ANO}`;
  const end = escolher(perfil.ends);
  const cidadePais = [end.cidade, end.pais].join(" - ");
  const via = chance(0.08) ? "Aéreo" : perfil.via;

  const linhas = [];
  for (const pk of grupo) {
    // Às vezes dois itens pequenos do mesmo packing dividem um palete.
    const juntar = pk.solfats.length >= 2 && chance(0.3);
    pk.solfats.forEach(({ s, pr }, j) => {
      const dono = juntar && j === 1 ? pk.solfats[0].s.id : s.id;
      linhas.push({
        solfatId: s.id,
        paleteId: `P${dono}`,
        nPacking: s.nPacking,
        numOrdem: s.numOrdem,
        codItem: s.codItem,
        numPedido: s.numPedido,
        descricao: s.descricao,
        qtdBobina: s.qtdBobina,
        qPallets: s.qPallets,
        pLiquido: s.pLiquido,
        pBruto: s.pBruto,
        m2: s.m2,
        m3: 0.78,
        unidadeCusto: s.unidadeCusto,
        codFornecedor: s.codFornecedor,
        numOrdemCompraCliente: s.numOrdemCompraCliente,
        classificacaoFiscal: s.classificacaoFiscal,
        usd: usdBr(pr.preco),
        tamanhoPalete: "",
      });
    });
  }

  const payload = {
    numeroExp,
    versaoTemplate: 1,
    geradoEm: dataHoraIso(alteradoMs),
    modal: {
      expNumero: numeroExp,
      prazoDias: perfil.prazo,
      via,
      incoterm: via === "Aéreo" ? "CPT" : perfil.incoterm,
      desconto: chance(0.1) ? entre(1, 6) * 50 : 0,
      objIdCliente: perfil.cliente.objId,
      localDesembarque: cidadePais,
      importadorNome: perfil.cliente.razaoSocial,
      importadorDoc: perfil.cliente.usr_rut,
      importadorEndereco: [end.endereco, end.cep, cidadePais].filter(Boolean).join(", "),
      importadorTelefone: perfil.cliente.telefone,
    },
    linhas,
  };

  // Status: os 6 mais recentes ainda sem conferência; antes disso, maioria aprovada.
  const recentes = criacoes.length - idx <= 6;
  const sorteio = rnd();
  const status = recentes
    ? sorteio < 0.7 ? null : "REFAZER"
    : sorteio < 0.7 ? "APROVADO" : sorteio < 0.85 ? "REFAZER" : sorteio < 0.95 ? "ERRADO" : null;

  return {
    id: 101 + idx,
    numeroExp,
    payload: JSON.stringify(payload),
    versaoTemplate: 1,
    alteradoEm: dataHoraIso(alteradoMs),
    alteradoPor,
    criadoPor,
    criadoEm: dataHoraIso(criadoMs),
    status,
  };
});

// ═══ Bloco 3 — prioridade baixa: configuração da empresa (PDFs) ═══════════════
rnd = criarRandom(SEMENTE + 2);

const empresa = {
  exportador: [
    "EMBALAGENS HORIZONTE LTDA.",
    "Rod. dos Bandeirantes, km 98 - Distrito Industrial",
    "Campinas, SP - Brasil",
    "CEP 13000-000",
    "CNPJ - 00.000.000/0001-00",
  ],
  localEmbarque: "CAMPINAS - SP / Brasil",
  dadosBancarios: [
    { label: "Account with:", value: "Example International Bank (Intermediary Bank)" },
    { label: "Swift Code:", value: "EXAMUS00XXX - ABA: 000000000 (Intermediary Bank)" },
    { label: "Account nr:", value: "000000000 (Intermediary Bank)" },
    { label: "In favor of:", value: "Banco Exemplo S.A. - Swift code: BEXMBRSPXXX" },
    { label: "IBAN:", value: "BR00 0000 0000 0000 0000 0000 000X 0" },
    { label: "Beneficiario:", value: "Embalagens Horizonte Ltda." },
  ],
};

// ═══ Saída ═══════════════════════════════════════════════════════════════════
mkdirSync(SAIDA, { recursive: true });
salvar("meta", { dataReferencia: DATA_REF });
salvar("clientes", clientes);
salvar("enderecos", enderecos);
salvar("solfats", solfats);
salvar("usuarios", usuarios);
salvar("invoices", invoices);
salvar("empresa", empresa);
