/** @type {import("next").NextConfig} */
const nextConfig = {
  // Native canvas addon must remain external to Turbopack-generated ESM chunks.
  serverExternalPackages: ["@napi-rs/canvas"],
};

module.exports = nextConfig;
