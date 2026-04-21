import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'export',
  basePath: '/me',
  transpilePackages: ['three', 'meshline'],
  devIndicators: false,
  images: { unoptimized: true },
}

export default nextConfig
