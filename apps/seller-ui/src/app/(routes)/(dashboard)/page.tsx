"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Package,
  Calendar,
  Bell,
  Wallet,
  Plus,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";

interface SellerDashboardProps {
  shopId?: string;
  routes?: {
    products?: string;
    events?: string;
    createEvent?: string;
    payments?: string;
    notifications?: string;
  };
}

interface PaymentPreview {
  id: string;
  buyerName?: string | null;
  amount?: number;
  sellerNetAmount?: number;
  status?: string;
  createdAt?: string;
}

interface NotificationPreview {
  id: string;
  isRead?: boolean;
}

const fetchShopProductsCount = async (): Promise<number> => {
  const res = await axiosInstance.get("/products/get-shop-products");
  const data = res.data;
  if (Array.isArray(data?.products)) return data.products.length;
  if (Array.isArray(data?.data)) return data.data.length;
  return 0;
};

const fetchSellerEventsCount = async (shopId?: string): Promise<number> => {
  if (!shopId) return 0;
  const res = await axiosInstance.get(
    `/products/get-seller-events/${encodeURIComponent(shopId)}`,
    { params: { page: 1, limit: 1 } },
  );
  return (
    res.data?.pagination?.total ??
    (Array.isArray(res.data?.products) ? res.data.products.length : 0)
  );
};

const fetchUnreadNotificationsCount = async (): Promise<number> => {
  const res = await axiosInstance.get("/admin/get-seller-notifications");
  const list: NotificationPreview[] = Array.isArray(res.data?.notifications)
    ? res.data.notifications
    : [];
  return list.filter((item) => !item.isRead).length;
};

const fetchPaymentsOverview = async (): Promise<{
  totalNet: number;
  recent: PaymentPreview[];
}> => {
  const res = await axiosInstance.get("/order/get-seller-payments");
  const payments: PaymentPreview[] = Array.isArray(res.data?.payments)
    ? res.data.payments
    : [];
  const summaryNet = Number(res.data?.summary?.totalNet);

  const totalNet = Number.isFinite(summaryNet)
    ? summaryNet
    : payments.reduce(
        (sum, item) => sum + Number(item.sellerNetAmount ?? item.amount ?? 0),
        0,
      );

  return {
    totalNet,
    recent: payments.slice(0, 5),
  };
};

