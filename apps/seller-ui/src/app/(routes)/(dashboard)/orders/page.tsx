
"use client";

import axiosInstance from "@/utils/axiosInstance";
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

import { useState } from "react";
import Link from "next/link";
import {
  Eye,
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  X,
} from "lucide-react";

// ==========================================
// 1. Types
// ==========================================

interface Order {
  id: string;
  user?: {
    name?: string | null;
  } | null;
  status: string;
  createdAt: string;
}

// ==========================================
// 2. Fetch Orders
// ==========================================

const fetchOrders = async (): Promise<Order[]> => {
  const res = await axiosInstance.get(
    "/order/api/get-seller-orders"
  );

  return res.data.orders ?? [];
};

// ==========================================
// 3. Table Features
// ==========================================

const ordersTableFeatures = tableFeatures({
  // Filtering
  columnFilteringFeature,
  globalFilteringFeature,

  // Sorting
  rowSortingFeature,

  // Pagination
  rowPaginationFeature,

  // Row Models
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),

  // Filter Functions
  filterFns: {
    includesString: filterFn_includesString,
  },

  // Sort Functions
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
  },
});

// ==========================================
// 4. Column Helper
// ==========================================

const columnHelper = createColumnHelper<
  typeof ordersTableFeatures,
  Order
>();

const orderColumns = columnHelper.columns([
  // Order ID
  columnHelper.accessor("id", {
    header: "Order ID",

    cell: (info) => (
      <span className="font-medium text-primary-text">
        #{info.getValue().slice(-6).toUpperCase()}
      </span>
    ),
  }),

  // Buyer
  columnHelper.accessor("user.name", {
    header: "Buyer",

    cell: (info) => (
      <span className="text-primary-text">
        {info.getValue() || "Guest"}
      </span>
    ),
  }),

  // Status
  columnHelper.accessor("status", {
    header: "Status",

    cell: (info) => (
      <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium capitalize text-primary">
        {info.getValue()}
      </span>
    ),
  }),

  // Date
  columnHelper.accessor("createdAt", {
    header: "Date",

    cell: (info) => {
      const date = new Date(info.getValue());

      const formattedDate = Number.isNaN(date.getTime())
        ? "Invalid date"
        : date.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          });

      return (
        <span className="text-sm text-secondary-text">
          {formattedDate}
        </span>
      );
    },
  }),

  // Actions
  columnHelper.display({
    id: "actions",
    header: "Actions",

    cell: ({ row }) => (
      <Link
        href={`/order/${encodeURIComponent(row.original.id)}`}
        aria-label={`View order ${row.original.id}`}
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

export default function OrderPage() {
  // Global Filter State
  const [globalFilter, setGlobalFilter] = useState("");

  // Fetch Orders
  const {
    data: orders = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["sellers-orders"],
    queryFn: fetchOrders,
    staleTime: 60 * 1000,
  });

  // Create Table
  const table = useTable({
    features: ordersTableFeatures,

    columns: orderColumns,
    data: orders,

    getRowId: (row) => row.id,

    // Global Filtering
    state: {
      globalFilter,
    },

    onGlobalFilterChange: setGlobalFilter,

    globalFilterFn: "includesString",

    // Initial Pagination
    initialState: {
      pagination: {
        pageIndex: 0,
        pageSize: 10,
      },
    },
  });

  // ========================================
  // Loading State
  // ========================================

  if (isLoading) {
    return (
      <div className="flex min-h-60 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
      </div>
    );
  }

  // ========================================
  // Error State
  // ========================================

  if (isError) {
    return (
      <div className="flex min-h-60 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-surface p-8 text-center">
        <p className="text-sm text-secondary-text">
          Failed to load orders. Please try again.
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

  // ========================================
  // Main UI
  // ========================================

  return (
    <section className="w-full space-y-5">

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-primary-text">
            Orders
          </h1>

          <p className="mt-1 text-sm text-secondary-text">
            Manage and track your customer orders.
          </p>
        </div>

        <span className="rounded-lg bg-primary/10 px-3 py-2 text-sm font-medium text-primary">
          {orders.length} Orders
        </span>
      </div>

      {/* Global Search */}
      <div className="relative w-full max-w-sm">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-text"
        />

        <input
          type="search"
          value={globalFilter}
          onChange={(e) => setGlobalFilter(e.target.value)}
          placeholder="Search orders..."
          aria-label="Search orders"
          className="w-full rounded-lg border border-border bg-background py-3 pl-10 pr-10 text-sm text-primary-text outline-none transition-colors placeholder:text-muted-text focus:border-primary"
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

      {/* Table Container */}
      <div className="overflow-hidden rounded-xl border border-border bg-background">

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">

            {/* Table Header */}
            <thead className="bg-surface">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr
                  key={headerGroup.id}
                  className="border-b border-border"
                >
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
                              onClick={() =>
                                header.column.toggleSorting()
                              }
                              className="inline-flex items-center gap-2 transition-colors hover:text-primary"
                            >
                              <table.FlexRender header={header} />

                              {header.column.getIsSorted() === "asc" ? (
                                <ArrowUp size={14} />
                              ) : header.column.getIsSorted() === "desc" ? (
                                <ArrowDown size={14} />
                              ) : (
                                <ArrowUpDown
                                  size={14}
                                  className="opacity-40"
                                />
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
        colSpan={orderColumns.length}
        className="px-5 py-16 text-center"
      >
        <p className="font-medium text-primary-text">
          {globalFilter ? "No matching orders found" : "No orders yet"}
        </p>
        <p className="mt-1 text-sm text-secondary-text">
          {globalFilter
            ? "Try a different search term."
            : "Your orders will appear here."}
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
