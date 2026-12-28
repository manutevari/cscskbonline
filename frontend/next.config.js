/** @type {import('next').NextConfig} */
const nextConfig = {
  // Termux/Android does not provide the native bindings required by Turbopack.
  // Webpack is selected explicitly in package.json scripts instead.
};

module.exports = nextConfig;
