import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  transpilePackages: ['three', 'meshline'],
  devIndicators: false,
}

export default nextConfig
