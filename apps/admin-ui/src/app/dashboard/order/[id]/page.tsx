
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import axiosInstance from "@/utils/axiosInstance";

import {
  ArrowLeft,
  Check,
  Package,
  Truck,
  MapPin,
  CreditCard,
  CalendarDays,
  Tag,
} from "lucide-react";

interface ShippingAddress {
  id: string;
  label: string;
  street: string;
  city: string;
  zip: string;
  country: string;
}

interface ProductImage {
  id: string;
  url: string;
}

interface Product {
  id: string;
  title: string;
  images: ProductImage[];
}

interface SelectedOptionValue {
  value?: string | number;
  background?: string;
  price?: number;
  cost?: number;
  sizeCost?: number;
}

type SelectedOptions = Record<
  string,
  string | number | boolean | SelectedOptionValue | null
>;

interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  price: number;
  selectedOptions: SelectedOptions | null;
  product?: Product;
}

interface Coupon {
  id: string;
  public_name: string;
  discountType: string;
  discountValue: number;
  discountCode: string;
}

interface Order {
  id: string;
  total: number;
  status: string;
  deliveryStatus: string;
  couponCode: Coupon | null;
  discountAmount: number | null;
  createdAt: string;
  shippingAddress: ShippingAddress | null;
  items: OrderItem[];
}

interface OrderResponse {
  success: boolean;
  order: Order;
}

const deliverySteps = [
  "Ordered",
  "Packed",
  "Shipped",
  "Out for Delivery",
  "Delivered",
];

const normalizeStatus = (status: string) =>
  status.toLowerCase().replace(/[_-]/g, " ").trim();

const getDeliveryStep = (status: string) => {
  const normalizedStatus = normalizeStatus(status);

  const aliases: Record<string, string> = {
    processing: "ordered",
    "outfordelivery": "out for delivery",
  };

  const currentStatus = aliases[normalizedStatus] ?? normalizedStatus;

  return deliverySteps.findIndex(
    (step) => normalizeStatus(step) === currentStatus
  );
};

const formatDate = (date: string) => {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Invalid date";
  }

  return parsedDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const getOptionValue = (
  option: SelectedOptions[string]
): string => {
  if (option === null || option === undefined) return "";

  if (typeof option === "object") {
    return option.value !== undefined
      ? String(option.value)
      : "";
  }

  return String(option);
};

const getOptionCost = (
  option: SelectedOptions[string]
): number | null => {
  if (typeof option !== "object" || option === null) {
    return null;
  }

  const cost = option.sizeCost ?? option.cost ?? option.price;

  return typeof cost === "number" ? cost : null;
};

