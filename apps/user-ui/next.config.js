//@ts-check

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'ik.imagekit.io',
        pathname: '/esraaeshop/**',
      },
      {
        protocol: 'https',
        hostname: 'images.pexels.com',
        pathname: '/photos/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'navigator.ua',
        pathname: '/content/announces/**',
      },
      {
        protocol: 'https',
        hostname: 'prowly-prod.s3.eu-west-1.amazonaws.com',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'www.motusbulut.com',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'lexmer.ru',
        pathname: '/upload/**',
      },
      {
        protocol: 'https',
        hostname: 'p1.zoon.ru',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'media.gadgetandgear.com',
        pathname: '/upload/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn2.avada.io',
        pathname: '/media/resources/**',
      },
      {
        protocol: 'https',
        hostname: 'd28dhv3a4w5vgt.cloudfront.net',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'themallathens.gr',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'babygiftsaustralia.com.au',
        pathname: '/cdn/shop/**',
      },
    ],
  },
};

module.exports = nextConfig;