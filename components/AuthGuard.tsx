"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getUsuarioLogado } from "@/lib/session";
import { IS_DEMO } from "@/lib/mock";

// Rotas acessíveis sem login.
const ROTAS_PUBLICAS = ["/login"];
// Rotas que exigem perfil ADMIN.
const ROTAS_ADMIN = ["/admin"];

function ehPublica(path: string): boolean {
  return ROTAS_PUBLICAS.some((p) => path === p || path.startsWith(p + "/"));
}

function ehAdmin(path: string): boolean {
  return ROTAS_ADMIN.some((p) => path === p || path.startsWith(p + "/"));
}

// Guard client-side: como a sessão vive no localStorage (sem token/cookie), a
// proteção é feita no cliente. Enquanto não decide, não renderiza a página para
// evitar um flash do conteúdo protegido antes do redirect.
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [liberado, setLiberado] = useState(false);

  useEffect(() => {
    // Modo demo: sempre logado como ADMIN; a tela de login não existe.
    if (IS_DEMO) {
      if (ehPublica(pathname)) router.replace("/");
      return;
    }
    setLiberado(false);
    const usuario = getUsuarioLogado();

    // Rota pública (ex.: /login): sempre libera.
    if (ehPublica(pathname)) {
      setLiberado(true);
      return;
    }

    // Sem login: manda pro /login.
    if (!usuario) {
      router.replace("/login");
      return;
    }

    // Rota de ADMIN acessada por não-ADMIN: volta pra tela inicial.
    if (ehAdmin(pathname) && usuario.perfil !== "ADMIN") {
      router.replace("/");
      return;
    }

    setLiberado(true);
  }, [pathname, router]);

  // No demo a página já sai desenhada do servidor (não espera o efeito).
  if (IS_DEMO) return ehPublica(pathname) ? null : <>{children}</>;
  if (!liberado) return null;

  return <>{children}</>;
}
