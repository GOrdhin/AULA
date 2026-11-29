/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ['*.v0.build', '*.vercel.run'],
  experimental: {
    serverActions: {
      allowedOrigins: ['*.v0.build', '*.vercel.run', '*.vercel.app'],
    },
  },
  env: {
    NEXT_PUBLIC_SUPABASE_URL:
      process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://ktgpjdyxleruwcjhvxia.supabase.co',
    NEXT_PUBLIC_SUPABASE_ANON_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.JWT_2 || '',
  },
}

export default nextConfig
