"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  MapPin,
  Clock,
  Globe,
  Users,
  Star,
  Store,
  UserPlus,
  UserCheck,
  Calendar,
  Video,
  Share2,
} from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";
import { useUser } from "@/hooks/useUser";
import useLocationTracking from "@/hooks/useLocationTracking";
import useDeviceTracking from "@/hooks/useDeviceTracking";

const PAGE_SIZE = 10;

interface ShopImage {
  url?: string;
  fileId?: string;
}

interface ShopReview {
  id: string;
  rating: number;
  reviews?: string | null;
  createdAt?: string;
  user?: {
    id: string;
    name: string;
    avatar?: ShopImage | null;
  };
}

export interface SellerProductItem {
  id: string;
  title: string;
  slug: string;
  sale_price: number;
  regular_price: number;
  ratings?: number;
  images?: { id: string; url: string }[];
}

export interface SellerProductsResponse {
  products: SellerProductItem[];
  totalPages: number | null;
}

export interface ShopData {
  id: string;
  name: string;
  bio?: string | null;
  avatar?: ShopImage | null;
  category?: string;
  coverBanner?: string | null;
  address?: string | null;
  opening_hours?: string | null;
  website?: string | null;
  social_links?:
    | Record<string, string>
    | { platform?: string; url?: string }[]
    | null;
  rating?: number | null;
  createdAt?: string;
  reviews?: ShopReview[];
}

export interface SellerProfileProps {
  shop: ShopData;
  followersCount: number;
}

export const getSellerProducts = async (
  shopId: string,
  page: number
): Promise<SellerProductsResponse> => {
  const res = await axiosInstance.get<{
    products?: SellerProductItem[];
    totalPages?: number;
    pagination?: { totalPages?: number };
  }>(`/products/get-seller-product/${shopId}?page=${page}&limit=${PAGE_SIZE}`);

  const totalPages =
    res.data?.pagination?.totalPages ?? res.data?.totalPages ?? null;

  return {
    products: res.data?.products ?? [],
    totalPages,
  };
};

const getSellerEvents = async (
  shopId: string,
  page = 1
): Promise<SellerProductItem[]> => {
  const res = await axiosInstance.get<{ products?: SellerProductItem[] }>(
    `/products/get-seller-events/${shopId}?page=${page}&limit=${PAGE_SIZE}`
  );
  return res.data?.products ?? [];
};

const sendShopVisitEvent = async (payload: {
  userId: string;
  shopId: string;
  action: "shop_visit";
  country?: string;
  city?: string;
  device?: string;
}) => {
  await axiosInstance.post("/products/shop-visit", payload);
};

const resolveSocialLink = (
  socialLinks: ShopData["social_links"],
  target: "youtube" | "x"
): string | null => {
  if (!socialLinks) return null;

  if (Array.isArray(socialLinks)) {
    const matched = socialLinks.find(
      (item) => item.platform?.toLowerCase() === target
    );
    return matched?.url || null;
  }

  if (typeof socialLinks === "object") {
    const map = socialLinks as Record<string, string>;
    if (target === "youtube") {
      return map.youtube || map.YouTube || null;
    }
    return map.x || map.X || map.twitter || map.Twitter || null;
  }

  return null;
};

