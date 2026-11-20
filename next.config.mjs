/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    // The old Emotional Check address; the page (now Emotional Tracker) is at /calm.
    return [{ source: '/emotional-check', destination: '/calm', permanent: true }]
  },
}

export default nextConfig
