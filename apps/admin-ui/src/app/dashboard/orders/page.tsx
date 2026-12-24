
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import axiosInstance from "@/utils/axiosInstance";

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
  Eye,
} from "lucide-react";

interface Order {
  id: string;
  status: string;
  total: number | string;
  createdAt: string;

  user: {
    id: string;
    name: string | null;
    email: string;
    avatar: string | null;
  } | null;

  shop: {
    id: string;
    name: string;
  } | null;
}

interface AdminOrdersResponse {
  success: boolean;
  orders: Order[];
}

const ordersTableFeatures = tableFeatures({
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
  typeof ordersTableFeatures,
  Order
>();

const fetchAdminOrders = async (): Promise<Order[]> => {
  const response = await axiosInstance.get<AdminOrdersResponse>(
    "/order/get-admin-orders"
  );

  return response.data.orders;
};

const AdminOrdersPage = () => {
  const router = useRouter();
  const [globalFilter, setGlobalFilter] = useState("");

  const {
    data: orders = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: fetchAdminOrders,
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });

  const orderColumns = columnHelper.columns([
    columnHelper.accessor("id", {
      header: "Order ID",
      cell: (info) => (
        <span className="font-medium text-primary-text">
          #{info.getValue().slice(-6).toUpperCase()}
        </span>
      ),
    }),

    columnHelper.accessor(
      (row) => row.shop?.name ?? "Unknown Shop",
      {
        id: "shop",
        header: "Shop",
        cell: (info) => (
          <span className="font-medium text-primary-text">
            {info.getValue()}
          </span>
        ),
      }
    ),

    columnHelper.accessor(
      (row) => row.user?.name ?? row.user?.email ?? "Unknown Buyer",
      {
        id: "buyer",
        header: "Buyer",
        cell: (info) => (
          <span className="text-primary-text">
            {info.getValue()}
          </span>
        ),
      }
    ),

    columnHelper.accessor("total", {
      header: "Total",
      cell: (info) => (
        <span className="font-medium text-primary-text">
          ${Number(info.getValue()).toFixed(2)}
        </span>
      ),
    }),

    columnHelper.accessor("status", {
      header: "Status",
      cell: (info) => {
        const status = info.getValue();

        const statusStyles: Record<string, string> = {
          paid: "bg-green-500/10 text-green-600 border-green-500/20",
          pending: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
          failed: "bg-red-500/10 text-red-600 border-red-500/20",
          delivered: "bg-green-500/10 text-green-600 border-green-500/20",
          cancelled: "bg-red-500/10 text-red-600 border-red-500/20",
          processing: "bg-blue-500/10 text-blue-600 border-blue-500/20",
        };

        return (
          <span
            className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium capitalize ${
              statusStyles[status.toLowerCase()] ??
              "border-border bg-surface text-secondary-text"
            }`}
          >
            {status}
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

    columnHelper.display({
      id: "actions",
      header: "Action",
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() =>
            router.push(
              `/order/${encodeURIComponent(row.original.id)}`
            )
          }
          aria-label={`View order ${row.original.id}`}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-primary-hover"
        >
          <Eye size={14} />
          View
        </button>
      ),
    }),
  ]);

  const table = useTable({
    features: ordersTableFeatures,
    columns: orderColumns,
    data: orders,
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
        <div className="size-8 animate-spin rounded-full border-2 border-border border-t-primary" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex min-h-60 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-surface p-8 text-center">
        <p className="text-sm text-secondary-text">
          Failed to load orders. Please try again.
        </p>

        <button
          type="button"
          onClick={() => refetch()}
          className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary-hover"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <section className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-primary-text">
            All Orders
          </h1>

          <p className="mt-1 text-sm text-secondary-text">
            Manage and monitor all platform orders.
          </p>
        </div>

        <span className="rounded-lg bg-primary/10 px-3 py-2 text-sm font-medium text-primary">
          {orders.length} Orders
        </span>
      </div>

      <div className="relative w-full max-w-sm">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-text"
        />

        <input
          type="search"
          value={globalFilter}
          onChange={(event) => setGlobalFilter(event.target.value)}
          placeholder="Search orders..."
          aria-label="Search orders"
          className="w-full rounded-lg border border-border bg-background py-3 pl-10 pr-4 text-sm text-primary-text outline-none placeholder:text-muted-text focus:border-primary"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-background">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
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
                              className="inline-flex items-center gap-2 hover:text-primary"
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
                    <td
                      key={cell.id}
                      className="whitespace-nowrap px-5 py-4"
                    >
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
                      {globalFilter
                        ? "No matching orders found"
                        : "No orders available yet."}
                    </p>

                    {globalFilter && (
                      <p className="mt-1 text-sm text-secondary-text">
                        Try a different search term.
                      </p>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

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
              className="flex size-9 items-center justify-center rounded-lg border border-border text-primary-text hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Next page"
              className="flex size-9 items-center justify-center rounded-lg border border-border text-primary-text hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AdminOrdersPage;
