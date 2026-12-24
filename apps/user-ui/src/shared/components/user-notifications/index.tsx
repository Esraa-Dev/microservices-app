"use client";

import React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, ExternalLink, Loader2 } from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";

export interface UserNotificationItem {
  id: string;
  title: string;
  message: string;
  creatorId: string;
  receiverId: string;
  redirect_Link?: string | null;
  isRead: boolean;
  createdAt: string;
}

const UserNotifications = () => {
  const queryClient = useQueryClient();

  const {
    data: notifications = [],
    isLoading,
    isError,
  } = useQuery<UserNotificationItem[]>({
    queryKey: ["user-notifications"],
    queryFn: async () => {
      const res = await axiosInstance.get("/order/api/user-notifications");
      return res.data?.notifications ?? [];
    },
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const res = await axiosInstance.patch(
        `/order/api/mark-notification-as-read/${notificationId}`
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-notifications"] });
    },
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-5">
      <div className="flex-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-background text-primary">
            <Bell className="size-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-primary-text">
              Notifications
            </h2>
            <p className="text-xs text-secondary-text">
              {unreadCount > 0
                ? `${unreadCount} unread notification(s)`
                : "All notifications read"}
            </p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-border bg-background py-10 text-sm text-secondary-text">
          <Loader2 className="mr-2 size-4 animate-spin text-primary" />
          Loading notifications...
        </div>
      ) : isError || notifications.length === 0 ? (
        <div className="rounded-xl border border-border bg-background p-8 text-center">
          <p className="text-sm font-medium text-primary-text">
            No notification available yet
          </p>
          <p className="mt-1 text-xs text-secondary-text">
            Notification not available yet.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition sm:flex-row sm:items-center ${
                item.isRead
                  ? "border-border bg-background"
                  : "border-primary/40 bg-background"
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-primary-text">
                    {item.title}
                  </h3>
                  {!item.isRead && (
                    <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                      Unread
                    </span>
                  )}
                </div>

                <p className="text-sm text-secondary-text">{item.message}</p>

                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-text">
                  <span>From: {item.creatorId}</span>
                  <span>·</span>
                  <span>{new Date(item.createdAt).toLocaleString()}</span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {item.redirect_Link && (
                  <Link
                    href={item.redirect_Link}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-primary-text transition hover:border-primary hover:text-primary"
                  >
                    Open
                    <ExternalLink className="size-3.5" />
                  </Link>
                )}

                {!item.isRead && (
                  <button
                    type="button"
                    onClick={() => markAsReadMutation.mutate(item.id)}
                    disabled={markAsReadMutation.isPending}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-medium text-white transition hover:bg-primary-hover disabled:opacity-50"
                  >
                    <CheckCheck className="size-3.5" />
                    Mark as read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default UserNotifications;