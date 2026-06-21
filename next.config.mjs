/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Fusion sprites are served from community GitHub-hosted repos by head.body id.
    // Add/replace hosts here to match SPRITE_BASE_URLS.
    remotePatterns: [
      { protocol: "https", hostname: "ifd-spaces.sfo2.cdn.digitaloceanspaces.com" },
      { protocol: "https", hostname: "raw.githubusercontent.com" },
      { protocol: "https", hostname: "infinitefusiondex.com" },
    ],
  },
};

export default nextConfig;
