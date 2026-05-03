import path from 'node:path'

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Évite l'avertissement "multiple lockfiles" + assure la racine correcte
  turbopack: {
    root: path.resolve(process.cwd()),
  },
  typescript: {
    // À retirer une fois tous les types corrigés
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // @react-pdf/renderer doit rester en server externals (sinon erreurs Edge)
  serverExternalPackages: ['@react-pdf/renderer', '@prisma/client', 'prisma'],
}

export default nextConfig
