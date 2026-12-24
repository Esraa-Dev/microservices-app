"use client";

import React, { useMemo, useState } from "react";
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
} from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";

interface SellerPayment {
  id: string;
  orderId?: string;
  amount: number;
  sellerNetAmount?: number;
  grossAmount?: number;
  currency?: string;
  status: string;
  method?: string;
  createdAt: string;
  buyerName?: string | null;
}

const isPaidStatus = (status?: string) => {
  const normalized = String(status || "").toLowerCase();
  return (
    normalized === "paid" ||
    normalized === "succeeded" ||
    normalized === "completed"
  );
};

const getPaymentAmount = (item: SellerPayment) =>
  Number(item.sellerNetAmount ?? item.amount ?? item.grossAmount ?? 0);

const fetchSellerPayments = async (): Promise<SellerPayment[]> => {
  const res = await axiosInstance.get("/order/get-seller-payments");
  return res.data?.payments ?? res.data?.orders ?? [];
};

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

const columnHelper = createColumnHelper<
  typeof paymentsTableFeatures,
  SellerPayment
>();

const paymentColumns = columnHelper.columns([
  columnHelper.accessor("id", {
    header: "Payment ID",
    cell: (info) => (
      <span className="font-mono text-xs font-medium text-primary-text">
        #{String(info.getValue()).slice(-8).toUpperCase()}
      </span>
    ),
  }),

  columnHelper.accessor("buyerName", {
    header: "Customer",
    cell: (info) => (
      <span className="text-primary-text">{info.getValue() || "Guest"}</span>
    ),
  }),

  columnHelper.accessor("method", {
    header: "Method",
    cell: (info) => (
      <span className="text-secondary-text">{info.getValue() || "Stripe"}</span>
    ),
  }),

  columnHelper.accessor((row) => getPaymentAmount(row), {
    id: "amount",
    header: "Amount",
    cell: (info) => (
      <span className="font-semibold text-primary-text">
        ${Number(info.getValue() || 0).toFixed(2)}
      </span>
    ),
  }),

  columnHelper.accessor("status", {
    header: "Status",
    cell: (info) => {
      const paid = isPaidStatus(info.getValue());

      return (
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium capitalize ${
            paid
              ? "border-border bg-surface text-primary-text"
              : "border-primary/30 bg-primary/10 text-primary"
          }`}
        >
          {info.getValue()}
        </span>
      );
    },
  }),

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
]);

export default function SellerPaymentsPage() {
  const [globalFilter, setGlobalFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "paid" | "pending">(
    "all"
  );

  const {
    data: payments = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["seller-payments"],
    queryFn: fetchSellerPayments,
    staleTime: 60 * 1000,
  });

  const stats = useMemo(() => {
    let totalAmount = 0;
    let paidAmount = 0;
    let pendingAmount = 0;

    for (const item of payments) {
      const amount = getPaymentAmount(item);
      totalAmount += amount;

      if (isPaidStatus(item.status)) {
        paidAmount += amount;
      } else {
        pendingAmount += amount;
      }
    }

    return {
      totalAmount,
      paidAmount,
      pendingAmount,
      count: payments.length,
    };
  }, [payments]);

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
          className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-background transition-colors hover:bg-primary-hover"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <section className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-primary-text">Payments</h1>
          <p className="mt-1 text-sm text-secondary-text">
            Track incoming payouts, payment statuses, and transaction history.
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

          <span className="flex h-11 items-center rounded-lg border border-primary/20 bg-primary/10 px-3 text-sm font-medium text-primary">
            {stats.count} Transactions
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-background p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-secondary-text">
              Total Volume
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
              <Wallet size={18} />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-primary-text">
            ${stats.totalAmount.toFixed(2)}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-background p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-secondary-text">
              Paid / Settled
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-primary-text">
              <CheckCircle2 size={18} />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-primary-text">
            ${stats.paidAmount.toFixed(2)}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-background p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-secondary-text">
              Pending
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted-text">
              <Clock size={18} />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-primary-text">
            ${stats.pendingAmount.toFixed(2)}
          </p>
        </div>
      </div>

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
                  ? "bg-primary text-background"
                  : "border border-border bg-background text-secondary-text hover:bg-surface hover:text-primary-text"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-background">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead className="bg-surface">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="border-b border-border">
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      scope="col"
                      colSpan={header.colSpan}
                      className="whitespace-nowrap px-5 py-4 font-semibold text-primary-text"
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

            <tbody className="divide-y divide-border bg-background">
              {table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="transition-colors hover:bg-surface"
                >
                  {row.getAllCells().map((cell) => (
                    <td
                      key={cell.id}
                      className="whitespace-nowrap px-5 py-4 text-secondary-text"
                    >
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
                    <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-muted-text">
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

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-surface/50 px-5 py-4">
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
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-primary-text transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Next page"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-primary-text transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}