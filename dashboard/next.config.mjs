/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.dsmcdn.com" },
      { protocol: "https", hostname: "productimages.hepsiburada.net" },
      { protocol: "https", hostname: "img.lcwaikiki.com" },
      { protocol: "https", hostname: "*.lcwaikiki.com" },
    ],
  },
};

export default nextConfig;
