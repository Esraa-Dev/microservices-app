
"use client";

import { useParams, useRouter } from "next/navigation";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Loader2,
  Mail,
  MapPin,
  Package,
  Phone,
  Tag,
  Truck,
  User,
} from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";

interface OrderProduct {
  id: string;
  title: string;
  images?: {
    url: string;
  }[];
}

interface OrderItemDetail {
  id: string;
  productId: string;
  quantity: number;
  price: number;
  selectedOptions?: unknown;
  product?: OrderProduct;
}

interface ShippingAddressDetail {
  id: string;
  label?: string;
  street?: string;
  city?: string;
  zip?: string;
  country?: string;
  phone?: string;
}

interface CouponDetail {
  id: string;
  public_name?: string;
  discountType?: string;
  discountValue?: number;
  discountCode?: string;
}

interface CustomerDetail {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  avatar?: string;
}

interface OrderDetailsData {
  id: string;
  total: number;
  discountAmount?: number;
  status: string;
  deliveryStatus: string;
  createdAt: string;
  updatedAt: string;
  user?: CustomerDetail;
  shippingAddress?: ShippingAddressDetail;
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

const getDeliveryStepIndex = (status?: string) => {
  if (!status) return 0;

  const index = DELIVERY_STEPS.findIndex(
    (step) => step.toLowerCase() === status.toLowerCase()
  );

  return index === -1 ? 0 : index;
};

const formatPrice = (price?: number) => {
  return `$${(price ?? 0).toFixed(2)}`;
};

const formatDate = (date?: string) => {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getStatusColor = (status?: string) => {
  switch (status?.toLowerCase()) {
    case "paid":
    case "completed":
      return "bg-green-100 text-green-700";

    case "pending":
      return "bg-yellow-100 text-yellow-700";

    case "failed":
    case "cancelled":
      return "bg-red-100 text-red-700";

    default:
      return "bg-gray-100 text-gray-700";
  }
};

const getProductImage = (product?: OrderProduct) => {
  return product?.images?.[0]?.url;
};

const formatSelectedOptions = (options: unknown): string | null => {
  if (!options) return null;

  if (typeof options === "string") return options;

  if (Array.isArray(options)) {
    return options
      .map((option) => {
        if (typeof option === "string") return option;

        if (typeof option === "object" && option !== null) {
          return Object.entries(option)
            .map(([key, value]) => `${key}: ${String(value)}`)
            .join(", ");
        }

        return String(option);
      })
      .join(", ");
  }

  if (typeof options === "object") {
    return Object.entries(options)
      .map(([key, value]) => `${key}: ${String(value)}`)
      .join(", ");
  }

  return String(options);
};

export default function SellerOrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const orderId = params.id;

  // Fetch order details
  const {
    data: order,
    isLoading,
    isError,
    error,
  } = useQuery<OrderDetailsData>({
    queryKey: ["seller-order-details", orderId],
    queryFn: async () => {
      const res = await axiosInstance.get(
        `/order/get-order-details/${encodeURIComponent(orderId)}`
      );

      return res.data.order;
    },
    enabled: Boolean(orderId),
  });

  // Update delivery status
  const updateStatusMutation = useMutation({
    mutationFn: async (deliveryStatus: string) => {
      const res = await axiosInstance.patch(
        `/order/update-delivery-status/${encodeURIComponent(orderId)}`,
        { deliveryStatus }
      );

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["seller-order-details", orderId],
      });

      queryClient.invalidateQueries({
        queryKey: ["seller-orders"],
      });
    },
  });

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !order) {
    const errorMessage =
      (error as {
        response?: { data?: { message?: string } };
      })?.response?.data?.message || "Failed to load order details.";

    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4">
        <div className="flex size-14 items-center justify-center rounded-full bg-red-100">
          <AlertCircle className="size-7 text-red-600" />
        </div>

        <h2 className="text-lg font-semibold text-primary-text">
          Unable to load order
        </h2>

        <p className="text-center text-sm text-secondary-text">
          {errorMessage}
        </p>

        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
        >
          <ArrowLeft className="size-4" />
          Go Back
        </button>
      </div>
    );
  }

  const activeStepIndex = getDeliveryStepIndex(order.deliveryStatus);

  const progressWidth =
    (activeStepIndex / (DELIVERY_STEPS.length - 1)) * 100;

  const nextDeliveryStatus = DELIVERY_STEPS[activeStepIndex + 1];

  const canUpdateDeliveryStatus =
    activeStepIndex < DELIVERY_STEPS.length - 1;

  const shippingAddress = order.shippingAddress;

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <button
            onClick={() => router.back()}
            className="mt-1 flex size-10 shrink-0 items-center justify-center rounded-lg border border-border transition hover:bg-background"
            aria-label="Go back"
          >
            <ArrowLeft className="size-5 text-primary-text" />
          </button>

          <div>
            <h1 className="text-xl font-bold text-primary-text sm:text-2xl">
              Order Details
            </h1>

            <p className="mt-1 text-sm text-secondary-text">
              Order ID: #{order.id}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusColor(
              order.status
            )}`}
          >
            Payment: {order.status}
          </span>

          <span className="rounded-full bg-orange-100 px-3 py-1.5 text-xs font-semibold text-orange-700">
            {order.deliveryStatus}
          </span>
        </div>
      </div>

      {/* Delivery Progress */}
      <section className="rounded-xl border border-border bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-lg bg-orange-100">
            <Truck className="size-5 text-primary" />
          </div>

          <div>
            <h2 className="font-semibold text-primary-text">
              Delivery Progress
            </h2>

            <p className="mt-1 text-sm text-secondary-text">
              Track and update the delivery status of this order.
            </p>
          </div>
        </div>

        {/* Stepper */}
        <div className="relative px-2 sm:px-5">
          {/* Background progress line */}
          <div className="absolute left-[10%] right-[10%] top-5 h-1 rounded-full bg-gray-200" />

          {/* Active progress line */}
          <div
            className="absolute left-[10%] top-5 h-1 rounded-full bg-primary transition-all duration-500"
            style={{
              width: `${progressWidth * 0.8}%`,
            }}
          />

          <div className="relative grid grid-cols-5 gap-1">
            {DELIVERY_STEPS.map((step, index) => {
              const isCompleted = index <= activeStepIndex;
              const isCurrent = index === activeStepIndex;

              return (
                <div
                  key={step}
                  className="flex flex-col items-center text-center"
                >
                  <div
                    className={`z-10 flex size-10 items-center justify-center rounded-full border-2 transition-all ${
                      isCompleted
                        ? "border-primary bg-primary text-white"
                        : "border-gray-300 bg-white text-gray-400"
                    } ${
                      isCurrent
                        ? "ring-4 ring-orange-100"
                        : ""
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="size-5" />
                    ) : (
                      <span className="text-sm font-semibold">
                        {index + 1}
                      </span>
                    )}
                  </div>

                  <span
                    className={`mt-3 text-[10px] font-medium sm:text-xs ${
                      isCompleted
                        ? "text-primary-text"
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

        {/* Update delivery status */}
        <div className="mt-8 flex flex-col items-center gap-3 border-t border-border pt-6">
          {canUpdateDeliveryStatus ? (
            <>
              <p className="text-center text-sm text-secondary-text">
                Move this order to the next delivery stage.
              </p>

              <button
                onClick={() =>
                  updateStatusMutation.mutate(nextDeliveryStatus)
                }
                disabled={updateStatusMutation.isPending}
                className="flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {updateStatusMutation.isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Truck className="size-4" />
                    Mark as {nextDeliveryStatus}
                  </>
                )}
              </button>
            </>
          ) : (
            <p className="flex items-center gap-2 text-sm font-medium text-green-600">
              <CheckCircle2 className="size-5" />
              Order successfully delivered
            </p>
          )}

          {updateStatusMutation.isError && (
            <p className="text-center text-sm text-red-500">
              {(
                updateStatusMutation.error as {
                  response?: { data?: { message?: string } };
                }
              )?.response?.data?.message ||
                "Failed to update delivery status."}
            </p>
          )}

          {updateStatusMutation.isSuccess && (
            <p className="text-center text-sm text-green-600">
              Delivery status updated successfully.
            </p>
          )}
        </div>
      </section>

      {/* Order Summary */}
      <section className="rounded-xl border border-border bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-orange-100">
            <Package className="size-5 text-primary" />
          </div>

          <h2 className="font-semibold text-primary-text">
            Order Summary
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <p className="text-sm text-secondary-text">Order ID</p>
            <p className="mt-1 break-all text-sm font-medium text-primary-text">
              #{order.id}
            </p>
          </div>

          <div>
            <p className="text-sm text-secondary-text">Order Date</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-medium text-primary-text">
              <CalendarDays className="size-4 text-secondary-text" />
              {formatDate(order.createdAt)}
            </p>
          </div>

          <div>
            <p className="text-sm text-secondary-text">Payment Status</p>
            <p className="mt-1">
              <span
                className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${getStatusColor(
                  order.status
                )}`}
              >
                {order.status}
              </span>
            </p>
          </div>

          <div>
            <p className="text-sm text-secondary-text">Last Updated</p>
            <p className="mt-1 text-sm font-medium text-primary-text">
              {formatDate(order.updatedAt)}
            </p>
          </div>
        </div>
      </section>

      {/* Customer Information */}
      <section className="rounded-xl border border-border bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-orange-100">
            <User className="size-5 text-primary" />
          </div>

          <h2 className="font-semibold text-primary-text">
            Customer Information
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <p className="text-sm text-secondary-text">Customer Name</p>
            <p className="mt-1 text-sm font-medium text-primary-text">
              {order.user?.name || "Not provided"}
            </p>
          </div>

          <div>
            <p className="text-sm text-secondary-text">Email Address</p>
            <p className="mt-1 flex items-center gap-2 break-all text-sm font-medium text-primary-text">
              <Mail className="size-4 shrink-0 text-secondary-text" />
              {order.user?.email || "Not provided"}
            </p>
          </div>

          <div>
            <p className="text-sm text-secondary-text">Phone Number</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-medium text-primary-text">
              <Phone className="size-4 text-secondary-text" />
              {order.user?.phone || "Not provided"}
            </p>
          </div>
        </div>
      </section>

      {/* Shipping Address */}
      <section className="rounded-xl border border-border bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-orange-100">
            <MapPin className="size-5 text-primary" />
          </div>

          <h2 className="font-semibold text-primary-text">
            Shipping Address
          </h2>
        </div>

        {shippingAddress ? (
          <div className="space-y-2 text-sm text-primary-text">
            {shippingAddress.label && (
              <p className="font-semibold">{shippingAddress.label}</p>
            )}

            {shippingAddress.street && (
              <p>{shippingAddress.street}</p>
            )}

            <p>
              {[shippingAddress.city, shippingAddress.zip]
                .filter(Boolean)
                .join(", ")}
            </p>

            {shippingAddress.country && (
              <p>{shippingAddress.country}</p>
            )}

            {shippingAddress.phone && (
              <p className="flex items-center gap-2 pt-2 text-secondary-text">
                <Phone className="size-4" />
                {shippingAddress.phone}
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-secondary-text">
            No shipping address available.
          </p>
        )}
      </section>

      {/* Order Items */}
      <section className="rounded-xl border border-border bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-orange-100">
            <Package className="size-5 text-primary" />
          </div>

          <h2 className="font-semibold text-primary-text">
            Order Items
          </h2>

          <span className="ml-auto rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-secondary-text">
            {order.items?.length || 0} items
          </span>
        </div>

        <div className="divide-y divide-border">
          {order.items?.map((item) => {
            const image = getProductImage(item.product);
            const selectedOptions = formatSelectedOptions(
              item.selectedOptions
            );

            return (
              <div
                key={item.id}
                className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center"
              >
                <div className="size-20 shrink-0 overflow-hidden rounded-lg border border-border bg-gray-50">
                  {image ? (
                    <img
                      src={image}
                      alt={item.product?.title || "Product"}
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center">
                      <Package className="size-8 text-gray-300" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-primary-text">
                    {item.product?.title || "Product"}
                  </h3>

                  <p className="mt-1 text-sm text-secondary-text">
                    Quantity: {item.quantity}
                  </p>

                  {selectedOptions && (
                    <p className="mt-1 text-xs text-secondary-text">
                      Options: {selectedOptions}
                    </p>
                  )}

                  <p className="mt-1 text-xs text-secondary-text">
                    Product ID: {item.productId}
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-sm font-semibold text-primary-text">
                    {formatPrice(item.price * item.quantity)}
                  </p>

                  <p className="mt-1 text-xs text-secondary-text">
                    {formatPrice(item.price)} each
                  </p>
                </div>
              </div>
            );
          })}

          {!order.items?.length && (
            <p className="py-6 text-center text-sm text-secondary-text">
              No items found for this order.
            </p>
          )}
        </div>

        {/* Pricing */}
        <div className="mt-5 space-y-3 border-t border-border pt-5">
          {order.discountAmount ? (
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-secondary-text">
                <Tag className="size-4" />
                Discount
              </span>

              <span className="font-medium text-green-600">
                -{formatPrice(order.discountAmount)}
              </span>
            </div>
          ) : null}

          {order.couponCode && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-secondary-text">Coupon</span>

              <span className="font-medium text-primary-text">
                {order.couponCode.discountCode ||
                  order.couponCode.public_name ||
                  "Applied"}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-border pt-4">
            <span className="font-semibold text-primary-text">
              Order Total
            </span>

            <span className="text-xl font-bold text-primary">
              {formatPrice(order.total)}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
