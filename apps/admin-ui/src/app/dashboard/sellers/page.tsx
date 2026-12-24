"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  useTable,
  createColumnHelper,
  tableFeatures,
  rowSortingFeature,
  createSortedRowModel,
  sortFn_alphanumeric,
  sortFn_text,
} from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Store,
  MapPin,
} from "lucide-react";

import axiosInstance from "@/utils/axiosInstance";

// Types
interface Seller {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  shop: {
    name: string;
    avatar: {
      url: string;
    } | null;
    address: string | null;
  } | null;
}

interface SellersResponse {
  success: boolean;
  data: Seller[];
  meta: {
    totalSellers: number;
    currentPage: number;
    totalPages: number;
  };
}

// Table Features
const sellersTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
  },
});

const columnHelper = createColumnHelper<
  typeof sellersTableFeatures,
  Seller
>();

export default function SellersPage() {
  const [page, setPage] = useState(1);
  const limit = 10;

  // Fetch Sellers
  const fetchSellers = async (): Promise<SellersResponse> => {
    const response = await axiosInstance.get<SellersResponse>(
      "/admin/get-all-sellers",
      {
        params: {
          page,
          limit,
        },
      }
    );

    return response.data;
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ["all-sellers", page, limit],
    queryFn: fetchSellers,
    placeholderData: (previousData) => previousData,
    staleTime: 1000 * 60 * 2,
  });

  const sellers = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;
  const totalSellers = data?.meta.totalSellers ?? 0;

  // Table Columns
  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("name", {
          header: "Name",
          sortFn: "text",
          cell: (info) => {
            const seller = info.row.original;

            return (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface">
                  {seller.shop?.avatar?.url ? (
                    <img
                      src={seller.shop.avatar.url}
                      alt={seller.shop.name ?? seller.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Store
                      size={18}
                      className="text-muted-text"
                    />
                  )}
                </div>

                <span className="font-medium text-primary-text">
                  {info.getValue()}
                </span>
              </div>
            );
          },
        }),

        columnHelper.accessor("email", {
          header: "Email",
          sortFn: "text",
          cell: (info) => (
            <span className="text-secondary-text">
              {info.getValue()}
            </span>
          ),
        }),

        columnHelper.accessor(
          (row) => row.shop?.name ?? "No shop",
          {
            id: "shop",
            header: "Shop",
            sortFn: "text",
            cell: (info) => (
              <div className="flex items-center gap-2">
                <Store
                  size={16}
                  className="text-muted-text"
                />

                <span className="font-medium text-primary-text">
                  {info.getValue()}
                </span>
              </div>
            ),
          }
        ),

        columnHelper.accessor(
          (row) => row.shop?.address ?? "Not provided",
          {
            id: "address",
            header: "Address",
            sortFn: "text",
            cell: (info) => (
              <div className="flex items-center gap-2">
                <MapPin
                  size={15}
                  className="shrink-0 text-muted-text"
                />

                <span className="text-secondary-text">
                  {info.getValue()}
                </span>
              </div>
            ),
          }
        ),

        columnHelper.accessor("createdAt", {
          header: "Joined",
          sortFn: "alphanumeric",
          cell: (info) => {
            const date = new Date(info.getValue());

            return (
              <span className="text-secondary-text">
                {date.toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            );
          },
        }),
      ]),
    []
  );

  const table = useTable({
    features: sellersTableFeatures,
    columns,
    data: sellers,
    getRowId: (row) => row.id,
  });

  return (
    <div className="w-full space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold text-primary-text">
          All Sellers
        </h1>

        <p className="mt-1 text-sm text-secondary-text">
          Manage all registered sellers and their shops.
        </p>
      </div>

      {/* Sellers Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-background">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="border-b border-border bg-surface">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className="px-5 py-4 font-semibold text-primary-text"
                    >
                      {header.isPlaceholder ? null : (
                        <button
                          type="button"
                          disabled={!header.column.getCanSort()}
                          onClick={header.column.getToggleSortingHandler()}
                          className="flex items-center gap-2"
                        >
                          {typeof header.column.columnDef.header ===
                          "function"
                            ? header.column.columnDef.header(
                                header.getContext()
                              )
                            : header.column.columnDef.header}

                          {header.column.getCanSort() && (
                            <>
                              {header.column.getIsSorted() === "asc" ? (
                                <ArrowUp size={14} />
                              ) : header.column.getIsSorted() === "desc" ? (
                                <ArrowDown size={14} />
                              ) : (
                                <ArrowUpDown
                                  size={14}
                                  className="text-muted-text"
                                />
                              )}
                            </>
                          )}
                        </button>
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-secondary-text"
                  >
                    Loading sellers...
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-red-500"
                  >
                    Failed to load sellers.
                  </td>
                </tr>
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-secondary-text"
                  >
                    No sellers found.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-border last:border-0 hover:bg-surface/60"
                  >
                    {row.getAllCells().map((cell) => (
                      <td key={cell.id} className="px-5 py-4">
                        {typeof cell.column.columnDef.cell === "function"
                          ? cell.column.columnDef.cell(cell.getContext())
                          : cell.column.columnDef.cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-secondary-text">
            Showing {sellers.length} of {totalSellers} sellers
            {" · "}
            Page {page} of {totalPages}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
              className="rounded-lg border border-border p-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border border-border p-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}