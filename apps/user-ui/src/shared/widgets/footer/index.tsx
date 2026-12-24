'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import {
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  Truck,
  RotateCcw,
  Headphones,
} from 'lucide-react';
import axiosInstance from '@/utils/axiosInstance';

type LayoutResponse = {
  layout?: {
    categories?: string[];
    logo?: string | null;
  } | null;
};

const QUICK_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Products', href: '/products' },
  { label: 'Shops', href: '/shops' },
  { label: 'Offers', href: '/offers' },
  {
    label: 'Become A Seller',
    href: process.env.NEXT_PUBLIC_BECOME_A_SELLER_URL || '/seller',
  },
];

const CUSTOMER_LINKS = [
  { label: 'My Account', href: '/profile' },
  { label: 'Wishlist', href: '/wishlist' },
  { label: 'Shopping Cart', href: '/cart' },
  { label: 'FAQ', href: '/faq' },
  { label: 'Shipping & Returns', href: '/shipping-returns' },
];

const LEGAL_LINKS = [
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms & Conditions', href: '/terms' },
  { label: 'Support', href: '/support' },
];

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const { data: layoutData } = useQuery<LayoutResponse['layout']>({
    queryKey: ['footer-layout-data'],
    queryFn: async () => {
      const res = await axiosInstance.get<LayoutResponse>('/get-layout-data');
      return res.data?.layout ?? null;
    },
    staleTime: 1000 * 60 * 10,
    retry: 1,
  });

  const categories = (layoutData?.categories ?? []).slice(0, 5);
  const logoSrc = layoutData?.logo || '/logo-12.png';
  const year = new Date().getFullYear();

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="mt-16 border-t border-border bg-background text-primary-text">
      {/* شريط المزايا */}
      <div className="border-b border-border bg-surface">
        <div className="page-container grid grid-cols-1 gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-primary-text">
                Fast Delivery
              </p>
              <p className="text-xs text-secondary-text">
                Reliable shipping across regions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-primary-text">
                Secure Payments
              </p>
              <p className="text-xs text-secondary-text">
                Protected checkout & verified shops
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <RotateCcw className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-primary-text">
                Easy Returns
              </p>
              <p className="text-xs text-secondary-text">
                Hassle-free return policy
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-primary-text">
                24/7 Support
              </p>
              <p className="text-xs text-secondary-text">
                Dedicated help for buyers & sellers
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* الأعمدة الرئيسية */}
      <div className="page-container py-12">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* هوية المتجر + النشرة البريدية */}
          <div className="space-y-4 lg:col-span-4">
            <Link href="/" className="inline-flex items-center">
              <Image
                src={logoSrc}
                alt="Esraa Shop"
                width={145}
                height={55}
                className="h-auto w-36 object-contain"
              />
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-secondary-text">
              Multi-vendor marketplace built for fast discovery, trusted stores,
              and smooth checkout.
            </p>

            <div className="space-y-2 text-xs text-muted-text">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                <span>6th of October, Giza, Egypt</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-primary" />
                <span>support@eshop.local</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-primary" />
                <span>+20 000 000 0000</span>
              </div>
            </div>

            <form onSubmit={handleSubscribe} className="pt-1">
              <label
                htmlFor="footer-newsletter"
                className="mb-2 block text-xs font-semibold text-primary-text"
              >
                Newsletter
              </label>
              <div className="flex overflow-hidden rounded-full border border-border bg-surface focus-within:border-primary">
                <input
                  id="footer-newsletter"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (subscribed) setSubscribed(false);
                  }}
                  placeholder="Enter your email"
                  className="min-w-0 flex-1 bg-transparent px-4 py-2.5 text-sm text-primary-text outline-none placeholder:text-muted-text"
                />
                <button
                  type="submit"
                  className="shrink-0 cursor-pointer bg-primary px-5 text-sm font-medium text-white transition hover:bg-primary-hover hover:opacity-90"
                >
                  Subscribe
                </button>
              </div>
              {subscribed && (
                <p className="mt-2 text-xs text-emerald-600">
                  Subscribed successfully.
                </p>
              )}
            </form>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="mb-4 text-sm font-semibold text-primary-text">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm text-secondary-text">
              {QUICK_LINKS.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="transition hover:text-primary">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Categories */}
          <div className="lg:col-span-3">
            <h3 className="mb-4 text-sm font-semibold text-primary-text">
              Top Categories
            </h3>
            <ul className="space-y-2.5 text-sm text-secondary-text">
              {categories.length > 0 ? (
                categories.map((category) => (
                  <li key={category}>
                    <Link
                      href={`/products?category=${encodeURIComponent(category)}`}
                      className="transition hover:text-primary"
                    >
                      {category}
                    </Link>
                  </li>
                ))
              ) : (
                <>
                  <li>
                    <Link
                      href="/products"
                      className="transition hover:text-primary"
                    >
                      All Products
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/offers"
                      className="transition hover:text-primary"
                    >
                      Flash Deals
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/shops"
                      className="transition hover:text-primary"
                    >
                      Featured Shops
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Customer Care */}
          <div className="lg:col-span-3">
            <h3 className="mb-4 text-sm font-semibold text-primary-text">
              Customer Care
            </h3>
            <ul className="space-y-2.5 text-sm text-secondary-text">
              {CUSTOMER_LINKS.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="transition hover:text-primary">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* الشريط السفلي */}
      <div className="border-t border-border bg-surface">
        <div className="page-container flex flex-col items-center justify-between gap-4 py-5 text-xs text-muted-text sm:flex-row">
          <p>© {year} Esraa Shop. All rights reserved.</p>

          <div className="flex flex-wrap items-center gap-5">
            {LEGAL_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="transition hover:text-primary"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}