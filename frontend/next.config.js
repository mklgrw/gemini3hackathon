/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Optimize for production performance
  productionBrowserSourceMaps: false,
  poweredByHeader: false,
  compress: true,
  experimental: {
    // Optimize WebSocket connections
    serverActions: {
      allowedOrigins: ['localhost:3000', 'localhost:8000']
    }
  }
}

module.exports = nextConfig
