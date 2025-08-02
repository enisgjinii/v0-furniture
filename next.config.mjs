/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
    domains: [],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  experimental: {
    serverComponentsExternalPackages: ['three'],
  },
  webpack: (config, { isServer }) => {
    // Handle three.js and other client-side libraries
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
        stream: false,
        util: false,
        buffer: false,
      }
    }
    
    // Handle .glb files
    config.module.rules.push({
      test: /\.(glb|gltf)$/,
      type: 'asset/resource',
    })
    
    // Ensure three.js is treated as an external module on the server
    if (isServer) {
      config.externals = [...(config.externals || []), 'three']
    }
    
    return config
  },
  // Ensure static export works
  trailingSlash: false,
  output: 'standalone',
}

export default nextConfig
