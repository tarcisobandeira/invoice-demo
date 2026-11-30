"use client";
/**
 * Tela inicial: escolhe cliente e período, busca os solfats e marca os que vão para o invoice (/lista).
 * Mostra também o banner de rascunhos não enviados.
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSolfat } from "@/hooks/useSolfat";
import { useSelectedSolfats } from "@/context/SelectedSolfatsContext";
import { getSolfatsUsadosSafe, type SolfatsUsados } from "@/hooks/getSolfatsUsados";
import SearchPanel from "@/components/SearchPanel";
import SolfatTable from "@/components/SolfatTable";
import { PendingDrafts } from "@/components/PendingDrafts";

export default function Home() {
  const { solfats, loading, error, buscar } = useSolfat();
  const {
    codCliente, setCodCliente,
    dtEmissaoAfter, setDtEmissaoAfter,
    dtEmissaoBefore, setDtEmissaoBefore,
    selectedSolfats, toggleSolfat, selectAll, deselectAll,
  } = useSelectedSolfats();
  const router = useRouter();

  // Marca quais solfats já foram usados em algum EXP (só aviso; não trava nada).
  const [usados, setUsados] = useState<SolfatsUsados>({});

  useEffect(() => {
    buscar({ codCliente, dtEmissaoAfter, dtEmissaoBefore });
  }, [codCliente, dtEmissaoAfter, dtEmissaoBefore, buscar]);

  useEffect(() => {
    if (solfats.length === 0) {
      setUsados({});
      return;
    }
    let ativo = true;
    getSolfatsUsadosSafe(solfats.map((s) => s.id)).then((map) => {
      if (ativo) setUsados(map);
    });
    return () => {
      ativo = false;
    };
  }, [solfats]);

  function finalizar() {
    router.push("/lista");
  }

  return (
    <div className="flex flex-col min-h-screen gap-4 bg-gray-200 p-6">
      <PendingDrafts />

      {/* Painel superior */}
      <div className="flex basis-1/4 justify-center">
        <SearchPanel
          codCliente={codCliente}
          onClienteChange={setCodCliente}
          dtEmissaoAfter={dtEmissaoAfter}
          onDtEmissaoAfterChange={setDtEmissaoAfter}
          dtEmissaoBefore={dtEmissaoBefore}
          onDtEmissaoBeforeChange={setDtEmissaoBefore}
          onFinalizar={finalizar}
          onVerFaturas={() => router.push("/invoices")}
          loading={loading}
          selectedCount={selectedSolfats.length}
        />
      </div>

      {/* Tabela */}
      <div className="flex flex-col basis-3/4">
        <SolfatTable
          solfats={solfats}
          selectedSolfats={selectedSolfats}
          onToggleSolfat={toggleSolfat}
          onSelectAll={() => selectAll(solfats)}
          onDeselectAll={() => deselectAll(solfats)}
          error={error}
          loading={loading}
          usados={usados}
        />
      </div>
    </div>
  );
}