const SellerCardItem = ({ item }: { item: SellerProductItem }) => {
  const thumbnail = item.images?.[0]?.url || "/images/placeholder-product.png";

  return (
    <Link
      href={`/product/${item.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-background transition-all hover:border-primary"
    >
      <div className="aspect-square w-full overflow-hidden bg-surface">
        <img
          src={thumbnail}
          alt={item.title}
          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
        <h3 className="line-clamp-2 text-sm font-semibold text-primary-text group-hover:text-primary">
          {item.title}
        </h3>

        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-primary">
              ${item.sale_price}
            </span>
            {item.regular_price > item.sale_price && (
              <span className="text-xs text-muted-text line-through">
                ${item.regular_price}
              </span>
            )}
          </div>

          {typeof item.ratings === "number" && (
            <span className="inline-flex items-center gap-1 text-xs text-secondary-text">
              <Star className="size-3.5 fill-primary text-primary" />
              {item.ratings.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};

const SellerGridSkeleton = () => {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {Array.from({ length: PAGE_SIZE }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse overflow-hidden rounded-xl border border-border bg-background"
        >
          <div className="aspect-square w-full bg-surface" />
          <div className="space-y-2 p-3.5">
            <div className="h-4 w-3/4 rounded bg-surface" />
            <div className="h-4 w-1/3 rounded bg-surface" />
          </div>
        </div>
      ))}
    </div>
  );
};

const SellerProfile = ({ shop, followersCount }: SellerProfileProps) => {
  const [activeTab, setActiveTab] = useState<"products" | "offers" | "reviews">(
    "products"
  );
  const [page, setPage] = useState<number>(1);
  const [isFollowing, setIsFollowing] = useState<boolean>(false);
  const [followerCount, setFollowerCount] = useState<number>(
    followersCount ?? 0
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const { user } = useUser();
  const location = useLocationTracking();
  const deviceInfo = useDeviceTracking();

  const shopId = shop.id;

  useEffect(() => {
    setFollowerCount(followersCount ?? 0);
  }, [followersCount, shopId]);

  useEffect(() => {
    let mounted = true;

    const fetchFollowStatus = async () => {
      if (!shopId) return;
      try {
        const res = await axiosInstance.get<{
          is_following?: unknown | null;
          isFollowing?: unknown | null;
        }>(`/products/is-following/${shopId}`);

        if (!mounted) return;
        const followValue =
          res.data?.is_following !== undefined
            ? res.data.is_following
            : res.data?.isFollowing;
        setIsFollowing(followValue !== null && followValue !== undefined);
      } catch (error) {
        console.error("Failed to fetch follow status", error);
        if (mounted) {
          setIsFollowing(false);
        }
      }
    };

    fetchFollowStatus();

    return () => {
      mounted = false;
    };
  }, [shopId]);

  useEffect(() => {
    if (!user?.id || !shopId || !location || !deviceInfo) return;

    sendShopVisitEvent({
      userId: user.id,
      shopId,
      action: "shop_visit",
      country: location.country,
      city: location.city,
      device: deviceInfo,
    }).catch((error) => {
      console.error("Failed to send shop visit event", error);
    });
  }, [user?.id, shopId, location, deviceInfo]);

  const {
    data: productsData,
    isLoading: isProductsLoading,
    isError: isProductsError,
  } = useQuery<SellerProductsResponse>({
    queryKey: ["seller-products", shopId, page],
    queryFn: () => getSellerProducts(shopId, page),
    enabled: Boolean(shopId),
    staleTime: 1000 * 60 * 5,
  });

  const products = productsData?.products ?? [];
  const totalPages = productsData?.totalPages ?? null;
  const hasNextPage =
    totalPages !== null ? page < totalPages : products.length === PAGE_SIZE;

  const {
    data: offers = [],
    isLoading: isOffersLoading,
    isError: isOffersError,
  } = useQuery<SellerProductItem[]>({
    queryKey: ["seller-offers", shopId],
    queryFn: () => getSellerEvents(shopId, 1),
    enabled: Boolean(shopId),
    staleTime: 1000 * 60 * 5,
  });

  const followMutation = useMutation({
    mutationFn: async () => {
      if (isFollowing) {
        return axiosInstance.post("/products/unfollow-shop", { shopId });
      }
      return axiosInstance.post("/products/follow-shop", { shopId });
    },
    onSuccess: () => {
      setStatusMessage(null);
      if (isFollowing) {
        setFollowerCount((prev) => Math.max(prev - 1, 0));
      } else {
        setFollowerCount((prev) => prev + 1);
      }
      setIsFollowing((prev) => !prev);
      queryClient.invalidateQueries({ queryKey: ["isFollowing", shopId] });
    },
    onError: (error) => {
      console.error("Failed to toggle follow status", error);
      setStatusMessage("Failed to follow/unfollow shop");
    },
  });

  const handleToggleFollow = () => {
    setStatusMessage(null);
    followMutation.mutate();
  };

  const reviews = shop.reviews ?? [];
  const youtubeLink = resolveSocialLink(shop.social_links, "youtube");
  const xLink = resolveSocialLink(shop.social_links, "x");
  const joinedAtText = shop.createdAt
    ? new Date(shop.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  const tabs: { key: "products" | "offers" | "reviews"; label: string }[] = [
    { key: "products", label: "Products" },
    { key: "offers", label: "Offers" },
    { key: "reviews", label: "Reviews" },
  ];

  return (
    <section className="min-h-screen bg-background text-primary-text">
      <div className="h-48 w-full overflow-hidden border-b border-border bg-surface sm:h-64 lg:h-72">
        {shop.coverBanner ? (
          <img
            src={shop.coverBanner}
            alt={`${shop.name} cover`}
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-surface">
            <Store className="size-14 text-primary/60" />
          </div>
        )}
      </div>

      <div className="padding-x mx-auto max-w-7xl space-y-6 py-6 sm:py-8">
        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-border bg-surface p-5 sm:p-6 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-background sm:size-28">
              {shop.avatar?.url ? (
                <img
                  src={shop.avatar.url}
                  alt={shop.name}
                  className="size-full object-cover"
                />
              ) : (
                <Store className="size-10 text-secondary-text" />
              )}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold text-primary-text sm:text-2xl">
                  {shop.name}
                </h1>
                {shop.category && (
                  <span className="rounded-full border border-border bg-background px-3 py-0.5 text-xs font-medium text-primary">
                    {shop.category}
                  </span>
                )}
              </div>

              {shop.bio && (
                <p className="max-w-2xl text-sm text-secondary-text">
                  {shop.bio}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-secondary-text sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Star className="size-4 fill-primary text-primary" />
                  <strong className="font-semibold text-primary-text">
                    {(shop.rating ?? 0).toFixed(1)}
                  </strong>
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <Users className="size-4 text-primary" />
                  <strong className="font-semibold text-primary-text">
                    {followerCount}
                  </strong>
                  <span>Followers</span>
                </span>

                {shop.opening_hours && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="size-4 text-primary" />
                    <span>{shop.opening_hours}</span>
                  </span>
                )}

                {shop.address && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-4 text-primary" />
                    <span>{shop.address}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start gap-2 lg:items-end">
            <button
              type="button"
              disabled={followMutation.isPending}
              onClick={handleToggleFollow}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                isFollowing
                  ? "border border-border bg-background text-primary-text hover:border-primary hover:text-primary"
                  : "bg-primary text-white hover:bg-primary-hover"
              }`}
            >
              {isFollowing ? (
                <>
                  <UserCheck className="size-4" />
                  <span>Unfollow</span>
                </>
              ) : (
                <>
                  <UserPlus className="size-4" />
                  <span>Follow</span>
                </>
              )}
            </button>

            {statusMessage && (
              <span className="text-xs font-medium text-red-500">
                {statusMessage}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-border bg-surface p-5 md:grid-cols-3">
          <div className="space-y-1.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-text">
              Shop Details
            </h2>
            {joinedAtText && (
              <p className="flex items-center gap-2 text-sm text-primary-text">
                <Calendar className="size-4 text-primary" />
                <span>Joined at {joinedAtText}</span>
              </p>
            )}
            {shop.opening_hours && (
              <p className="flex items-center gap-2 text-sm text-secondary-text">
                <Clock className="size-4 text-primary" />
                <span>{shop.opening_hours}</span>
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-text">
              Website
            </h2>
            {shop.website ? (
              <a
                href={
                  shop.website.startsWith("http")
                    ? shop.website
                    : `https://${shop.website}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
              >
                <Globe className="size-4" />
                <span className="truncate">{shop.website}</span>
              </a>
            ) : (
              <p className="text-sm text-muted-text">No website link</p>
            )}
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-text">
              Follow Us
            </h2>
            <div className="flex items-center gap-2.5">
              {youtubeLink && (
                <a
                  href={youtubeLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-background text-primary-text transition-colors hover:border-primary hover:text-primary"
                >
                  <Video className="size-4" />
                </a>
              )}

              {xLink && (
                <a
                  href={xLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X"
                  className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-background text-primary-text transition-colors hover:border-primary hover:text-primary"
                >
                  <Share2 className="size-4" />
                </a>
              )}

              {!youtubeLink && !xLink && (
                <span className="text-sm text-muted-text">No social links</span>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            {tabs.map((tab) => {
              const isCurrent = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.key);
                    if (tab.key === "products") {
                      setPage(1);
                    }
                  }}
                  className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                    isCurrent
                      ? "bg-primary text-white"
                      : "bg-surface text-secondary-text hover:text-primary-text"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === "products" && (
            <div className="space-y-6">
              {isProductsLoading ? (
                <SellerGridSkeleton />
              ) : isProductsError ? (
                <div className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-red-500">
                  Failed to load products.
                </div>
              ) : products.length === 0 ? (
                <div className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-secondary-text">
                  No products found.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {products.map((product) => (
                    <SellerCardItem key={product.id} item={product} />
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={page <= 1 || isProductsLoading}
                  onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                  className="cursor-pointer rounded-lg border border-border bg-surface px-4 py-2 text-xs font-semibold text-primary-text transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>

                <span className="text-xs font-medium text-secondary-text">
                  {totalPages ? `Page ${page} of ${totalPages}` : `Page ${page}`}
                </span>

                <button
                  type="button"
                  disabled={!hasNextPage || isProductsLoading}
                  onClick={() => setPage((prev) => prev + 1)}
                  className="cursor-pointer rounded-lg border border-border bg-surface px-4 py-2 text-xs font-semibold text-primary-text transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}

          {activeTab === "offers" && (
            <div>
              {isOffersLoading ? (
                <SellerGridSkeleton />
              ) : isOffersError ? (
                <div className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-red-500">
                  Failed to load offers.
                </div>
              ) : offers.length === 0 ? (
                <div className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-secondary-text">
                  No offers available.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {offers.map((offer) => (
                    <SellerCardItem key={offer.id} item={offer} />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "reviews" && (
            <div>
              {reviews.length === 0 ? (
                <div className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-secondary-text">
                  No reviews yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {reviews.map((review) => (
                    <div
                      key={review.id}
                      className="space-y-2 rounded-xl border border-border bg-surface p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-primary-text">
                          {review.user?.name || "Customer"}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-semibold text-primary-text">
                          <Star className="size-3.5 fill-primary text-primary" />
                          {review.rating.toFixed(1)}
                        </span>
                      </div>

                      {review.reviews && (
                        <p className="text-sm text-secondary-text">
                          {review.reviews}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default SellerProfile;