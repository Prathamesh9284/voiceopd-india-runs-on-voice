/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // PGlite ships a WASM build that must stay a real node_module, not be bundled.
  serverExternalPackages: ['@electric-sql/pglite', 'pg', 'cloudinary'],
  // Prompts are read from disk at runtime, so they must be traced into the server output.
  outputFileTracingIncludes: { '/**': ['./prompts/**/*'] },
};

export default nextConfig;
