/** @type {import('next').NextConfig} */
const nextConfig = {
  // Clean `.next` on Linux/CI production builds; skip locally on Windows where OneDrive marks `.next` as ReadOnly/ReparsePoint.
  cleanDistDir: process.env.CI === "true" || process.platform !== "win32",
  serverExternalPackages: ["@prisma/client", "prisma"],
  // Whitelist GCP Cloud Storage, iValue CDN, and OAuth user avatar hosts
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.ivaluetv.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "storage.googleapis.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**.googleusercontent.com",
        pathname: "/**",
      },
    ],
  },
  experimental: {
    cpus: 1,
    // Allow large multipart video uploads through Next.js middleware/proxy
    proxyClientMaxBodySize: "100mb",
  },
  // Security fix: Apply baseline HTTP security headers across all responses
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/enterprises",
        destination: "/customer",
        permanent: true,
      },
      {
        source: "/poc",
        destination: "/request-access",
        permanent: true,
      },
      {
        source: "/request-poc",
        destination: "/request-access",
        permanent: true,
      },
      {
        source: "/marketplace",
        destination: "/portal/marketplace",
        permanent: true,
      },
      {
        source: "/calculator/roi",
        destination: "/calculator/soc",
        permanent: false,
      },
      {
        source: "/calculator/roi.php",
        destination: "/calculator/soc",
        permanent: false,
      },
      {
        source: "/calculator/roiIDAM",
        destination: "/calculator/idam",
        permanent: false,
      },
      {
        source: "/calculator/roiIDAM.php",
        destination: "/calculator/idam",
        permanent: false,
      },
      {
        source: "/calculator/roiPAM",
        destination: "/calculator/pam",
        permanent: false,
      },
      {
        source: "/calculator/roiPAM.php",
        destination: "/calculator/pam",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
