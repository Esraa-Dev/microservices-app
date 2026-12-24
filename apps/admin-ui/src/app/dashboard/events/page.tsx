
"use client";

import { useDeferredValue, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import axiosInstance from "@/utils/axiosInstance";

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
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

interface EventImage {
  url: string;
}

interface Event {
  id: string;
  title: string;
  slug: string;
  sale_price: number;
  stock: number;
  createdAt: string;
  ratings: number;
  category: string;
  starting_date: string;
  ending_date: string | null;
  images: EventImage[];
  shop: {
    name: string;
  } | null;
}

interface EventsResponse {
  success: boolean;
  data: Event[];
  meta: {
    totalEvents: number;
    currentPage: number;
    totalPages: number;
  };
}

const eventsTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
  },
});

const columnHelper = createColumnHelper<
  typeof eventsTableFeatures,
  Event
>();

const fetchAllEvents = async (
  page: number,
  limit: number,
  search: string
): Promise<EventsResponse> => {
  const response = await axiosInstance.get<EventsResponse>(
    "/admin/get-all-events",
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

const formatDate = (date: string | null) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Invalid date";
  }

  return parsedDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const AdminEventsPage = () => {
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [globalFilter, setGlobalFilter] = useState("");

  const deferredFilter = useDeferredValue(globalFilter);

  const {
    data,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["all-events", page, limit, deferredFilter],
    queryFn: () => fetchAllEvents(page, limit, deferredFilter),
    placeholderData: (previousData) => previousData,
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });

  const events = data?.data ?? [];
  const meta = data?.meta;

  const handleSearch = (value: string) => {
    setGlobalFilter(value);
    setPage(1);
  };

  const eventColumns = columnHelper.columns([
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
                alt="Event"
                className="size-full object-cover"
              />
            ) : (
              <span className="text-xs text-muted-text">
                No image
              </span>
            )}
          </div>
        ),
      }
    ),

    columnHelper.accessor("title", {
      header: "Title",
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

    columnHelper.accessor("starting_date", {
      header: "Start Date",
      cell: (info) => (
        <span className="whitespace-nowrap text-sm text-primary-text">
          {formatDate(info.getValue())}
        </span>
      ),
    }),

    columnHelper.accessor("ending_date", {
      header: "End Date",
      cell: (info) => (
        <span className="whitespace-nowrap text-sm text-primary-text">
          {formatDate(info.getValue())}
        </span>
      ),
    }),

    columnHelper.accessor(
      (row) => row.shop?.name ?? "Unknown Shop",
      {
        id: "shop",
        header: "Shop Name",
        cell: (info) => (
          <span className="font-medium text-primary-text">
            {info.getValue()}
          </span>
        ),
      }
    ),
  ]);

  const table = useTable({
    features: eventsTableFeatures,
    columns: eventColumns,
    data: events,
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
          Failed to load events. Please try again.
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
      <div>
        <h1 className="text-2xl font-semibold text-primary-text">
          All Events
        </h1>

        <p className="mt-1 text-sm text-secondary-text">
          Manage and monitor all events across the platform.
        </p>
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
            placeholder="Search events..."
            aria-label="Search events"
            className="w-full rounded-lg border border-border bg-background py-3 pl-10 pr-4 text-sm text-primary-text outline-none placeholder:text-muted-text focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-primary/10 px-3 py-2 text-sm font-medium text-primary">
            {meta?.totalEvents ?? 0} Events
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
          <table className="w-full min-w-[1100px] text-left text-sm">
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
                    colSpan={eventColumns.length}
                    className="px-5 py-16 text-center"
                  >
                    <p className="font-medium text-primary-text">
                      {deferredFilter
                        ? "No matching events found"
                        : "No events available yet."}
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
              onClick={() =>
                setPage((currentPage) => currentPage - 1)
              }
              disabled={page <= 1 || isFetching}
              aria-label="Previous page"
              className="flex size-9 items-center justify-center rounded-lg border border-border text-primary-text hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              onClick={() =>
                setPage((currentPage) => currentPage + 1)
              }
              disabled={
                page >= (meta?.totalPages ?? 1) || isFetching
              }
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

export default AdminEventsPage;
