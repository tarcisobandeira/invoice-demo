/**
 * Layout em @react-pdf da Fatura Comercial (FACTURA COMMERCIAL). Só desenha: os dados chegam prontos
 * de buildFaturaData (lib/invoicePdf).
 */
import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
} from "@react-pdf/renderer";

export interface FaturaRow {
  qtd: number; // peso líquido (KG) ou M², conforme unit
  unit: string; // "KG" ou "M2" (Solfat.unidadeCusto)
  codCliente: string; // COD. CLIENTE (Solfat.codFornecedor)
  ordenCompra: string;
  descricao: string;
  ncm: string;
  naladi: string;
  precioUnit: number;
  subTotal: number; // qtd * precioUnit
}

export interface Parte {
  nome: string;
  doc: string; // RUC
  endereco: string;
  telefone: string;
}

export interface FaturaData {
  tipo: string; // "FACTURA COMMERCIAL"
  expNumero: string;
  importador: Parte;
  consignatario: Parte;
  notificado: Parte;
  rows: FaturaRow[];
  totalPesoNeto: number;
  totalPesoBruto: number;
  totalBobinas: number;
  totalPaletes: number;
  totalM3: number;
  subTotal: number;
  despesas: number;
  desconto: number;
  flete: number;
  seguro: number;
  totalMLE: number;
  totalMCV: number;
  formaPago: string;
  incoterm: string; // só a sigla, ex.: "FOB" (vem do modal)
  via: string; // meio de transporte (vem do modal)
  localDesembarque: string;
  paisDestino: string;
  fecha: string;
  logoUrl: string;
  exportador: string[];   // bloco Exportador (config da empresa)
  localEmbarque: string;  // Local de Embarque / Origem (config da empresa)
  dadosBancarios: { label: string; value: string }[]; // config da empresa
}

const TIPO = "FACTURA COMMERCIAL";
const PAIS_ORIGEM = "Brazil";

function pad2(v: number) {
  return String(v).padStart(2, "0");
}

const BORDER = "#999";

function fmt2(v: number) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function fmt3(v: number) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}
function fmt4(v: number) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 4, maximumFractionDigits: 4 });
}
// Valores monetários: mostra "-" quando zero (como no modelo)
function money(v: number) {
  return v ? fmt2(v) : "-";
}

const st = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 6,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  table: {
    borderTopWidth: 0.5,
    borderLeftWidth: 0.5,
    borderColor: BORDER,
  },
  row: { flexDirection: "row" },
  cell: {
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: BORDER,
    padding: 3,
  },

  // Cabeçalho
  logoCell: { width: "50%", justifyContent: "center" },
  logo: { width: 90, height: 22 },
  headInfoCell: { flex: 1 },
  tipoTxt: { fontFamily: "Helvetica-Bold", fontSize: 8 },
  headLine: { flexDirection: "row", justifyContent: "space-between", marginTop: 1 },
  headLbl: { fontFamily: "Helvetica-Bold", fontSize: 6 },
  headVal: { fontSize: 6 },

  // Blocos de partes
  partCell: { flex: 1 },
  lbl: { fontFamily: "Helvetica-Bold", fontSize: 6, marginBottom: 1 },
  val: { fontSize: 6, marginBottom: 0.5 },
  small: { fontSize: 6, marginBottom: 0.5 },
  bancTxt: { fontSize: 6, marginBottom: 0.5 },

  // Tabela de itens
  thTxt: { fontFamily: "Helvetica-Bold", fontSize: 6, textAlign: "center" },
  center: { fontSize: 6, textAlign: "center" },
  right: { fontSize: 6, textAlign: "right" },
  cQtd: { width: 46 },
  cUnit: { width: 20 },
  cCod: { width: 48 },
  cOrden: { width: 48 },
  cDesc: { flex: 1 },
  cNcm: { width: 44 },
  cNaladi: { width: 44 },
  cPrecio: { width: 40 },
  cSub: { width: 56 },

  // Rodapé
  fullCell: { flex: 1 },
  pesosRow: { flexDirection: "row", justifyContent: "space-between" },
  bold: { fontFamily: "Helvetica-Bold", fontSize: 6 },
  totLine: { flexDirection: "row", justifyContent: "space-between", marginBottom: 0.5 },
  totLbl: { fontSize: 6 },
  totVal: { fontSize: 6, textAlign: "right" },
  totBold: { fontFamily: "Helvetica-Bold", fontSize: 6 },
  infoLine: { flexDirection: "row", marginBottom: 1 },
  infoLbl: { fontFamily: "Helvetica-Bold", fontSize: 6, marginRight: 3 },
  infoVal: { fontSize: 6, flex: 1 },
  firmaTxt: { fontFamily: "Helvetica-Bold", fontSize: 6, marginTop: 8 },
});

