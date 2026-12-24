"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  useTable,
  createColumnHelper,
  tableFeatures,
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  createFilteredRowModel,
  createSortedRowModel,
  createPaginatedRowModel,
  filterFn_includesString,
  sortFn_alphanumeric,
  sortFn_text,
} from "@tanstack/react-table";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  X,
  Wallet,
  Clock,
  CheckCircle2,
  Receipt,
  Eye,
} from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";

// ==========================================
// 1. Types
// ==========================================

interface SellerPayment {
  id: string;
  orderId: string;
  buyerName: string;
  buyerEmail?: string | null;
  method: string;
  paymentIntentId?: string | null;
  stripeSessionId?: string | null;
  grossAmount: number;
  platformFee: number;
  sellerNetAmount: number;
  amount: number;
  status: string;
  deliveryStatus?: string;
  createdAt: string;
}

interface PaymentsSummary {
  totalGross: number;
  totalFees: number;
  totalNet: number;
  paidNet: number;
  pendingNet: number;
  paidCount: number;
  pendingCount: number;
  transactionsCount: number;
}

interface PaymentsResponse {
  payments: SellerPayment[];
  summary?: PaymentsSummary;
}

// ==========================================
// 2. Fetch Payments
// ==========================================

// Dedicated seller payments endpoint (no duplicated /api/order gateway prefix)
const fetchSellerPayments = async (): Promise<PaymentsResponse> => {
  const res = await axiosInstance.get("/order/get-seller-payments");

  const rawPayments: SellerPayment[] = Array.isArray(res.data?.payments)
    ? res.data.payments
    : [];

  const payments = rawPayments.map((item) => {
    const grossAmount = Number(item.grossAmount ?? item.amount ?? 0);
    const platformFee = Number(item.platformFee ?? 0);
    const sellerNetAmount = Number(
      item.sellerNetAmount ?? Math.max(0, grossAmount - platformFee)
    );

    return {
      ...item,
      orderId: item.orderId || item.id,
      buyerName: item.buyerName || "Guest",
      method: item.method || "Stripe",
      grossAmount,
      platformFee,
      sellerNetAmount,
      amount: sellerNetAmount,
      status: item.status || "Pending",
    };
  });

  return {
    payments,
    summary: res.data?.summary,
  };
};

// ==========================================
// 3. Table Features
// ==========================================

const paymentsTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: {
    includesString: filterFn_includesString,
  },
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
  },
});

// ==========================================
// 4. Column Helper
// ==========================================

const columnHelper = createColumnHelper<
  typeof paymentsTableFeatures,
  SellerPayment
>();

const isPaidStatus = (status?: string) => {
  const normalized = String(status || "").toLowerCase();
  return (
    normalized === "paid" ||
    normalized === "succeeded" ||
    normalized === "completed"
  );
};

