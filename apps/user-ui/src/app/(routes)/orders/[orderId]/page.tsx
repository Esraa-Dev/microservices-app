
"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Package,
  MapPin,
  Tag,
  CheckCircle2,
} from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";

interface OrderProduct {
  id: string;
  title: string;
  images?: { url: string }[];
}

interface OrderItemDetail {
  id: string;
  productId: string;
  quantity: number;
  price: number;
  selectedOptions?: Record<string, unknown> | null;
  product?: OrderProduct;
}

interface ShippingAddressDetail {
  id: string;
  label?: string;
  street: string;
  city: string;
  zip: string;
  country: string;
}

interface CouponDetail {
  id: string;
  public_name: string;
  discountType: string;
  discountValue: number;
  discountCode: string;
}

interface OrderDetailsData {
  id: string;
  total: number;
  discountAmount?: number | null;
  status: string;
  deliveryStatus: string;
  createdAt: string;
  updatedAt: string;
  shippingAddress?: ShippingAddressDetail | null;
  couponCode?: CouponDetail | null;
  items: OrderItemDetail[];
}

const DELIVERY_STEPS = [
  "Ordered",
  "Packed",
  "Shipped",
  "Out for Delivery",
  "Delivered",
];

const getDeliveryStepIndex = (deliveryStatus?: string) => {
  if (!deliveryStatus) return 0;

  const index = DELIVERY_STEPS.findIndex(
    (step) => step.toLowerCase() === deliveryStatus.toLowerCase()
  );

  return index >= 0 ? index : 0;
};

const formatCurrency = (amount?: number | null) => {
  const safeAmount = typeof amount === "number" ? amount : 0;
  return `$${safeAmount.toFixed(2)}`;
};

