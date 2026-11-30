import type { NextConfig } from "next";

// Subcaminho onde o app é publicado (ex.: "/invoice" quando servido em
// https://exemplo.com/invoice). Vem de NEXT_PUBLIC_BASE_PATH; vazio =
// raiz (desenvolvimento). Precisa bater com lib/basePath.ts.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim().replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // Só define basePath quando informado (Next exige que comece com "/").
  ...(basePath ? { basePath } : {}),
};

export default nextConfig;
