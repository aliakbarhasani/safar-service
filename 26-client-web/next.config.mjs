/** @type {import('next').NextConfig} */
import withSerwistInit from '@serwist/next';

const withSerwist = withSerwistInit({
  swSrc: 'src/app/sw.ts',
  swDest: 'public/sw.js',
  register: true,
  disable: process.env.NODE_ENV === 'development',
});

const nextConfig = {
  reactStrictMode: true,
  // Pin the workspace root so Next does not treat the monorepo root as the app.
  turbopack: {
    root: import.meta.dirname,
  },
};

export default withSerwist(nextConfig);