export default function SellerDashboardPage({
  shopId,
  routes = {
    products: "/seller/products",
    events: "/seller/events",
    createEvent: "/seller/create-event",
    payments: "/seller/payments",
    notifications: "/seller/notifications",
  },
}: SellerDashboardProps) {
  const productsQuery = useQuery({
    queryKey: ["dashboard-products-count"],
    queryFn: fetchShopProductsCount,
    staleTime: 60 * 1000,
    retry: 1,
  });

  const eventsQuery = useQuery({
    queryKey: ["dashboard-events-count", shopId],
    queryFn: () => fetchSellerEventsCount(shopId),
    enabled: Boolean(shopId),
    staleTime: 60 * 1000,
    retry: 1,
  });

  const notificationsQuery = useQuery({
    queryKey: ["dashboard-unread-notifications"],
    queryFn: fetchUnreadNotificationsCount,
    staleTime: 30 * 1000,
    retry: 1,
  });

  const paymentsQuery = useQuery({
    queryKey: ["dashboard-payments-overview"],
    queryFn: fetchPaymentsOverview,
    staleTime: 60 * 1000,
    retry: 1,
  });

  const isRefreshing =
    productsQuery.isFetching ||
    eventsQuery.isFetching ||
    notificationsQuery.isFetching ||
    paymentsQuery.isFetching;

  const handleRefreshAll = () => {
    void productsQuery.refetch();
    if (shopId) void eventsQuery.refetch();
    void notificationsQuery.refetch();
    void paymentsQuery.refetch();
  };

  const kpiCards = useMemo(
    () => [
      {
        label: "Products",
        value: productsQuery.isLoading ? "..." : String(productsQuery.data ?? 0),
        hint: "Active items in your shop",
        href: routes.products || "/seller/products",
        icon: Package,
      },
      {
        label: "Events",
        value: !shopId
          ? "—"
          : eventsQuery.isLoading
            ? "..."
            : String(eventsQuery.data ?? 0),
        hint: "Scheduled promotions",
        href: routes.events || "/seller/events",
        icon: Calendar,
      },
      {
        label: "Unread Alerts",
        value: notificationsQuery.isLoading
          ? "..."
          : String(notificationsQuery.data ?? 0),
        hint: "Order & store updates",
        href: routes.notifications || "/seller/notifications",
        icon: Bell,
      },
      {
        label: "Net Earnings",
        value: paymentsQuery.isLoading
          ? "..."
          : `$${Number(paymentsQuery.data?.totalNet ?? 0).toFixed(2)}`,
        hint: "After platform fees",
        href: routes.payments || "/seller/payments",
        icon: Wallet,
      },
    ],
    [
      productsQuery.isLoading,
      productsQuery.data,
      eventsQuery.isLoading,
      eventsQuery.data,
      notificationsQuery.isLoading,
      notificationsQuery.data,
      paymentsQuery.isLoading,
      paymentsQuery.data?.totalNet,
      shopId,
      routes,
    ],
  );

  const recentPayments = paymentsQuery.data?.recent ?? [];

  return (
    <section className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-primary-text">
            Seller Overview
          </h1>
          <p className="mt-1 text-sm text-secondary-text">
            Monitor store performance, active events, notifications, and payouts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={isRefreshing}
            aria-label="Refresh overview"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-background text-primary-text transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={isRefreshing ? "animate-spin" : ""}
            />
          </button>

          <Link
            href={routes.createEvent || "/seller/create-event"}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-background transition-colors hover:bg-primary-hover"
          >
            <Plus size={17} />
            <span>Create Event</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group rounded-xl border border-border bg-background p-5 transition-colors hover:border-primary"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-secondary-text">
                  {card.label}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <Icon size={18} />
                </span>
              </div>

              <div className="mt-3 flex items-end justify-between gap-2">
                <p className="text-2xl font-bold text-primary-text">
                  {card.value}
                </p>
                <ArrowUpRight
                  size={16}
                  className="text-muted-text transition-colors group-hover:text-primary"
                />
              </div>

              <p className="mt-1 text-xs text-muted-text">{card.hint}</p>
            </Link>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-background">
        <div className="flex items-center justify-between border-b border-border bg-surface px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-primary-text">
              Recent Payouts
            </h2>
            <p className="text-xs text-secondary-text">
              Latest transactions from your shop.
            </p>
          </div>
          <Link
            href={routes.payments || "/seller/payments"}
            className="text-xs font-medium text-primary hover:underline"
          >
            View all
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead className="bg-surface/60">
              <tr className="border-b border-border">
                <th
                  scope="col"
                  className="px-5 py-3.5 font-semibold text-primary-text"
                >
                  ID
                </th>
                <th
                  scope="col"
                  className="px-5 py-3.5 font-semibold text-primary-text"
                >
                  Customer
                </th>
                <th
                  scope="col"
                  className="px-5 py-3.5 font-semibold text-primary-text"
                >
                  Amount
                </th>
                <th
                  scope="col"
                  className="px-5 py-3.5 font-semibold text-primary-text"
                >
                  Status
                </th>
                <th
                  scope="col"
                  className="px-5 py-3.5 font-semibold text-primary-text"
                >
                  Date
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border bg-background">
              {recentPayments.map((item) => {
                const amount = Number(item.sellerNetAmount ?? item.amount ?? 0);
                const status = String(item.status || "Pending");
                const isPaid = ["paid", "succeeded", "completed"].includes(
                  status.toLowerCase(),
                );
                const date = item.createdAt ? new Date(item.createdAt) : null;

                return (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-surface"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-primary-text">
                      #{String(item.id).slice(-8).toUpperCase()}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-primary-text">
                      {item.buyerName || "Guest"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-primary-text">
                      ${amount.toFixed(2)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium capitalize ${
                          isPaid
                            ? "border-border bg-surface text-primary-text"
                            : "border-primary/30 bg-primary/10 text-primary"
                        }`}
                      >
                        {status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-secondary-text">
                      {date && !Number.isNaN(date.getTime())
                        ? date.toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })
                        : "—"}
                    </td>
                  </tr>
                );
              })}

              {!paymentsQuery.isLoading && recentPayments.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-sm text-secondary-text"
                  >
                    No recent payouts yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}