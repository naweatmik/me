import type { NextConfig } from 'next'

const isProd = process.env.NODE_ENV === 'production'

const nextConfig: NextConfig = {
  output: isProd ? 'export' : undefined,
  basePath: isProd ? '/me' : '',
  transpilePackages: ['three', 'meshline'],
  devIndicators: false,
  images: { unoptimized: true },
}

export default nextConfig
