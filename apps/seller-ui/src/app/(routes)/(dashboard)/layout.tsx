"use client";

import React, { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import SidebarBarWrapper from "@/shared/components/sidebar/SidebarBarWrapper";
import Header from "@/shared/components/header/Header";
import { useSeller } from "@/hooks/useSeller";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { seller, isLoading, isError } = useSeller();

  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isLoading && (isError || !seller)) {
      router.replace("/login");
    }
  }, [isLoading, isError, seller, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafa] text-slate-600">
        Loading...
      </div>
    );
  }

  if (!seller) {
    return null;
  }

  return (
    <div className="flex min-h-screen bg-[#fafafa]">
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <SidebarBarWrapper onClose={() => setIsMobileOpen(false)} />
      </aside>

      <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
        <Header
          onMenuClick={() => setIsMobileOpen(true)}
          seller={seller}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}