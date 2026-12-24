"use client";

import React, { useCallback, useMemo, useState } from "react";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";

interface EventImage {
  url?: string;
}

interface SellerEventItem {
  id: string;
  title: string;
  slug: string;
  sale_price: number;
  regular_price?: number;
  stock: number;
  category?: string;
  starting_date?: string | null;
  ending_date?: string | null;
  image?: string;
  images?: EventImage[];
  shop?: {
    id?: string;
    name?: string;
  };
}

interface SellerEventsResponse {
  products: SellerEventItem[];
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface SellerEventsPageProps {
  shopId?: string;
}

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const fetchSellerShopId = async (): Promise<string | null> => {
  const res = await axiosInstance.get("/logged-in-seller");
  return (
    res.data?.seller?.shop?.id ??
    res.data?.shop?.id ??
    null
  );
};

const fetchSellerEvents = async (
  shopId: string,
  page: number,
  limit: number,
): Promise<SellerEventsResponse> => {
  const res = await axiosInstance.get(
    `/products/get-seller-events/${encodeURIComponent(shopId)}`,
    {
      params: { page, limit },
    },
  );

  return {
    products: Array.isArray(res.data?.products) ? res.data.products : [],
    pagination: res.data?.pagination,
  };
};

export default function SellerEventsPage({ shopId }: SellerEventsPageProps) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const pageSize = 10;

  const { data: resolvedShopId, isLoading: isLoadingShop } = useQuery({
    queryKey: ["seller-shop-id"],
    queryFn: fetchSellerShopId,
    enabled: !shopId,
    staleTime: 5 * 60 * 1000,
  });

  const activeShopId = shopId ?? resolvedShopId ?? "";

  const {
    data,
    isLoading: isLoadingEvents,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["seller-events", activeShopId, page, pageSize],
    queryFn: () => fetchSellerEvents(activeShopId, page, pageSize),
    enabled: Boolean(activeShopId),
    staleTime: 30 * 1000,
  });

  const deleteEventMutation = useMutation({
    mutationFn: async (eventId: string) => {
      const res = await axiosInstance.delete(
        `/products/delete-product/${encodeURIComponent(eventId)}`,
      );
      return res.data;
    },
    onSuccess: async () => {
      setErrorMessage("");
      await queryClient.invalidateQueries({
        queryKey: ["seller-events", activeShopId],
      });
    },
    onError: (err: unknown) => {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to delete event.",
      );
    },
  });

  const events = data?.products ?? [];
  const totalPages = Math.max(data?.pagination?.totalPages ?? 1, 1);
  const totalEvents = data?.pagination?.total ?? events.length;

  const filteredEvents = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return events;

    return events.filter((item) =>
      [item.title, item.slug, item.category].some((value) =>
        String(value ?? "").toLowerCase().includes(query),
      ),
    );
  }, [events, searchTerm]);

  const handleDelete = useCallback(
    (eventId: string) => {
      setErrorMessage("");
      deleteEventMutation.mutate(eventId);
    },
    [deleteEventMutation],
  );

  if (isLoadingShop || (Boolean(activeShopId) && isLoadingEvents)) {
    return (
      <div className="flex min-h-60 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
      </div>
    );
  }

  if (!activeShopId || isError) {
    return (
      <div className="flex min-h-60 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-surface p-8 text-center">
        <p className="text-sm text-secondary-text">
          {!activeShopId
            ? "Shop ID was not found for this seller account."
            : "Failed to load events. Please try again."}
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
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
          <h1 className="text-xl font-semibold text-primary-text">Events</h1>
          <p className="mt-1 text-sm text-secondary-text">
            Manage promotional events, schedules, stock, and event pricing.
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
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search events..."
              aria-label="Search events"
              className="h-full w-full bg-transparent pr-9 text-sm text-primary-text outline-none placeholder:text-muted-text"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-text transition-colors hover:text-primary"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="Refresh events"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-background text-primary-text transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
          >
            <RefreshCw size={18} className={isFetching ? "animate-spin" : ""} />
          </button>

          <span className="flex h-11 items-center rounded-lg border border-primary/20 bg-primary/10 px-3 text-sm font-medium text-primary">
            {totalEvents} Events
          </span>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-primary"
        >
          {errorMessage}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-background">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead className="bg-surface">
              <tr className="border-b border-border">
                <th scope="col" className="px-5 py-4 font-semibold text-primary-text">
                  Event
                </th>
                <th scope="col" className="px-5 py-4 font-semibold text-primary-text">
                  Category
                </th>
                <th scope="col" className="px-5 py-4 font-semibold text-primary-text">
                  Price
                </th>
                <th scope="col" className="px-5 py-4 font-semibold text-primary-text">
                  Stock
                </th>
                <th scope="col" className="px-5 py-4 font-semibold text-primary-text">
                  Schedule
                </th>
                <th scope="col" className="px-5 py-4 font-semibold text-primary-text">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border bg-background">
              {filteredEvents.map((eventItem) => {
                const imgSrc =
                  eventItem.image || eventItem.images?.[0]?.url || "";
                const stock = Number(eventItem.stock ?? 0);

                return (
                  <tr
                    key={eventItem.id}
                    className="transition-colors hover:bg-surface"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-surface">
                          {imgSrc ? (
                            <Image
                              src={imgSrc}
                              alt={eventItem.title}
                              fill
                              sizes="48px"
                              className="object-cover"
                              unoptimized
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-muted-text">
                              <Calendar size={16} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-primary-text">
                            {eventItem.title}
                          </p>
                          <p className="truncate text-xs text-muted-text">
                            {eventItem.slug}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-secondary-text">
                      {eventItem.category || "—"}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-primary-text">
                      ${Number(eventItem.sale_price ?? 0).toLocaleString()}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${
                          stock > 0
                            ? "border-border bg-surface text-primary-text"
                            : "border-primary/30 bg-primary/10 text-primary"
                        }`}
                      >
                        {stock}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-xs text-secondary-text">
                      {formatDate(eventItem.starting_date)} -{" "}
                      {formatDate(eventItem.ending_date)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <button
                        type="button"
                        onClick={() => handleDelete(eventItem.id)}
                        disabled={deleteEventMutation.isPending}
                        aria-label={`Delete ${eventItem.title}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-primary-text transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredEvents.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center">
                    <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-muted-text">
                      <Calendar size={18} />
                    </div>
                    <p className="font-medium text-primary-text">
                      {searchTerm ? "No matching events found" : "No events yet"}
                    </p>
                    <p className="mt-1 text-sm text-secondary-text">
                      Scheduled seller events and promotions will appear here.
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
            <span className="font-medium text-primary-text">{page}</span> of{" "}
            <span className="font-medium text-primary-text">{totalPages}</span>
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
              disabled={page <= 1}
              aria-label="Previous page"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-primary-text transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={page >= totalPages}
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