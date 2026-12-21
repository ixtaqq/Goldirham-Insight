const isDev = process.env.NODE_ENV === "development";

// The Vercel Toolbar and Comments load from these hosts; they are used on previews only.
const toolbar = process.env.VERCEL_ENV === "preview"
  ? {
      script: " https://vercel.live",
      style: " https://vercel.live",
      img: " https://vercel.live https://vercel.com",
      font: " https://vercel.live https://assets.vercel.com",
      connect: " https://vercel.live wss://ws-us3.pusher.com",
      frame: "https://vercel.live",
    }
  : { script: "", style: "", img: "", font: "", connect: "", frame: "'none'" };

// Pages are prerendered, so per-request nonces are unavailable and scripts keep 'unsafe-inline'.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${toolbar.script}${isDev ? " 'unsafe-eval'" : ""}`,
  `style-src 'self' 'unsafe-inline'${toolbar.style}`,
  `img-src 'self' data: blob:${toolbar.img}`,
  `font-src 'self'${toolbar.font}`,
  `connect-src 'self'${toolbar.connect}`,
  `frame-src ${toolbar.frame}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
