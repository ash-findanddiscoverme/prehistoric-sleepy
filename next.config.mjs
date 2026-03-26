/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: [
    '@remotion/bundler',
    '@remotion/renderer',
    '@remotion/cli',
    '@rspack/core',
    '@rspack/binding',
    '@rspack/binding-darwin-arm64',
  ],
};

export default nextConfig;
