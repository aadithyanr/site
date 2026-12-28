/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        source: "/img/blog/tablextract/:file(.+\\.(?:webp|mp4))",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      },
    ];
  },
  images: {
    domains: ["api.microlink.io", "i.pinimg.com", "i.postimg.cc"],
  },
};

export default nextConfig;
