"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, RefreshCw, Search, X } from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";

interface SellerNotification {
  id: string;
  title?: string;
  message?: string;
  receiverId: string;
  isRead: boolean;
  redirect_link?: string | null;
  createdAt: string;
}

const fetchSellerNotifications = async (): Promise<SellerNotification[]> => {
  const res = await axiosInstance.get("/admin/get-seller-notifications");
  return Array.isArray(res.data?.notifications) ? res.data.notifications : [];
};

export default function SellerNotificationsPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [errorMessage, setErrorMessage] = useState("");

  const {
    data: notifications = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["seller-notifications"],
    queryFn: fetchSellerNotifications,
    staleTime: 30 * 1000,
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const res = await axiosInstance.patch(
        `/admin/mark-notification-as-read/${encodeURIComponent(notificationId)}`,
      );
      return res.data;
    },
    onSuccess: async () => {
      setErrorMessage("");
      await queryClient.invalidateQueries({
        queryKey: ["seller-notifications"],
      });
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to mark notification as read.";
      setErrorMessage(message);
    },
  });

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.isRead).length,
    [notifications],
  );

  const filteredNotifications = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return notifications.filter((item) => {
      if (filter === "unread" && item.isRead) return false;
      if (filter === "read" && !item.isRead) return false;

      if (!query) return true;

      return [item.title, item.message].some((value) =>
        String(value ?? "").toLowerCase().includes(query),
      );
    });
  }, [notifications, filter, searchTerm]);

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
          Failed to load notifications. Please try again.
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
          <h1 className="text-xl font-semibold text-primary-text">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-secondary-text">
            Stay updated with orders, payouts, and store activity.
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
              placeholder="Search notifications..."
              aria-label="Search notifications"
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
            aria-label="Refresh notifications"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-background text-primary-text transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
          >
            <RefreshCw size={18} className={isFetching ? "animate-spin" : ""} />
          </button>

          <span className="flex h-11 items-center rounded-lg border border-primary/20 bg-primary/10 px-3 text-sm font-medium text-primary">
            {unreadCount} Unread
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

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "all", label: "All" },
            { key: "unread", label: "Unread" },
            { key: "read", label: "Read" },
          ] as const
        ).map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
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
        <div className="divide-y divide-border">
          {filteredNotifications.map((item) => {
            const date = new Date(item.createdAt);
            const formattedDate = Number.isNaN(date.getTime())
              ? ""
              : date.toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                });

            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between gap-4 px-5 py-4 transition-colors sm:flex-row sm:items-center ${
                  item.isRead ? "bg-background" : "bg-surface"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                      item.isRead
                        ? "border-border bg-surface text-muted-text"
                        : "border-primary/20 bg-primary/10 text-primary"
                    }`}
                  >
                    <Bell size={16} />
                  </span>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-primary-text">
                        {item.title || "Notification"}
                      </p>
                      {!item.isRead && (
                        <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                          New
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-secondary-text">
                      {item.message || "—"}
                    </p>
                    {formattedDate && (
                      <p className="text-xs text-muted-text">{formattedDate}</p>
                    )}
                  </div>
                </div>

                {!item.isRead && (
                  <button
                    type="button"
                    onClick={() => markAsReadMutation.mutate(item.id)}
                    disabled={markAsReadMutation.isPending}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-primary-text transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
                  >
                    <CheckCheck size={14} />
                    <span>Mark as read</span>
                  </button>
                )}
              </div>
            );
          })}

          {filteredNotifications.length === 0 && (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-muted-text">
                <Bell size={18} />
              </div>
              <p className="font-medium text-primary-text">
                {searchTerm || filter !== "all"
                  ? "No matching notifications found"
                  : "No notifications yet"}
              </p>
              <p className="mt-1 text-sm text-secondary-text">
                New store alerts and order updates will appear here.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}