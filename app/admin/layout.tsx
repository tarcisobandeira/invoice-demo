"use client";

import { usePathname, useRouter } from "next/navigation";
import { UserMenu } from "@/components/UserMenu";

// Layout da administração: barra horizontal fixa (mesmo padrão da tela
// principal) compartilhada por todas as telas de /admin. Só o conteúdo abaixo
// muda entre as abas "Novo usuário" (/admin), "Usuários" (/admin/usuarios) e
// "Empresa" (/admin/config).
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const naLista = pathname.startsWith("/admin/usuarios");
  const naConfig = pathname.startsWith("/admin/config");
  const naNovo = !naLista && !naConfig;

  const abaBase = "shrink-0 whitespace-nowrap rounded px-5 py-2 text-sm font-semibold shadow";
  const abaAtiva = "bg-blue-500 text-white";
  const abaInativa = "bg-white text-gray-700 hover:bg-gray-100";

  return (
    <div className="flex min-h-screen flex-col items-center gap-4 bg-gray-200 p-6">
      {/* Barra superior compartilhada */}
      <div className="flex w-[96%] items-center gap-4 rounded bg-gray-300 p-4 shadow">
        <button
          onClick={() => router.push("/")}
          className="shrink-0 whitespace-nowrap rounded bg-blue-500 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-blue-600 active:bg-blue-700"
          title="Voltar ao início"
        >
          ←
        </button>
        <h1 className="shrink-0 whitespace-nowrap text-sm font-semibold text-gray-700">Administração</h1>

        <div className="ml-4 flex items-center gap-2">
          <button
            onClick={() => router.push("/admin")}
            className={`${abaBase} ${naNovo ? abaAtiva : abaInativa}`}
          >
            Novo usuário
          </button>
          <button
            onClick={() => router.push("/admin/usuarios")}
            className={`${abaBase} ${naLista ? abaAtiva : abaInativa}`}
          >
            Usuários
          </button>
          <button
            onClick={() => router.push("/admin/config")}
            className={`${abaBase} ${naConfig ? abaAtiva : abaInativa}`}
          >
            Empresa
          </button>
        </div>

        <div className="ml-auto">
          <UserMenu />
        </div>
      </div>

      {children}
    </div>
  );
}
