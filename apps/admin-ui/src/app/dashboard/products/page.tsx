
"use client";

import { useDeferredValue, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import axiosInstance from "@/utils/axiosInstance";

import {
  useTable,
  createColumnHelper,
  tableFeatures,
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  createFilteredRowModel,
  createSortedRowModel,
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
  Download,
  Star,
  ExternalLink,
} from "lucide-react";

interface ProductImage {
  url: string;
}

interface Product {
  id: string;
  title: string;
  slug: string;
  sale_price: number;
  stock: number;
  createdAt: string;
  ratings: number;
  category: string;
  images: ProductImage[];
  shop: {
    name: string;
  } | null;
}

interface ProductsResponse {
  success: boolean;
  data: Product[];
  meta: {
    totalProducts: number;
    currentPage: number;
    totalPages: number;
  };
}

const productsTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: {
    includesString: filterFn_includesString,
  },
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
  },
});

const columnHelper = createColumnHelper<
  typeof productsTableFeatures,
  Product
>();

const USER_UI_LINK = process.env.NEXT_PUBLIC_USER_UI_LINK;

const fetchAllProducts = async (
  page: number,
  limit: number,
  search: string
): Promise<ProductsResponse> => {
  const response = await axiosInstance.get<ProductsResponse>(
    "/admin/get-all-products",
    {
      params: {
        page,
        limit,
        search,
      },
    }
  );

  return response.data;
};