const OrderDetailsPage = () => {
  const params = useParams<{ orderId: string }>();
  const router = useRouter();
  const orderId = params?.orderId;

  const {
    data: order,
    isLoading,
    isError,
    refetch,
  } = useQuery<OrderDetailsData>({
    queryKey: ["order-details", orderId],
    enabled: Boolean(orderId),
    queryFn: async () => {
      const response = await axiosInstance.get(
        `/order/get-order-details/${orderId}`
      );

      return response.data.order;
    },
  });

  if (isLoading) {
    return (
      <section className="page-container py-10 text-center text-sm text-secondary-text">
        Loading order details...
      </section>
    );
  }

  if (isError || !order) {
    return (
      <section className="page-container space-y-4 py-10 text-center">
        <p className="text-sm text-red-500">
          Could not load order details.
        </p>

        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white"
          >
            Retry
          </button>

          <button
            type="button"
            onClick={() => router.back()}
            className="cursor-pointer rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-primary-text"
          >
            Go Back
          </button>
        </div>
      </section>
    );
  }

  const activeStepIndex = getDeliveryStepIndex(order.deliveryStatus);

  const couponLabel =
    typeof order.couponCode === "object" && order.couponCode !== null
      ? `${order.couponCode.discountCode} (${order.couponCode.public_name})`
      : "None";

  const progressWidth =
    (activeStepIndex / (DELIVERY_STEPS.length - 1)) * 100;

  return (
    <section className="page-container space-y-6 py-8 sm:py-10">
      <div className="flex-between flex-wrap gap-3">
        <div>
          <button
            type="button"
            onClick={() => router.back()}
            className="mb-2 inline-flex cursor-pointer items-center gap-2 text-sm text-secondary-text transition-colors hover:text-primary-text"
          >
            <ArrowLeft className="size-4" />
            <span>Back</span>
          </button>

          <h1 className="text-2xl font-semibold text-primary-text">
            Order #{order.id}
          </h1>

          <p className="mt-1 text-xs text-secondary-text">
            Placed on {new Date(order.createdAt).toLocaleDateString()}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-primary-text">
            Status: {order.status}
          </span>

          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            {order.deliveryStatus}
          </span>
        </div>
      </div>

      {/* Delivery Progress */}
      <div className="rounded-xl border border-border bg-background p-6">
        <div className="mb-8 flex items-center gap-2">
          <CheckCircle2 className="size-5 text-primary" />

          <h2 className="text-base font-semibold text-primary-text">
            Delivery Progress
          </h2>
        </div>

        <div className="relative px-2">
          <div className="absolute left-[10%] right-[10%] top-4 h-1 rounded-full bg-border" />

          <div
            className="absolute left-[10%] top-4 h-1 rounded-full bg-primary transition-all duration-500"
            style={{
              width: `${progressWidth * 0.8}%`,
            }}
          />

          <div className="relative grid grid-cols-5">
            {DELIVERY_STEPS.map((step, index) => {
              const isCompleted = index < activeStepIndex;
              const isCurrent = index === activeStepIndex;
              const isActive = index <= activeStepIndex;

              return (
                <div
                  key={step}
                  className="flex flex-col items-center text-center"
                >
                  <div
                    className={`z-10 flex size-9 items-center justify-center rounded-full border-2 transition-all duration-300 ${
                      isActive
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-background text-secondary-text"
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="size-5" />
                    ) : (
                      <span className="text-xs font-semibold">
                        {index + 1}
                      </span>
                    )}
                  </div>

                  <span
                    className={`mt-3 text-[10px] font-medium sm:text-xs ${
                      isCurrent
                        ? "text-primary"
                        : isCompleted
                          ? "text-primary-text"
                          : "text-secondary-text"
                    }`}
                  >
                    {step}
                  </span>

                  {isCurrent && (
                    <span className="mt-1 text-[10px] font-medium text-primary">
                      Current
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Order Summary & Shipping */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-border bg-background p-6">
          <div className="flex items-center gap-2">
            <Tag className="size-5 text-primary" />

            <h2 className="text-base font-semibold text-primary-text">
              Order Summary
            </h2>
          </div>

          <div className="space-y-2 border-t border-border pt-3 text-sm">
            <div className="flex-between">
              <span className="text-secondary-text">Order Status</span>

              <span className="font-medium text-primary-text">
                {order.status}
              </span>
            </div>

            <div className="flex-between">
              <span className="text-secondary-text">Coupon</span>

              <span className="font-medium text-primary-text">
                {couponLabel}
              </span>
            </div>

            <div className="flex-between">
              <span className="text-secondary-text">Discount Amount</span>

              <span className="font-medium text-primary-text">
                {formatCurrency(order.discountAmount)}
              </span>
            </div>

            <div className="flex-between border-t border-border pt-2">
              <span className="font-medium text-primary-text">Total</span>

              <span className="text-base font-semibold text-primary">
                {formatCurrency(order.total)}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-border bg-background p-6">
          <div className="flex items-center gap-2">
            <MapPin className="size-5 text-primary" />

            <h2 className="text-base font-semibold text-primary-text">
              Shipping Address
            </h2>
          </div>

          {order.shippingAddress ? (
            <div className="space-y-1 border-t border-border pt-3 text-sm text-primary-text">
              <p>{order.shippingAddress.street}</p>

              <p className="text-secondary-text">
                {order.shippingAddress.city}, {order.shippingAddress.country} -{" "}
                {order.shippingAddress.zip}
              </p>
            </div>
          ) : (
            <p className="border-t border-border pt-3 text-sm text-secondary-text">
              No shipping address attached to this order.
            </p>
          )}
        </div>
      </div>

      {/* Order Items */}
      <div className="rounded-xl border border-border bg-background p-6">
        <div className="mb-4 flex items-center gap-2">
          <Package className="size-5 text-primary" />

          <h2 className="text-base font-semibold text-primary-text">
            Order Items ({order.items?.length ?? 0})
          </h2>
        </div>

        <div className="divide-y divide-border">
          {order.items?.map((item) => {
            const imageUrl = item.product?.images?.[0]?.url;

            return (
              <div
                key={item.id}
                className="flex-between flex-wrap gap-4 py-4 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-4">
                  <div className="flex size-16 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={item.product?.title || "Product"}
                        className="size-full object-cover"
                      />
                    ) : (
                      <Package className="size-6 text-secondary-text" />
                    )}
                  </div>

                  <div>
                    <p className="text-sm font-medium text-primary-text">
                      {item.product?.title || `Product #${item.productId}`}
                    </p>

                    <p className="mt-1 text-xs text-secondary-text">
                      Quantity: {item.quantity} • Unit Price:{" "}
                      {formatCurrency(item.price)}
                    </p>
                  </div>
                </div>

                <div className="text-sm font-semibold text-primary-text">
                  {formatCurrency(item.price * item.quantity)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default OrderDetailsPage;