const paymentColumns = columnHelper.columns([
  // Shortened transaction / order reference
  columnHelper.accessor("id", {
    header: "Payment ID",
    cell: (info) => (
      <span className="font-mono text-xs font-medium text-primary-text">
        #{String(info.getValue()).slice(-8).toUpperCase()}
      </span>
    ),
  }),

  // Buyer name
  columnHelper.accessor("buyerName", {
    header: "Customer",
    cell: (info) => (
      <span className="text-primary-text">{info.getValue() || "Guest"}</span>
    ),
  }),

  // Payment provider
  columnHelper.accessor("method", {
    header: "Method",
    cell: (info) => (
      <span className="text-secondary-text">{info.getValue() || "Stripe"}</span>
    ),
  }),

  // Gross order amount
  columnHelper.accessor("grossAmount", {
    header: "Gross",
    cell: (info) => (
      <span className="text-secondary-text">
        ${Number(info.getValue() || 0).toFixed(2)}
      </span>
    ),
  }),

  // Platform commission
  columnHelper.accessor("platformFee", {
    header: "Fee",
    cell: (info) => (
      <span className="text-xs text-muted-text">
        -${Number(info.getValue() || 0).toFixed(2)}
      </span>
    ),
  }),

  // Seller net payout
  columnHelper.accessor("sellerNetAmount", {
    header: "Net Payout",
    cell: (info) => (
      <span className="font-semibold text-primary-text">
        ${Number(info.getValue() || 0).toFixed(2)}
      </span>
    ),
  }),

  // Status badge
  columnHelper.accessor("status", {
    header: "Status",
    cell: (info) => {
      const paid = isPaidStatus(info.getValue());
      return (
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium capitalize ${
            paid
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-primary/20 bg-primary/10 text-primary"
          }`}
        >
          {info.getValue()}
        </span>
      );
    },
  }),

  // Date
  columnHelper.accessor("createdAt", {
    header: "Date",
    cell: (info) => {
      const date = new Date(info.getValue());
      return (
        <span className="text-sm text-secondary-text">
          {Number.isNaN(date.getTime())
            ? "Invalid date"
            : date.toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
        </span>
      );
    },
  }),

  // Open linked order details
  columnHelper.display({
    id: "actions",
    header: "Order",
    cell: ({ row }) => (
      <Link
        href={`/order/${encodeURIComponent(row.original.orderId || row.original.id)}`}
        aria-label={`View order ${row.original.orderId || row.original.id}`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-secondary-text transition-colors hover:border-primary/30 hover:bg-primary/10 hover:text-primary"
      >
        <Eye size={18} />
      </Link>
    ),
  }),
]);

// ==========================================
// 5. Main Component
// ==========================================

export default function SellerPaymentsPage() {
  const [globalFilter, setGlobalFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "paid" | "pending">(
    "all"
  );

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["seller-payments"],
    queryFn: fetchSellerPayments,
    staleTime: 60 * 1000,
  });

  const payments = data?.payments ?? [];

  // Prefer backend summary; compute locally as fallback
  const summary = useMemo<PaymentsSummary>(() => {
    if (data?.summary) return data.summary;

    return payments.reduce<PaymentsSummary>(
      (acc, payment) => {
        const paid = isPaidStatus(payment.status);
        acc.totalGross += payment.grossAmount;
        acc.totalFees += payment.platformFee;
        acc.totalNet += payment.sellerNetAmount;

        if (paid) {
          acc.paidNet += payment.sellerNetAmount;
          acc.paidCount += 1;
        } else {
          acc.pendingNet += payment.sellerNetAmount;
          acc.pendingCount += 1;
        }

        acc.transactionsCount += 1;
        return acc;
      },
      {
        totalGross: 0,
        totalFees: 0,
        totalNet: 0,
        paidNet: 0,
        pendingNet: 0,
        paidCount: 0,
        pendingCount: 0,
        transactionsCount: 0,
      }
    );
  }, [data?.summary, payments]);

  const filteredPayments = useMemo(() => {
    if (statusFilter === "all") return payments;

    return payments.filter((item) => {
      const paid = isPaidStatus(item.status);
      return statusFilter === "paid" ? paid : !paid;
    });
  }, [payments, statusFilter]);

  const table = useTable({
    features: paymentsTableFeatures,
    columns: paymentColumns,
    data: filteredPayments,
    getRowId: (row) => row.id,
    state: {
      globalFilter,
    },
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: "includesString",
    initialState: {
      pagination: {
        pageIndex: 0,
        pageSize: 10,
      },
    },
  });

  if (isLoading) {
    return (
      <div className="flex min-h-60 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex min-h-60 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-surface p-8 text-center">
        <p className="text-sm text-secondary-text">
          Failed to load payments. Please try again.
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <section className="w-full space-y-6">
      {/* Header row with vertically aligned search & transaction count */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-primary-text">Payments</h1>
          <p className="mt-1 text-sm text-secondary-text">
            Track gross sales, platform fees, net payouts, and payment status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex h-11 w-64 items-center rounded-lg border border-border bg-background transition-colors focus-within:border-primary sm:w-80">
            <Search
              size={18}
              className="pointer-events-none ml-3 mr-2 text-muted-text"
            />
            <input
              type="search"
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Search payments..."
              aria-label="Search payments"
              className="h-full w-full bg-transparent pr-9 text-sm text-primary-text outline-none placeholder:text-muted-text"
            />
            {globalFilter && (
              <button
                type="button"
                onClick={() => setGlobalFilter("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-text transition-colors hover:text-primary"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <span className="flex h-11 items-center rounded-lg bg-primary/10 px-3 text-sm font-medium text-primary">
            {summary.transactionsCount} Transactions
          </span>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-background p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-secondary-text">
              Net Earnings
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Wallet size={18} />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-primary-text">
            ${summary.totalNet.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-muted-text">
            Gross: ${summary.totalGross.toFixed(2)} · Fees: $
            {summary.totalFees.toFixed(2)}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-background p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-secondary-text">
              Paid / Settled
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 size={18} />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-primary-text">
            ${summary.paidNet.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-muted-text">
            {summary.paidCount} paid orders
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-background p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-secondary-text">
              Pending
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <Clock size={18} />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-primary-text">
            ${summary.pendingNet.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-muted-text">
            {summary.pendingCount} pending orders
          </p>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "all", label: "All" },
            { key: "paid", label: "Paid" },
            { key: "pending", label: "Pending" },
          ] as const
        ).map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                active
                  ? "bg-primary text-white"
                  : "border border-border bg-background text-secondary-text hover:bg-surface hover:text-primary-text"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Payments Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-background">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-surface">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="border-b border-border">
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      colSpan={header.colSpan}
                      className="whitespace-nowrap px-5 py-4 font-medium text-secondary-text"
                    >
                      {header.isPlaceholder ? null : (
                        <div className="flex items-center gap-2">
                          {header.column.getCanSort() ? (
                            <button
                              type="button"
                              onClick={() => header.column.toggleSorting()}
                              className="inline-flex items-center gap-2 transition-colors hover:text-primary"
                            >
                              <table.FlexRender header={header} />
                              {header.column.getIsSorted() === "asc" ? (
                                <ArrowUp size={14} />
                              ) : header.column.getIsSorted() === "desc" ? (
                                <ArrowDown size={14} />
                              ) : (
                                <ArrowUpDown size={14} className="opacity-40" />
                              )}
                            </button>
                          ) : (
                            <table.FlexRender header={header} />
                          )}
                        </div>
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>

            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-border transition-colors last:border-0 hover:bg-surface"
                >
                  {row.getAllCells().map((cell) => (
                    <td key={cell.id} className="whitespace-nowrap px-5 py-4">
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              ))}

              {table.getRowModel().rows.length === 0 && (
                <tr>
                  <td
                    colSpan={paymentColumns.length}
                    className="px-5 py-16 text-center"
                  >
                    <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-surface text-muted-text">
                      <Receipt size={18} />
                    </div>
                    <p className="font-medium text-primary-text">
                      {globalFilter || statusFilter !== "all"
                        ? "No matching payments found"
                        : "No payments yet"}
                    </p>
                    <p className="mt-1 text-sm text-secondary-text">
                      Completed and pending payouts will appear here.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border px-5 py-4">
          <p className="text-sm text-secondary-text">
            Page{" "}
            <span className="font-medium text-primary-text">
              {table.state.pagination.pageIndex + 1}
            </span>{" "}
            of{" "}
            <span className="font-medium text-primary-text">
              {Math.max(table.getPageCount(), 1)}
            </span>
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Previous page"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-primary-text transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Next page"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-primary-text transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}