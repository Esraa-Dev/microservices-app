'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  X,
  ShoppingCart,
  Heart,
  MapPin,
  MessageCircle,
  Truck,
  Minus,
  Plus,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import Rating from '../rating';
import { useStore } from '@/store';
import { useUser } from '@/hooks/useUser';
import useLocationTracking from '@/hooks/useLocationTracking';
import useDeviceTracking from '@/hooks/useDeviceTracking';

type ProductImage = {
  id?: string;
  url: string;
};

type Product = {
  id: string;
  title: string;
  slug: string;
  short_description: string;
  images: ProductImage[];
  sale_price: number;
  regular_price: number;
  ratings: number;
  stock: number;
  total_sales: number;
  brand?: string | null;
  colors?: string[];
  sizes?: string[];
  shop?: {
    id: string;
    name: string;
    avatar?: string | null;
    address?: string | null;
  };
};

type ProductDetailsCardProps = {
  data: Product;
  setOpen: (open: boolean) => void;
};

const ProductDetailsCard = ({ data, setOpen }: ProductDetailsCardProps) => {
  const router = useRouter();

  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [estimatedDelivery, setEstimatedDelivery] = useState<string>('');

  const wishlist = useStore((state: any) => state.wishlist);
  const isInWishlist = wishlist.some((item: Product) => item.id === data.id);
  const removeFromWishlist = useStore((state: any) => state.removeFromWishlist);
  const addToWishlist = useStore((state: any) => state.addToWishlist);

  const cart = useStore((state: any) => state.cart);
  const addToCart = useStore((state: any) => state.addToCart);
  const isInCart = cart.some((item: Product) => item.id === data.id);

  const userHook = useUser() as { user?: { id?: string } | null; isLoading?: boolean };
  const user = userHook?.user;
  const isUserLoading = Boolean(userHook?.isLoading);

  const location = useLocationTracking();
  const deviceInfo = useDeviceTracking();

  const images = data.images ?? [];
  const isOutOfStock = data.stock <= 0;

  useEffect(() => {
    const delivery = new Date();
    delivery.setDate(delivery.getDate() + 5);
    setEstimatedDelivery(delivery.toDateString());
  }, []);

  const prevImage = () => {
    if (images.length === 0) return;
    setActiveImage((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const nextImage = () => {
    if (images.length === 0) return;
    setActiveImage((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const increaseQuantity = () => {
    setQuantity((prev) => Math.min(prev + 1, data.stock));
  };

  const decreaseQuantity = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleChatSeller = () => {
    if (!data.shop?.id || isUserLoading) return;

    setOpen(false);

    const target = `/inbox?shopId=${encodeURIComponent(data.shop.id)}`;
    if (!user?.id) {
      router.push(`/login?redirect=${encodeURIComponent(target)}`);
      return;
    }

    router.push(target);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-5"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={data.title}
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[95dvh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-background shadow-2xl sm:max-h-[90dvh]"
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close modal"
          className="absolute right-4 top-4 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-primary-text transition hover:border-primary hover:text-primary"
        >
          <X size={18} />
        </button>

        <div className="grid grid-cols-1 gap-6 p-4 sm:p-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {/* LEFT: PRODUCT IMAGES */}
          <div className="min-w-0 space-y-3">
            <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-border bg-surface">
              {images[activeImage]?.url ? (
                <Image
                  src={images[activeImage].url}
                  alt={`${data.title} - Image ${activeImage + 1}`}
                  fill
                  sizes="(max-width: 767px) 100vw, 50vw"
                  className="object-contain p-5"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-secondary-text">
                  No image available
                </div>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prevImage}
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-background/90 text-primary-text shadow-sm transition hover:border-primary hover:text-primary"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  <button
                    type="button"
                    onClick={nextImage}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-background/90 text-primary-text shadow-sm transition hover:border-primary hover:text-primary"
                  >
                    <ChevronRight size={16} />
                  </button>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="grid w-full grid-cols-4 gap-2 sm:grid-cols-5">
                {images.map((image, index) => (
                  <button
                    key={image.id ?? index}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    aria-label={`View image ${index + 1}`}
                    aria-pressed={activeImage === index}
                    className={`relative aspect-square w-full cursor-pointer overflow-hidden rounded-lg border transition ${
                      activeImage === index
                        ? 'border-2 border-primary ring-2 ring-primary/15'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <Image
                      src={image.url}
                      alt={`${data.title} thumbnail ${index + 1}`}
                      fill
                      sizes="96px"
                      className="object-contain p-1.5"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: PRODUCT DETAILS */}
          <div className="flex min-w-0 flex-col gap-4">
            {data.shop && (
              <div className="flex items-center gap-3 border-b border-border pb-4 pr-10">
                {data.shop.avatar ? (
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-border bg-surface">
                    <Image
                      src={data.shop.avatar}
                      alt={data.shop.name}
                      fill
                      sizes="44px"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-base font-semibold text-primary">
                    {data.shop.name?.charAt(0)}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-primary-text">
                    {data.shop.name}
                  </p>
                  {data.shop.address && (
                    <p className="flex items-center gap-1 text-xs text-secondary-text">
                      <MapPin size={13} className="shrink-0" />
                      <span className="truncate">{data.shop.address}</span>
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isUserLoading}
                  onClick={handleChatSeller}
                  className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-primary transition hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <MessageCircle size={15} />
                  Chat
                </button>
              </div>
            )}

            <h2 className="text-xl font-semibold text-primary-text sm:text-2xl">
              {data.title}
            </h2>

            <div className="flex flex-wrap items-center gap-3">
              <Rating rating={data.ratings} />
              {data.total_sales > 0 && (
                <span className="text-xs text-secondary-text">
                  {data.total_sales.toLocaleString()} sold
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-2xl font-bold text-primary">
                ${data.sale_price.toFixed(2)}
              </span>
              {data.regular_price > data.sale_price && (
                <span className="text-sm text-secondary-text line-through">
                  ${data.regular_price.toFixed(2)}
                </span>
              )}
            </div>

            {data.short_description && (
              <p className="whitespace-pre-wrap text-sm leading-6 text-secondary-text">
                {data.short_description}
              </p>
            )}

            {data.brand && (
              <p className="text-sm text-primary-text">
                <span className="font-semibold">Brand:</span> {data.brand}
              </p>
            )}

            {(data.colors?.length ?? 0) > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-primary-text">
                  Available Colors
                </p>
                <div className="flex flex-wrap gap-2">
                  {data.colors?.map((color) => (
                    <span
                      key={color}
                      className="rounded-md border border-border bg-surface px-3 py-1 text-xs text-primary-text"
                    >
                      {color}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(data.sizes?.length ?? 0) > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-primary-text">
                  Available Sizes
                </p>
                <div className="flex flex-wrap gap-2">
                  {data.sizes?.map((size) => (
                    <span
                      key={size}
                      className="rounded-md border border-border bg-surface px-3 py-1 text-xs text-primary-text"
                    >
                      {size}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="text-sm">
              <span className="font-medium text-primary-text">
                Availability:{' '}
              </span>
              <span
                className={
                  isOutOfStock
                    ? 'font-medium text-red-600'
                    : 'font-medium text-emerald-600'
                }
              >
                {isOutOfStock ? 'Out of stock' : `${data.stock} in stock`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-medium text-primary-text">
                Quantity:
              </span>

              <div className="flex items-center overflow-hidden rounded-lg border border-border bg-background">
                <button
                  type="button"
                  onClick={decreaseQuantity}
                  disabled={quantity <= 1 || isOutOfStock}
                  aria-label="Decrease quantity"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus size={16} />
                </button>
                <span className="min-w-10 text-center text-sm font-semibold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={increaseQuantity}
                  disabled={quantity >= data.stock || isOutOfStock}
                  aria-label="Increase quantity"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus size={16} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (isInWishlist) {
                    removeFromWishlist(data.id, user, location, deviceInfo);
                  } else {
                    addToWishlist(data, user, location, deviceInfo);
                  }
                }}
                aria-label={
                  isInWishlist ? 'Remove from wishlist' : 'Add to wishlist'
                }
                aria-pressed={isInWishlist}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-border text-primary-text transition hover:border-primary hover:text-primary"
              >
                <Heart
                  size={18}
                  className={
                    isInWishlist
                      ? 'fill-primary text-primary'
                      : 'text-primary-text'
                  }
                />
              </button>
            </div>

            <button
              type="button"
              disabled={isOutOfStock || isInCart}
              onClick={() =>
                addToCart(data, user, location, deviceInfo, quantity)
              }
              aria-label={
                isInCart ? 'Product already in cart' : 'Add product to cart'
              }
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingCart size={18} />
              {isInCart ? 'In Cart' : 'Add to Cart'}
            </button>

            {estimatedDelivery && (
              <div className="flex items-center gap-2 border-t border-border pt-4 text-sm text-secondary-text">
                <Truck size={18} className="shrink-0 text-primary" />
                <span>
                  Estimated delivery:{' '}
                  <strong className="text-primary-text">
                    {estimatedDelivery}
                  </strong>
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailsCard;