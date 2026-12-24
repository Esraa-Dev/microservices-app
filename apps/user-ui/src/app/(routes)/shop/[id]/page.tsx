import type { Metadata } from "next";
import axiosInstance from "@/utils/axiosInstance";
import SellerProfile from "@/shared/modules/seller/seller-profile";

interface ShopAvatar {
  url?: string;
  fileId?: string;
}

export interface ShopDetails {
  id: string;
  name: string;
  bio?: string | null;
  avatar?: ShopAvatar | null;
  category?: string;
  coverBanner?: string | null;
  address?: string | null;
  opening_hours?: string | null;
  website?: string | null;
  social_links?: unknown;
  rating?: number | null;
  sellerId?: string;
  products?: unknown[];
  reviews?: unknown[];
}

export interface SellerDetailsResponse {
  success: boolean;
  shop: ShopDetails;
  followersCount: number;
}

interface PageProps {
  params: Promise<{ id: string }>;
}

const fetchSellerDetails = async (
  id: string
): Promise<SellerDetailsResponse | null> => {
  try {
    const response = await axiosInstance.get<SellerDetailsResponse>(
      `/products/get-seller-details/${id}`
    );
    return response.data;
  } catch {
    return null;
  }
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const data = await fetchSellerDetails(id);

  const title = data?.shop?.name || "Shop Marketplace";
  const description =
    data?.shop?.bio ||
    "Explore products and services from trusted sellers on Shop or E-Shop";
  const avatarUrl = data?.shop?.avatar?.url || "/images/default-shop.png";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [
        {
          url: avatarUrl,
          width: 800,
          height: 600,
          alt: data?.shop?.name || title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [avatarUrl],
    },
  };
}

const Page = async ({ params }: PageProps) => {
  const { id } = await params;
  const data = await fetchSellerDetails(id);

  if (!data?.shop) {
    return (
      <section className="page-container py-12 text-center">
        <h1 className="text-xl font-semibold text-primary-text">
          Shop not found
        </h1>
        <p className="mt-2 text-sm text-secondary-text">
          The shop you are looking for does not exist or is unavailable.
        </p>
      </section>
    );
  }

  return (
    <SellerProfile
      shop={data.shop}
      followersCount={data.followersCount ?? 0}
    />
  );
};

export default Page;