const exportProductsCSV = async (search: string) => {
  const response = await axiosInstance.get<ProductsResponse>(
    "/admin/get-all-products",
    {
      params: {
        page: 1,
        limit: 10000,
        search,
      },
    }
  );

  const products = response.data.data;

  const headers = [
    "Product ID",
    "Title",
    "Slug",
    "Price",
    "Stock",
    "Category",
    "Rating",
    "Shop",
    "Created At",
  ];

  const rows = products.map((product) => [
    product.id,
    product.title,
    product.slug,
    product.sale_price,
    product.stock,
    product.category,
    product.ratings,
    product.shop?.name ?? "Unknown Shop",
    new Date(product.createdAt).toLocaleDateString("en-GB"),
  ]);

  const escapeCSV = (value: string | number) =>
    `"${String(value).replace(/"/g, '""')}"`;

  const csvContent = [
    headers.map(escapeCSV).join(","),
    ...rows.map((row) => row.map(escapeCSV).join(",")),
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "products.csv";
  link.click();

  URL.revokeObjectURL(url);
};

const AdminProductsPage = () => {
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [globalFilter, setGlobalFilter] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  const deferredFilter = useDeferredValue(globalFilter);

  const {
    data,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["all-product", page, limit, deferredFilter],
    queryFn: () => fetchAllProducts(page, limit, deferredFilter),
    placeholderData: (previousData) => previousData,
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });

  const products = data?.data ?? [];
  const meta = data?.meta;

  const handleSearch = (value: string) => {
    setGlobalFilter(value);
    setPage(1);
  };

  const handleExportCSV = async () => {
    try {
      setIsExporting(true);
      await exportProductsCSV(deferredFilter);
    } catch (error) {
      console.error("Failed to export products:", error);
    } finally {
      setIsExporting(false);
    }
  };

  const productColumns = columnHelper.columns([
    columnHelper.accessor(
      (row) => row.images[0]?.url ?? "",
      {
        id: "image",
        header: "Image",
        enableSorting: false,
        cell: (info) => (
          <div className="flex size-12 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface">
            {info.getValue() ? (
              <img
                src={info.getValue()}
                alt="Product"
                className="size-full object-cover"
              />
            ) : (
              <span className="text-xs text-muted-text">No image</span>
            )}
          </div>
        ),
      }
    ),

    columnHelper.accessor("title", {
      header: "Product",
      cell: (info) => (
        <div className="max-w-[220px]">
          <p className="truncate font-medium text-primary-text">
            {info.getValue()}
          </p>
          <p className="mt-1 text-xs text-secondary-text">
            {info.row.original.slug}
          </p>
        </div>
      ),
    }),

    columnHelper.accessor("sale_price", {
      header: "Price",
      cell: (info) => (
        <span className="font-medium text-primary-text">
          ${info.getValue().toFixed(2)}
        </span>
      ),
    }),

    columnHelper.accessor("stock", {
      header: "Stock",
      cell: (info) => {
        const stock = info.getValue();

        return (
          <span
            className={`font-medium ${
              stock === 0
                ? "text-red-500"
                : stock <= 5
                  ? "text-yellow-600"
                  : "text-primary-text"
            }`}
          >
            {stock}
          </span>
        );
      },
    }),

    columnHelper.accessor("category", {
      header: "Category",
      cell: (info) => (
        <span className="text-primary-text">
          {info.getValue()}
        </span>
      ),
    }),

    columnHelper.accessor("ratings", {
      header: "Rating",
      cell: (info) => (
        <span className="inline-flex items-center gap-1 text-primary-text">
          <Star size={14} className="fill-yellow-400 text-yellow-400" />
          {info.getValue().toFixed(1)}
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

    columnHelper.accessor("createdAt", {
      header: "Created",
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
      header: "Actions",
      cell: ({ row }) => {
        const productUrl = USER_UI_LINK
          ? `${USER_UI_LINK.replace(/\/$/, "")}/product/${encodeURIComponent(
              row.original.slug
            )}`
          : null;

        return (
          <div className="flex items-center gap-2">
            {productUrl ? (
              <a
                href={productUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`View ${row.original.title} in user store`}
                title="View product in store"
                className="flex size-9 items-center justify-center rounded-lg border border-border text-secondary-text transition-colors hover:border-primary hover:text-primary"
              >
                <Eye size={16} />
              </a>
            ) : (
              <span
                title="NEXT_PUBLIC_USER_UI_LINK is not configured"
                className="flex size-9 cursor-not-allowed items-center justify-center rounded-lg border border-border text-muted-text opacity-50"
              >
                <Eye size={16} />
              </span>
            )}
          </div>
        );
      },
    }),
  ]);

  const table = useTable({
    features: productsTableFeatures,
    columns: productColumns,
    data: products,
    getRowId: (row) => row.id,
  });

  if (isLoading) {
    return (
      <div className="flex min-h-60 items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-2 border-border border-t-primary" />
      </div>
    );
  }

  if (isError && !data) {
    return (
      <div className="flex min-h-60 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-surface p-8 text-center">
        <p className="text-sm text-secondary-text">
          Failed to load products. Please try again.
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
            All Products
          </h1>

          <p className="mt-1 text-sm text-secondary-text">
            Manage and monitor all products across the platform.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          disabled={isExporting || !meta?.totalProducts}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download size={16} />
          {isExporting ? "Exporting..." : "Export CSV"}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-text"
          />

          <input
            type="search"
            value={globalFilter}
            onChange={(event) => handleSearch(event.target.value)}
            placeholder="Search products..."
            aria-label="Search products"
            className="w-full rounded-lg border border-border bg-background py-3 pl-10 pr-4 text-sm text-primary-text outline-none placeholder:text-muted-text focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-primary/10 px-3 py-2 text-sm font-medium text-primary">
            {meta?.totalProducts ?? 0} Products
          </span>

          {isFetching && (
            <span className="text-xs text-secondary-text">
              Updating...
            </span>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-background">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1200px] text-left text-sm">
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
                    colSpan={productColumns.length}
                    className="px-5 py-16 text-center"
                  >
                    <p className="font-medium text-primary-text">
                      {deferredFilter
                        ? "No matching products found"
                        : "No products available yet."}
                    </p>

                    {deferredFilter && (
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
              {meta?.currentPage ?? page}
            </span>{" "}
            of{" "}
            <span className="font-medium text-primary-text">
              {Math.max(meta?.totalPages ?? 1, 1)}
            </span>
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((currentPage) => currentPage - 1)}
              disabled={page <= 1 || isFetching}
              aria-label="Previous page"
              className="flex size-9 items-center justify-center rounded-lg border border-border text-primary-text hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              onClick={() => setPage((currentPage) => currentPage + 1)}
              disabled={page >= (meta?.totalPages ?? 1) || isFetching}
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

export default AdminProductsPage;
