/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Updated for Next.js 15
  },
  serverExternalPackages: ['@react-three/fiber', '@react-three/drei'],
  images: {
    domains: ['localhost', 'supabase.com'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
    unoptimized: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  webpack: (config) => {
    config.externals.push({
      'utf-8-validate': 'commonjs utf-8-validate',
      'bufferutil': 'commonjs bufferutil',
    })
    return config
  },
}

export default nextConfig