function PartyBlock({ label, parte }: { label: string; parte: Parte }) {
  return (
    <>
      <Text style={st.lbl}>{label}</Text>
      <Text style={st.val}>{parte.nome || "—"}</Text>
      {parte.doc ? <Text style={st.small}>{parte.doc}</Text> : null}
      {parte.endereco ? <Text style={st.small}>{parte.endereco}</Text> : null}
      {parte.telefone ? <Text style={st.small}>Teléfono: {parte.telefone}</Text> : null}
    </>
  );
}

function TotLine({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={st.totLine}>
      <Text style={bold ? st.totBold : st.totLbl}>{label}</Text>
      <Text style={bold ? [st.totVal, st.totBold] : st.totVal}>{value} $</Text>
    </View>
  );
}

export function FaturaPDF({ data }: { data: FaturaData }) {
  return (
    <Document>
      <Page size="A4" style={st.page} wrap>
        <View style={st.table}>

          {/* ── Cabeçalho ───────────────────────────────────────── */}
          <View style={st.row}>
            <View style={[st.cell, st.logoCell]}>
              <Image src={data.logoUrl} style={st.logo} />
            </View>
            <View style={[st.cell, st.headInfoCell]}>
              <Text style={st.tipoTxt}>{TIPO}</Text>
              <View style={st.headLine}>
                <Text style={st.headLbl}>FACTURA COMMERCIAL:</Text>
                <Text style={st.headVal}>EXP {data.expNumero || "—"}</Text>
              </View>
              <View style={st.headLine}>
                <Text style={st.headLbl}>Pg:</Text>
                <Text
                  style={st.headVal}
                  render={({ pageNumber, totalPages }) => `${pad2(pageNumber)} de ${pad2(totalPages)}`}
                />
              </View>
              <View style={st.headLine}>
                <Text style={st.headLbl}>Fecha:</Text>
                <Text style={st.headVal}>{data.fecha}</Text>
              </View>
            </View>
          </View>

          {/* ── Exportador | Importador ─────────────────────────── */}
          <View style={st.row}>
            <View style={[st.cell, st.partCell]}>
              <Text style={st.lbl}>EXPORTADOR</Text>
              {data.exportador.map((line, i) => (
                <Text key={i} style={i === 0 ? st.val : st.small}>{line}</Text>
              ))}
            </View>
            <View style={[st.cell, st.partCell]}>
              <PartyBlock label="IMPORTADOR" parte={data.importador} />
            </View>
          </View>

          {/* ── Consignatario | Notificado ──────────────────────── */}
          <View style={st.row}>
            <View style={[st.cell, st.partCell]}>
              <PartyBlock label="CONSIGNATARIO" parte={data.consignatario} />
            </View>
            <View style={[st.cell, st.partCell]}>
              <PartyBlock label="NOTIFICADO" parte={data.notificado} />
            </View>
          </View>

          {/* ── Tabela de itens: cabeçalho ──────────────────────── */}
          <View style={st.row}>
            <View style={[st.cell, st.cQtd]}><Text style={st.thTxt}>QTD</Text></View>
            <View style={[st.cell, st.cUnit]}><Text style={st.thTxt}>UNIT</Text></View>
            <View style={[st.cell, st.cCod]}><Text style={st.thTxt}>COD. CLIENTE</Text></View>
            <View style={[st.cell, st.cOrden]}><Text style={st.thTxt}>ORDEN DE COMPRA</Text></View>
            <View style={[st.cell, st.cDesc]}><Text style={st.thTxt}>DESCRIPCION{"\n"}(BOBINAS DE FILME LAMINADO)</Text></View>
            <View style={[st.cell, st.cNcm]}><Text style={st.thTxt}>NCM</Text></View>
            <View style={[st.cell, st.cNaladi]}><Text style={st.thTxt}>NALADI</Text></View>
            <View style={[st.cell, st.cPrecio]}><Text style={st.thTxt}>PRECIO UNIT USD</Text></View>
            <View style={[st.cell, st.cSub]}><Text style={st.thTxt}>SUB-TOTAL USD</Text></View>
          </View>

          {/* ── Tabela de itens: linhas ─────────────────────────── */}
          {data.rows.map((r, i) => (
            <View key={i} style={st.row} wrap={false}>
              <View style={[st.cell, st.cQtd]}><Text style={st.right}>{fmt3(r.qtd)}</Text></View>
              <View style={[st.cell, st.cUnit]}><Text style={st.center}>{r.unit}</Text></View>
              <View style={[st.cell, st.cCod]}><Text style={st.center}>{r.codCliente}</Text></View>
              <View style={[st.cell, st.cOrden]}><Text style={st.center}>{r.ordenCompra}</Text></View>
              <View style={[st.cell, st.cDesc]}><Text>{r.descricao}</Text></View>
              <View style={[st.cell, st.cNcm]}><Text style={st.center}>{r.ncm}</Text></View>
              <View style={[st.cell, st.cNaladi]}><Text style={st.center}>{r.naladi}</Text></View>
              <View style={[st.cell, st.cPrecio]}><Text style={st.right}>{fmt4(r.precioUnit)}</Text></View>
              <View style={[st.cell, st.cSub]}><Text style={st.right}>{money(r.subTotal)} $</Text></View>
            </View>
          ))}

          {/* ── Pesos + Empaques ────────────────────────────────── */}
          <View style={st.row}>
            <View style={[st.cell, st.fullCell]}>
              <View style={st.pesosRow}>
                <Text style={st.bold}>PESO NETO (KGS): <Text>{fmt3(data.totalPesoNeto)}</Text></Text>
                <Text style={st.bold}>PESO BRUTO (KGS): <Text>{fmt3(data.totalPesoBruto)}</Text></Text>
              </View>
              <Text style={{ fontSize: 6, marginTop: 2 }}>
                <Text style={st.bold}>EMPAQUES: </Text>
                <Text>{fmt1n(data.totalBobinas)}</Text>
                {" BOBINAS EM "}
                <Text>{fmt1n(data.totalPaletes)}</Text>
                {" PALETAS DE MADERA TRATADA Y CERTIFICADA - "}
                <Text>{fmt2(data.totalM3)}</Text>
                {" M³"}
              </Text>
            </View>
          </View>

          {/* ── Dados Bancários | Forma de Pago | Totais (3 blocos) ── */}
          <View style={st.row}>
            <View style={[st.cell, { flex: 1 }]}>
              <Text style={st.lbl}>DADOS BANCÁRIOS</Text>
              {data.dadosBancarios.map((b, i) => (
                <Text key={i} style={st.bancTxt}>
                  <Text style={st.bold}>{b.label} </Text>{b.value}
                </Text>
              ))}
            </View>
            <View style={[st.cell, { flex: 1 }]}>
              <Text style={st.lbl}>FORMA DE PAGO</Text>
              <Text style={st.small}>{data.formaPago || "—"}</Text>
              <View style={st.infoLine}>
                <Text style={st.infoLbl}>INCOTERM:</Text>
                <Text style={st.infoVal}>{data.incoterm || "—"}</Text>
              </View>
              <View style={st.infoLine}>
                <Text style={st.infoLbl}>VIA:</Text>
                <Text style={st.infoVal}>{data.via || "—"}</Text>
              </View>
              <View style={st.infoLine}>
                <Text style={st.infoLbl}>LOCAL DE EMBARQUE / ORIGEN:</Text>
                <Text style={st.infoVal}>{data.localEmbarque}</Text>
              </View>
              <View style={st.infoLine}>
                <Text style={st.infoLbl}>LOCAL DE DESEMBARQUE / DESTINO:</Text>
                <Text style={st.infoVal}>{data.localDesembarque || "—"}</Text>
              </View>
              <View style={st.infoLine}>
                <Text style={st.infoLbl}>PAÍS DE ORIGEM:</Text>
                <Text style={st.infoVal}>{PAIS_ORIGEM}</Text>
              </View>
              <View style={st.infoLine}>
                <Text style={st.infoLbl}>PAÍS DE DESTINO:</Text>
                <Text style={st.infoVal}>{data.paisDestino || "—"}</Text>
              </View>
            </View>
            <View style={[st.cell, { flex: 1 }]}>
              <Text style={st.lbl}>TOTAL</Text>
              <TotLine label="SUB-TOTAL" value={money(data.subTotal)} />
              <TotLine label="DESPESAS / GASTO" value={money(data.despesas)} />
              <TotLine label="DESCUENTO" value={money(data.desconto)} />
              <TotLine label="TOTAL MLE (BRAZIL)" value={money(data.totalMLE)} bold />
              <TotLine label="FLETE" value={money(data.flete)} />
              <TotLine label="SEGURO" value={money(data.seguro)} />
              <TotLine label="TOTAL MCV" value={money(data.totalMCV)} bold />
            </View>
          </View>

          {/* ── Firma ───────────────────────────────────────────── */}
          <View style={st.row}>
            <View style={[st.cell, st.fullCell]}>
              <Text style={{ fontSize: 6 }}>{data.fecha}</Text>
              <Text style={st.firmaTxt}>FIRMA</Text>
            </View>
          </View>

        </View>
      </Page>
    </Document>
  );
}

function fmt1n(v: number) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
