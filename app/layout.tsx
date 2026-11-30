/**
 * Layout raiz: providers globais (toast, seleção de solfats) e o AuthGuard, que exige login em todas as rotas
 * exceto /login.
 */
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "@/styles/globals.css";
import { SelectedSolfatsProvider } from "@/context/SelectedSolfatsContext";
import { ToastProvider } from "@/context/ToastContext";
import { AuthGuard } from "@/components/AuthGuard";
import { DemoAviso } from "@/components/DemoAviso";
import { asset } from "@/lib/basePath";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "InVoice",
  description: "Programa para confirmar os packlists com os clientes",
  icons: {
    icon: asset("/logo.png"),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
          <ToastProvider>
            <SelectedSolfatsProvider>
              <AuthGuard>{children}</AuthGuard>
            </SelectedSolfatsProvider>
            <DemoAviso />
          </ToastProvider>
        </body>
    </html>
  );
}
