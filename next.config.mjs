/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // Hostinger's build box blocks loopback connections, so Turbopack's default
    // child processes (which talk to it over 127.0.0.1) can't run PostCSS there.
    // Worker threads need no socket. Next only uses them below Node 24.13.1,
    // which is why package.json pins Node 22.
    turbopackPluginRuntimeStrategy: 'workerThreads',
  },
  async redirects() {
    // The old Emotional Check address; the page (now Emotional Tracker) is at /calm.
    return [{ source: '/emotional-check', destination: '/calm', permanent: true }]
  },
}

export default nextConfig
