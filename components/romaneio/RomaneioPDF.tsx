/**
 * Layout em @react-pdf do Romaneio (packing list por palete). Só desenha: os dados chegam prontos
 * de buildRomaneioData (lib/invoicePdf).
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

export interface PdfRow {
  qtdBobina: number;
  paletNumero: number;
  isFirstInGroup: boolean;
  descricao: string;
  pLiquido: number;
  pBruto: number;
}

export interface RomaneioData {
  expNumero: string;
  localDesembarque: string;
  importadorNome: string;
  importadorDoc: string;
  importadorEndereco: string;
  importadorTelefone: string;
  rows: PdfRow[];
  totalBobinas: number;
  totalPaletes: number;
  totalM3: number;
  totalPLiquido: number;
  totalPBruto: number;
  fecha: string;
  logoUrl: string;
  exportador: string[];   // bloco Exportador (config da empresa)
  localEmbarque: string;  // Local de Embarque (config da empresa)
}

const BORDER = "#999";

// Agrupa linhas consecutivas do mesmo pallet (isFirstInGroup marca o início).
function groupRows(rows: PdfRow[]): PdfRow[][] {
  const groups: PdfRow[][] = [];
  for (const r of rows) {
    if (r.isFirstInGroup || groups.length === 0) groups.push([r]);
    else groups[groups.length - 1].push(r);
  }
  return groups;
}

function fmt1(v: number) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
function fmt2(v: number) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const st = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 6,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },

  // ── Tabela mestre (única) ────────────────────────────────────────
  // A tabela desenha topo + esquerda; cada célula desenha direita + baixo.
  // Assim toda linha da grade é única (sem borda dupla).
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

  // ── Cabeçalho ────────────────────────────────────────────────────
  logoCell: { flex: 1, justifyContent: "center" },
  logo: { width: 90, height: 22 },
  listaCell: {
    width: 190,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  listaLbl: { fontSize: 6 },
  listaBox: { alignItems: "flex-end" },
  listaVal: { fontSize: 6, fontFamily: "Helvetica-Bold" },

  // ── Bloco de informações ─────────────────────────────────────────
  infoLeftCell: { width: "38%", padding: 0 },
  infoBox: {
    padding: 3,
    borderBottomWidth: 0.5,
    borderColor: BORDER,
  },
  infoBoxLast: { padding: 3 },
  infoRightCell: { flex: 1, paddingHorizontal: 6, paddingVertical: 4 },
  infoImp: { marginBottom: 4 },
  infoExp: {
    borderTopWidth: 0.5,
    borderColor: BORDER,
    paddingTop: 4,
  },
  lbl: { fontFamily: "Helvetica-Bold", fontSize: 6, marginBottom: 0.5 },
  val: { fontSize: 6, marginBottom: 2 },
  small: { fontSize: 6, marginBottom: 0.5 },

  // ── Tabela de bobinas ────────────────────────────────────────────
  thTxt: { fontFamily: "Helvetica-Bold", fontSize: 6, textAlign: "center" },
  center: { fontSize: 6, textAlign: "center" },
  right: { fontSize: 6, textAlign: "right" },
  cellRow: { minHeight: 11 },
  noBottom: { borderBottomWidth: 0 },
  none: {},
  c1: { width: 40 },
  c2: { width: 44 },
  c3: { width: 40 },
  c4: { flex: 1 },
  c5: { width: 60 },
  c6: { width: 62 },
  // Grupo de pallet: colunas laterais empilhadas + NRO.PALLET abrangendo o grupo
  leftBlock: { width: 84, flexDirection: "column" },
  rightBlock: { flex: 1, flexDirection: "column" },
  subRow: { flexDirection: "row", minHeight: 11 },
  c3span: {
    width: 40,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: BORDER,
    justifyContent: "center",
    alignItems: "center",
    padding: 3,
  },

  // ── Rodapé ───────────────────────────────────────────────────────
  fullCell: { flex: 1 },
  marcLbl: { fontFamily: "Helvetica-Bold", fontSize: 6, marginBottom: 1 },
  marcTxt: { fontSize: 6 },
  fechaInner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  fechaTxt: { fontSize: 6 },
  pesosWrap: { flexDirection: "row", gap: 20 },
  pesoCol: { alignItems: "flex-end" },
  bold: { fontFamily: "Helvetica-Bold" },
  firmaCell: { flex: 1, paddingTop: 10, paddingBottom: 4 },
  firmaTxt: { fontFamily: "Helvetica-Bold", fontSize: 6 },
});

export function RomaneioPDF({ data }: { data: RomaneioData }) {
  return (
    <Document>
      <Page size="A4" style={st.page} wrap>
        <View style={st.table}>

          {/* ── Cabeçalho ───────────────────────────────────────── */}
          <View style={st.row}>
            <View style={[st.cell, st.logoCell]}>
              <Image src={data.logoUrl} style={st.logo} />
            </View>
            <View style={[st.cell, st.listaCell]}>
              <Text style={st.listaLbl}>Lista de Empaque</Text>
              <View style={st.listaBox}>
                <Text style={st.listaLbl}>Numero</Text>
                <Text style={st.listaVal}>EXP {data.expNumero || "—"}</Text>
              </View>
            </View>
          </View>

          {/* ── Bloco de informações ────────────────────────────── */}
          <View style={st.row}>
            <View style={[st.cell, st.infoLeftCell]}>
              <View style={st.infoBox}>
                <Text style={st.lbl}>Factura Comercial</Text>
                <Text style={st.val}>EXP {data.expNumero || "—"}</Text>
              </View>
              <View style={st.infoBox}>
                <Text style={st.lbl}>Medio de Transporte</Text>
                <Text style={st.val}>Rodoviária</Text>
              </View>
              <View style={st.infoBox}>
                <Text style={st.lbl}>Local de Embarque</Text>
                <Text style={st.val}>{data.localEmbarque}</Text>
              </View>
              <View style={st.infoBoxLast}>
                <Text style={st.lbl}>Local de Desembarque</Text>
                <Text style={st.val}>{data.localDesembarque || "—"}</Text>
              </View>
            </View>

            <View style={[st.cell, st.infoRightCell]}>
              <View style={st.infoImp}>
                <Text style={st.lbl}>Importador</Text>
                <Text style={st.val}>{data.importadorNome || "—"}</Text>
                {data.importadorDoc ? (
                  <Text style={st.small}>{data.importadorDoc}</Text>
                ) : null}
                {data.importadorEndereco ? (
                  <Text style={st.small}>{data.importadorEndereco}</Text>
                ) : null}
                {data.importadorTelefone ? (
                  <Text style={st.small}>Teléfono: {data.importadorTelefone}</Text>
                ) : null}
              </View>
              <View style={st.infoExp}>
                <Text style={st.lbl}>Exportador</Text>
                {data.exportador.map((line, i) => (
                  <Text key={i} style={i === 0 ? st.val : st.small}>{line}</Text>
                ))}
              </View>
            </View>
          </View>

          {/* ── Tabela de bobinas: cabeçalho ────────────────────── */}
          <View style={st.row}>
            <View style={[st.cell, st.c1]}><Text style={st.thTxt}>Bobinas</Text></View>
            <View style={[st.cell, st.c2]}><Text style={st.thTxt}>Embalaje</Text></View>
            <View style={[st.cell, st.c3]}><Text style={st.thTxt}>Pallets</Text></View>
            <View style={[st.cell, st.c4]}><Text style={st.thTxt}>Descripcion de la Mercancia</Text></View>
            <View style={[st.cell, st.c5]}><Text style={st.thTxt}>Peso Neto (Kg)</Text></View>
            <View style={[st.cell, st.c6]}><Text style={st.thTxt}>Peso Bruto (Kg)</Text></View>
          </View>

          {/* ── Tabela de bobinas: linhas (agrupadas por pallet) ── */}
          {groupRows(data.rows).map((group, gi) => (
            <View key={gi} style={st.row} wrap={false}>
              {/* QTD. Bobinas + Embalaje (empilhados) */}
              <View style={st.leftBlock}>
                {group.map((row, si) => {
                  const nb = si === group.length - 1 ? st.none : st.noBottom;
                  return (
                    <View key={si} style={st.subRow}>
                      <View style={[st.cell, st.c1, nb]}><Text style={st.center}>{row.qtdBobina}</Text></View>
                      <View style={[st.cell, st.c2, nb]}><Text style={st.center}>PALLET</Text></View>
                    </View>
                  );
                })}
              </View>

              {/* NRO. PALLET — célula única centralizada verticalmente */}
              <View style={st.c3span}>
                <Text style={st.center}>{group[0].paletNumero > 0 ? String(group[0].paletNumero) : "—"}</Text>
              </View>

              {/* Descripcion + Peso Neto + Peso Bruto (empilhados) */}
              <View style={st.rightBlock}>
                {group.map((row, si) => {
                  const nb = si === group.length - 1 ? st.none : st.noBottom;
                  return (
                    <View key={si} style={st.subRow}>
                      <View style={[st.cell, st.c4, nb]}><Text>{row.descricao}</Text></View>
                      <View style={[st.cell, st.c5, nb]}><Text style={st.right}>{fmt1(row.pLiquido)}</Text></View>
                      <View style={[st.cell, st.c6, nb]}><Text style={st.right}>{fmt1(row.pBruto)}</Text></View>
                    </View>
                  );
                })}
              </View>
            </View>
          ))}

          {/* ── Marcacion ───────────────────────────────────────── */}
          <View style={st.row}>
            <View style={[st.cell, st.fullCell]}>
              <Text style={st.marcLbl}>Marcacion</Text>
              <Text style={st.marcTxt}>
                {`${fmt1(data.totalBobinas)} BOBINAS EM ${fmt1(data.totalPaletes)} PALETAS DE MADERA TRATADA Y CERTIFICADA - ${fmt2(data.totalM3)} M³`}
              </Text>
            </View>
          </View>

          {/* ── Fecha + Pesos ───────────────────────────────────── */}
          <View style={st.row}>
            <View style={[st.cell, st.fullCell]}>
              <View style={st.fechaInner}>
                <Text style={st.fechaTxt}>{data.fecha}</Text>
                <View style={st.pesosWrap}>
                  <View style={st.pesoCol}>
                    <Text style={[st.fechaTxt, st.bold]}>PESO NETO(KG)</Text>
                    <Text style={st.fechaTxt}>{fmt2(data.totalPLiquido)}</Text>
                  </View>
                  <View style={st.pesoCol}>
                    <Text style={[st.fechaTxt, st.bold]}>PESO BRUTO (KG)</Text>
                    <Text style={st.fechaTxt}>{fmt2(data.totalPBruto)}</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* ── Firma ───────────────────────────────────────────── */}
          <View style={st.row}>
            <View style={[st.cell, st.firmaCell]}>
              <Text style={st.firmaTxt}>Firma</Text>
            </View>
          </View>

        </View>
      </Page>
    </Document>
  );
}
