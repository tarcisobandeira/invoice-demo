"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getUsuarioLogado, logout } from "@/lib/session";
import { IS_DEMO } from "@/lib/mock";
import type { UsuarioResponse } from "@/types/usuario";

// Menu vertical no canto direito da barra inicial. Mostra a conta logada e as
// ações: Administração (só ADMIN), Conta e Logout.
export function UserMenu() {
  const router = useRouter();
  const pathname = usePathname();
  // No demo o usuário já é conhecido no primeiro render (servidor e cliente iguais).
  const [user, setUser] = useState<UsuarioResponse | null>(() =>
    IS_DEMO ? getUsuarioLogado() : null
  );
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!IS_DEMO) setUser(getUsuarioLogado());
  }, []);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function ir(rota: string) {
    setOpen(false);
    router.push(rota);
  }

  function sair() {
    logout();
    router.push("/login");
  }

  const isAdmin = user?.perfil === "ADMIN";
  const naAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const itemBase =
    "block w-full text-left px-3 py-2 text-xs hover:bg-gray-100";

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded bg-gray-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-gray-700"
      >
        <span>☰</span>
        <span>{user ? user.nome : "Conta"}</span>
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-1 w-52 overflow-hidden rounded border border-gray-300 bg-white shadow-lg">
          {user ? (
            <>
              <div className="border-b border-gray-200 px-3 py-2">
                <p className="text-xs font-semibold text-gray-700">{user.nome}</p>
                <p className="text-xs text-gray-500">
                  {user.login} · {user.perfil}
                </p>
              </div>
              {naAdmin ? (
                <button className={itemBase} onClick={() => ir("/")}>
                  Início
                </button>
              ) : (
                isAdmin && (
                  <button className={itemBase} onClick={() => ir("/admin")}>
                    Administração
                  </button>
                )
              )}
              <button className={itemBase} onClick={() => ir("/conta")}>
                Conta
              </button>
              {!IS_DEMO && (
                <button
                  className={`${itemBase} text-red-600`}
                  onClick={sair}
                >
                  Logout
                </button>
              )}
            </>
          ) : (
            <button className={itemBase} onClick={() => ir("/login")}>
              Entrar
            </button>
          )}
        </div>
      )}
    </div>
  );
}
