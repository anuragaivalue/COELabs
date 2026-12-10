/** @type {import('next').NextConfig} */
const nextConfig = {
  cleanDistDir: false,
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
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    cpus: 1,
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
