import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@resound/db', '@resound/types'],
};

export default nextConfig;
