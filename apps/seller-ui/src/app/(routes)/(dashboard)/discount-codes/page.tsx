"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, RefreshCw, Search, Tag, Trash2, X } from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";

interface DiscountCode {
  id: string;
  public_name: string;
  discountType: "percentage" | "fixed" | string;
  discountValue: number;
  discountCode: string;
  createdAt?: string;
}

const fetchDiscountCodes = async (): Promise<DiscountCode[]> => {
  const res = await axiosInstance.get("/products/get-discount-codes");
  if (Array.isArray(res.data?.discountCodes)) return res.data.discountCodes;
  if (Array.isArray(res.data?.data)) return res.data.data;
  return [];
};

export default function SellerDiscountsPage() {
  const queryClient = useQueryClient();

  const [publicName, setPublicName] = useState("");
  const [discountCode, setDiscountCode] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">(
    "percentage",
  );
  const [discountValue, setDiscountValue] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const {
    data: discounts = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["seller-discount-codes"],
    queryFn: fetchDiscountCodes,
    staleTime: 30 * 1000,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await axiosInstance.post("/products/create-discount-code", {
        public_name: publicName.trim(),
        discountCode: discountCode.trim().toUpperCase(),
        discountType,
        discountValue: Number(discountValue),
      });
      return res.data;
    },
    onSuccess: async () => {
      setErrorMessage("");
      setSuccessMessage("Discount code created successfully.");
      setPublicName("");
      setDiscountCode("");
      setDiscountValue("");
      await queryClient.invalidateQueries({
        queryKey: ["seller-discount-codes"],
      });
    },
    onError: (err: unknown) => {
      const axiosError = err as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      setSuccessMessage("");
      setErrorMessage(
        axiosError?.response?.data?.message ||
          axiosError?.response?.data?.error ||
          axiosError?.message ||
          "Failed to create discount code.",
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await axiosInstance.delete(
        `/products/delete-discount-code/${encodeURIComponent(id)}`,
      );
      return res.data;
    },
    onSuccess: async () => {
      setErrorMessage("");
      await queryClient.invalidateQueries({
        queryKey: ["seller-discount-codes"],
      });
    },
    onError: (err: unknown) => {
      const axiosError = err as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      setErrorMessage(
        axiosError?.response?.data?.message ||
          axiosError?.response?.data?.error ||
          axiosError?.message ||
          "Failed to delete discount code.",
      );
    },
  });

  const filteredDiscounts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return discounts;
    return discounts.filter((item) =>
      [item.public_name, item.discountCode, item.discountType].some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q),
      ),
    );
  }, [discounts, searchTerm]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const numericValue = Number(discountValue);
    if (!publicName.trim() || !discountCode.trim() || !discountValue.trim()) {
      setErrorMessage("Please fill in name, code, and discount value.");
      return;
    }

    if (Number.isNaN(numericValue) || numericValue <= 0) {
      setErrorMessage("Discount value must be greater than 0.");
      return;
    }

    if (discountType === "percentage" && numericValue > 100) {
      setErrorMessage("Percentage discount cannot exceed 100%.");
      return;
    }

    createMutation.mutate();
  };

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
          Failed to load discount codes. Please try again.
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
            Discount Codes
          </h1>
          <p className="mt-1 text-sm text-secondary-text">
            Create and manage promotional coupons for your shop.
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
              placeholder="Search discount codes..."
              aria-label="Search discount codes"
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
            aria-label="Refresh discount codes"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-background text-primary-text transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
          >
            <RefreshCw size={18} className={isFetching ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-primary"
        >
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-primary-text">
          {successMessage}
        </div>
      )}

      <form
        onSubmit={handleCreateSubmit}
        className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-background p-5 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-primary-text">
            Public Name *
          </label>
          <input
            type="text"
            value={publicName}
            onChange={(e) => setPublicName(e.target.value)}
            placeholder="Winter Offer"
            className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-primary-text">
            Code *
          </label>
          <input
            type="text"
            value={discountCode}
            onChange={(e) => setDiscountCode(e.target.value)}
            placeholder="WINTER20"
            className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm uppercase text-primary-text outline-none transition-colors focus:border-primary"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-primary-text">
            Type *
          </label>
          <select
            value={discountType}
            onChange={(e) =>
              setDiscountType(e.target.value as "percentage" | "fixed")
            }
            className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed Amount ($)</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-primary-text">
            Value *
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
            placeholder="20"
            className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-background transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            <Plus size={17} />
            <span>{createMutation.isPending ? "Saving..." : "Create Code"}</span>
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-border bg-background">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead className="bg-surface">
              <tr className="border-b border-border">
                <th
                  scope="col"
                  className="px-5 py-4 font-semibold text-primary-text"
                >
                  Name
                </th>
                <th
                  scope="col"
                  className="px-5 py-4 font-semibold text-primary-text"
                >
                  Code
                </th>
                <th
                  scope="col"
                  className="px-5 py-4 font-semibold text-primary-text"
                >
                  Discount
                </th>
                <th
                  scope="col"
                  className="px-5 py-4 font-semibold text-primary-text"
                >
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border bg-background">
              {filteredDiscounts.map((item) => (
                <tr key={item.id} className="transition-colors hover:bg-surface">
                  <td className="px-5 py-4 font-medium text-primary-text">
                    {item.public_name}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 font-mono text-xs font-medium text-primary">
                      <Tag size={12} />
                      {item.discountCode}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 font-semibold text-primary-text">
                    {item.discountType === "percentage"
                      ? `${item.discountValue}%`
                      : `$${Number(item.discountValue).toFixed(2)}`}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(item.id)}
                      disabled={deleteMutation.isPending}
                      aria-label={`Delete ${item.discountCode}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-primary-text transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                      <span>Delete</span>
                    </button>
                  </td>
                </tr>
              ))}

              {filteredDiscounts.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-14 text-center">
                    <p className="font-medium text-primary-text">
                      {searchTerm
                        ? "No matching discount codes found"
                        : "No discount codes yet"}
                    </p>
                    <p className="mt-1 text-sm text-secondary-text">
                      Create your first coupon using the form above.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}