/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@moracv/shared'],
  eslint: { ignoreDuringBuilds: true }, // se activa ESLint con reglas de dependencias en la siguiente fase
  poweredByHeader: false,
};
export default nextConfig;
