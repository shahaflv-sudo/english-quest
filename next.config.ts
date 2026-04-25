import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // better-sqlite3 is a native module — keep as Node require, don't bundle.
  serverExternalPackages: ['better-sqlite3'],
};

export default nextConfig;
