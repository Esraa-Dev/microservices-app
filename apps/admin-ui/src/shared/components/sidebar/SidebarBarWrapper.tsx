"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Home,
  ListOrdered,
  CreditCard,
  Package,
  Calendar,
  Users,
  Store,
  FileText,
  Settings,
  Bell,
  Palette,
  LogOut,
  X,
} from "lucide-react";
import Image from "next/image";
import Box from "../box";
import { useAdmin } from "@/hooks/useAdmin";
import axiosInstance from "@/utils/axiosInstance";

type LayoutResponse = {
  layout?: {
    logo?: string | null;
    categories?: string[];
  } | null;
};

export const Sidebar = {
  Header: ({ children }: { children: React.ReactNode }) => (
    <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-slate-100">
      {children}
    </div>
  ),

  Body: ({ children }: { children: React.ReactNode }) => (
    <div className="flex flex-col gap-5 py-4 overflow-y-auto max-h-[calc(100vh-80px)] scrollbar-none">
      {children}
    </div>
  ),

  Menu: ({
    title,
    children,
  }: {
    title?: string;
    children: React.ReactNode;
  }) => (
    <div className="flex flex-col gap-0.5">
      {title && (
        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 px-5 mb-1">
          {title}
        </span>
      )}
      {children}
    </div>
  ),
};

export const SidebarItem = ({
  title,
  icon,
  isActive,
  href,
}: {
  title: string;
  icon: React.ReactNode;
  isActive: boolean;
  href: string;
}) => {
  return (
    <Link
      href={href}
      className={`relative flex items-center gap-3 px-5 py-2.5 text-sm font-medium transition-all duration-200 group ${
        isActive
          ? "text-[#e37937] bg-[#e37937]/8 font-semibold"
          : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
      }`}
    >
      {isActive && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-[#e37937] rounded-r-full" />
      )}

      <div className="flex items-center justify-center w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-110">
        {icon}
      </div>

      <span className="truncate">{title}</span>
    </Link>
  );
};

const SidebarBarWrapper = ({
  onClose,
}: {
  onClose?: () => void;
}) => {
  const pathName = usePathname();
  const { admin, isLoading } = useAdmin();

  const { data: logoUrl } = useQuery<string>({
    queryKey: ["layout-logo"],
    queryFn: async () => {
      const res = await axiosInstance.get<LayoutResponse>("/get-layout-data");
      return res.data?.layout?.logo || "/logo.png";
    },
    staleTime: 1000 * 60 * 10,
  });

  const isActive = (route: string) => {
    if (route === "/dashboard") {
      return pathName === route;
    }

    return pathName === route || pathName.startsWith(`${route}/`);
  };

  const getIconColor = (route: string) =>
    isActive(route) ? "#e37937" : "#64748b";

  if (isLoading || !admin) {
    return (
      <Box className="h-full w-full bg-white border-r border-slate-200/80 flex flex-col">
        <div className="p-5 text-sm text-slate-400">
          Loading admin...
        </div>
      </Box>
    );
  }

  return (
    <Box className="h-full w-full bg-white border-r border-slate-200/80 flex flex-col shadow-sm">
      <Sidebar.Header>
        <Link href="/dashboard" className="flex items-center">
          <Image
            src={logoUrl || "/logo.png"}
            alt="Esraa Shop"
            width={120}
            height={50}
            priority
            className="object-contain"
          />
        </Link>

        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        )}
      </Sidebar.Header>

      <Sidebar.Body>
        {/* Admin Information */}
        <div className="flex items-center gap-3 px-5 py-3 mx-3 rounded-xl bg-slate-50">
          <div className="flex items-center justify-center w-10 h-10 rounded-full bg-[#e37937]/10 text-[#e37937] font-bold uppercase">
            {admin.name?.charAt(0) || "A"}
          </div>

          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold text-slate-800 truncate">
              {admin.name}
            </span>

            <span className="text-xs text-slate-400 truncate">
              {admin.email}
            </span>

            <span className="text-[10px] text-[#e37937] font-semibold mt-0.5">
              Administrator
            </span>
          </div>
        </div>

        {/* Main Menu */}
        <Sidebar.Menu title="Main Menu">
          <SidebarItem
            title="Dashboard"
            href="/dashboard"
            isActive={isActive("/dashboard")}
            icon={<Home size={20} color={getIconColor("/dashboard")} />}
          />

          <SidebarItem
            title="Orders"
            href="/dashboard/orders"
            isActive={isActive("/dashboard/orders")}
            icon={<ListOrdered size={20} color={getIconColor("/dashboard/orders")} />}
          />

          <SidebarItem
            title="Payments"
            href="/dashboard/payments"
            isActive={isActive("/dashboard/payments")}
            icon={<CreditCard size={20} color={getIconColor("/dashboard/payments")} />}
          />

          <SidebarItem
            title="Products"
            href="/dashboard/products"
            isActive={isActive("/dashboard/products")}
            icon={<Package size={20} color={getIconColor("/dashboard/products")} />}
          />

          <SidebarItem
            title="Events"
            href="/dashboard/events"
            isActive={isActive("/dashboard/events")}
            icon={<Calendar size={20} color={getIconColor("/dashboard/events")} />}
          />

          <SidebarItem
            title="Users"
            href="/dashboard/users"
            isActive={isActive("/dashboard/users")}
            icon={<Users size={20} color={getIconColor("/dashboard/users")} />}
          />

          <SidebarItem
            title="Sellers"
            href="/dashboard/sellers"
            isActive={isActive("/dashboard/sellers")}
            icon={<Store size={20} color={getIconColor("/dashboard/sellers")} />}
          />
        </Sidebar.Menu>

        {/* Controllers */}
        <Sidebar.Menu title="Controllers">
          <SidebarItem
            title="Loggers"
            href="/dashboard/loggers"
            isActive={isActive("/dashboard/loggers")}
            icon={<FileText size={20} color={getIconColor("/dashboard/loggers")} />}
          />

          <SidebarItem
            title="Management"
            href="/dashboard/management"
            isActive={isActive("/dashboard/management")}
            icon={<Settings size={20} color={getIconColor("/dashboard/management")} />}
          />

          <SidebarItem
            title="Notifications"
            href="/dashboard/notifications"
            isActive={isActive("/dashboard/notifications")}
            icon={<Bell size={20} color={getIconColor("/dashboard/notifications")} />}
          />
        </Sidebar.Menu>

        {/* Customization */}
        <Sidebar.Menu title="Customization">
          <SidebarItem
            title="Customization"
            href="/dashboard/customization"
            isActive={isActive("/dashboard/customization")}
            icon={<Palette size={20} color={getIconColor("/dashboard/customization")} />}
          />

          <SidebarItem
            title="Logout"
            href="/logout"
            isActive={isActive("/logout")}
            icon={<LogOut size={20} color="#ef4444" />}
          />
        </Sidebar.Menu>
      </Sidebar.Body>
    </Box>
  );
};

export default SidebarBarWrapper;