const OrderDetailsPage = () => {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const id = params.id;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const getOrderDetails = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await axiosInstance.get<OrderResponse>(
          `/order/get-order-details/${encodeURIComponent(id)}`
        );

        if (isMounted) {
          setOrder(response.data.order);
        }
      } catch (error) {
        console.error("Failed to fetch order details:", error);

        if (isMounted) {
          setError("Failed to load order details. Please try again.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    if (id) {
      getOrderDetails();
    }

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center">
        <div className="size-9 animate-spin rounded-full border-2 border-border border-t-primary" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex min-h-96 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-surface p-8 text-center">
        <p className="text-sm text-secondary-text">
          {error ?? "Order not found."}
        </p>

        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary-hover"
        >
          Go Back
        </button>
      </div>
    );
  }

  const currentStep = getDeliveryStep(order.deliveryStatus);

  return (
    <section className="w-full space-y-6">
      {/* Header */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            className="flex size-10 items-center justify-center rounded-lg border border-border hover:border-primary hover:text-primary"
          >
            <ArrowLeft size={18} />
          </button>

          <div>
            <h1 className="text-2xl font-semibold text-primary-text">
              Order Details
            </h1>

            <p className="mt-1 text-sm text-secondary-text">
              Order #{order.id.slice(-6).toUpperCase()}
            </p>
          </div>
        </div>

        <span className="rounded-lg bg-primary/10 px-3 py-2 text-sm font-medium text-primary">
          {order.deliveryStatus}
        </span>
      </div>

      {/* Delivery Progress */}

      <div className="rounded-xl border border-border bg-background p-6">
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-primary-text">
            Order Tracking
          </h2>

          <p className="mt-1 text-sm text-secondary-text">
            Track your order delivery progress.
          </p>
        </div>

        <div className="relative">
          <div className="absolute left-0 right-0 top-5 hidden h-0.5 bg-border sm:block" />

          <div
            className="absolute left-0 top-5 hidden h-0.5 bg-primary transition-all sm:block"
            style={{
              width: `${
                currentStep < 0
                  ? 0
                  : (currentStep / (deliverySteps.length - 1)) * 100
              }%`,
            }}
          />

          <div className="relative grid grid-cols-5 gap-2">
            {deliverySteps.map((step, index) => {
              const isCompleted =
                currentStep >= 0 && index <= currentStep;

              const isCurrent = index === currentStep;

              return (
                <div
                  key={step}
                  className="flex flex-col items-center gap-3 text-center"
                >
                  <div
                    className={`z-10 flex size-10 items-center justify-center rounded-full border-2 transition-colors ${
                      isCompleted
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-background text-muted-text"
                    } ${
                      isCurrent
                        ? "ring-4 ring-primary/15"
                        : ""
                    }`}
                  >
                    {isCompleted ? (
                      <Check size={18} />
                    ) : (
                      <Package size={17} />
                    )}
                  </div>

                  <span
                    className={`text-[10px] font-medium sm:text-xs ${
                      isCompleted
                        ? "text-primary"
                        : "text-secondary-text"
                    }`}
                  >
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Order Information */}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Payment Information */}

        <div className="rounded-xl border border-border bg-background p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CreditCard size={20} />
            </div>

            <h2 className="text-lg font-semibold text-primary-text">
              Payment Information
            </h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-secondary-text">
                Payment Status
              </span>

              <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium capitalize text-green-600">
                {order.status}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-secondary-text">
                Total Paid
              </span>

              <span className="font-semibold text-primary-text">
                ${order.total.toFixed(2)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-secondary-text">
                Discount
              </span>

              <span className="font-medium text-primary-text">
                ${Number(order.discountAmount ?? 0).toFixed(2)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-secondary-text">
                Coupon
              </span>

              <span className="font-medium text-primary-text">
                {order.couponCode?.public_name ?? "No coupon"}
              </span>
            </div>
          </div>
        </div>

        {/* Order Date */}

        <div className="rounded-xl border border-border bg-background p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CalendarDays size={20} />
            </div>

            <h2 className="text-lg font-semibold text-primary-text">
              Order Information
            </h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-secondary-text">
                Order ID
              </span>

              <span className="max-w-[60%] truncate text-sm font-medium text-primary-text">
                {order.id}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-secondary-text">
                Created At
              </span>

              <span className="text-sm font-medium text-primary-text">
                {formatDate(order.createdAt)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-secondary-text">
                Delivery Status
              </span>

              <span className="text-sm font-medium capitalize text-primary">
                {order.deliveryStatus}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Shipping Address */}

      <div className="rounded-xl border border-border bg-background p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <MapPin size={20} />
          </div>

          <h2 className="text-lg font-semibold text-primary-text">
            Shipping Address
          </h2>
        </div>

        {order.shippingAddress ? (
          <div className="space-y-2 text-sm text-secondary-text">
            <p className="font-semibold text-primary-text">
              {order.shippingAddress.label}
            </p>

            <p>{order.shippingAddress.street}</p>

            <p>
              {order.shippingAddress.city},{" "}
              {order.shippingAddress.zip}
            </p>

            <p>{order.shippingAddress.country}</p>
          </div>
        ) : (
          <p className="text-sm text-secondary-text">
            No shipping address available.
          </p>
        )}
      </div>

      {/* Order Items */}

      <div className="overflow-hidden rounded-xl border border-border bg-background">
        <div className="border-b border-border p-6">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Truck size={20} />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-primary-text">
                Order Items
              </h2>

              <p className="mt-1 text-sm text-secondary-text">
                {order.items.length} Products
              </p>
            </div>
          </div>
        </div>

        <div className="divide-y divide-border">
          {order.items.map((item) => {
            const selectedOptions = item.selectedOptions ?? {};

            return (
              <div
                key={item.id}
                className="flex flex-col gap-4 p-6 sm:flex-row sm:items-start"
              >
                {/* Product Image */}

                <div className="size-24 shrink-0 overflow-hidden rounded-lg border border-border bg-surface">
                  {item.product?.images?.[0]?.url ? (
                    <img
                      src={item.product.images[0].url}
                      alt={item.product.title}
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-muted-text">
                      <Package size={28} />
                    </div>
                  )}
                </div>

                {/* Product Details */}

                <div className="min-w-0 flex-1 space-y-3">
                  <div>
                    <h3 className="font-semibold text-primary-text">
                      {item.product?.title ?? "Product unavailable"}
                    </h3>

                    <p className="mt-1 text-sm text-secondary-text">
                      Product ID: {item.productId}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {Object.entries(selectedOptions).map(
                      ([key, option]) => {
                        const value = getOptionValue(option);
                        const cost = getOptionCost(option);

                        const background =
                          typeof option === "object" && option !== null
                            ? option.background
                            : undefined;

                        return (
                          <div
                            key={key}
                            className="flex items-center gap-2 rounded-lg bg-surface px-3 py-2 text-xs"
                          >
                            <span className="capitalize text-secondary-text">
                              {key}:
                            </span>

                            {background && (
                              <span
                                className="size-4 rounded-full border border-border"
                                style={{ backgroundColor: background }}
                              />
                            )}

                            <span className="font-medium text-primary-text">
                              {value || "N/A"}
                            </span>

                            {cost !== null && (
                              <span className="text-secondary-text">
                                (+${cost.toFixed(2)})
                              </span>
                            )}
                          </div>
                        );
                      }
                    )}
                  </div>

                  <p className="text-sm text-secondary-text">
                    Quantity:{" "}
                    <span className="font-medium text-primary-text">
                      {item.quantity}
                    </span>
                  </p>
                </div>

                {/* Item Price */}

                <div className="shrink-0 sm:text-right">
                  <p className="text-sm text-secondary-text">
                    Item Price
                  </p>

                  <p className="mt-1 font-semibold text-primary-text">
                    ${item.price.toFixed(2)}
                  </p>

                  <p className="mt-1 text-xs text-secondary-text">
                    Total: ${(item.price * item.quantity).toFixed(2)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Final Total */}

      <div className="flex justify-end">
        <div className="w-full max-w-sm rounded-xl border border-border bg-background p-6">
          <div className="flex items-center justify-between">
            <span className="text-sm text-secondary-text">
              Total Paid
            </span>

            <span className="text-2xl font-bold text-primary">
              ${order.total.toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default OrderDetailsPage;
