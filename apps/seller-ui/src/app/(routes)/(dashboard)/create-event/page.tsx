"use client";

import React, { useCallback, useMemo, useState } from "react";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  ImagePlus,
  Loader2,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";

interface UploadedImage {
  fileId: string;
  file_url: string;
}

interface CategoriesResponse {
  categories?: string[];
  subCategories?: Record<string, string[]> | string[];
}

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, "-")
    .replace(/^-+|-+$/g, "");

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });

const fetchCategories = async (): Promise<CategoriesResponse> => {
  const res = await axiosInstance.get("/products/get-categories");
  return res.data ?? {};
};

export default function CreateEventPage() {
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [detailedDescription, setDetailedDescription] = useState("");
  const [category, setCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [tags, setTags] = useState("");
  const [regularPrice, setRegularPrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [stock, setStock] = useState("10");
  const [startingDate, setStartingDate] = useState("");
  const [endingDate, setEndingDate] = useState("");
  const [cashOnDelivery, setCashOnDelivery] = useState(true);
  const [images, setImages] = useState<UploadedImage[]>([]);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const { data: categoryData } = useQuery({
    queryKey: ["product-categories"],
    queryFn: fetchCategories,
    staleTime: 5 * 60 * 1000,
  });

  const categories = useMemo(
    () => (Array.isArray(categoryData?.categories) ? categoryData.categories : []),
    [categoryData],
  );

  const subCategories = useMemo(() => {
    const raw = categoryData?.subCategories;
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === "object" && category) {
      return Array.isArray(raw[category]) ? raw[category] : [];
    }
    return [];
  }, [categoryData, category]);

  const handleTitleChange = useCallback(
    (value: string) => {
      setTitle(value);
      if (!slug || slug === slugify(title)) {
        setSlug(slugify(value));
      }
    },
    [slug, title],
  );

  const handleImageUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;

      setErrorMessage("");
      setIsUploading(true);

      try {
        const uploaded: UploadedImage[] = [];
        for (const file of Array.from(files)) {
          const base64 = await fileToBase64(file);
          const res = await axiosInstance.post("/products/upload-product-image", {
            fileName: base64,
          });
          if (res.data?.fileId && res.data?.file_url) {
            uploaded.push({
              fileId: res.data.fileId,
              file_url: res.data.file_url,
            });
          }
        }
        setImages((prev) => [...prev, ...uploaded]);
      } catch (err: unknown) {
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to upload image.",
        );
      } finally {
        setIsUploading(false);
        e.target.value = "";
      }
    },
    [],
  );

  const handleRemoveImage = useCallback(async (fileId: string) => {
    setErrorMessage("");
    try {
      await axiosInstance.delete("/products/delete-product-image", {
        data: { fileId },
      });
      setImages((prev) => prev.filter((img) => img.fileId !== fileId));
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to delete image.",
      );
    }
  }, []);

  const createEventMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title: title.trim(),
        slug: (slug || slugify(title)).trim(),
        description: description.trim(),
        detailed_description: detailedDescription.trim() || description.trim(),
        category: category.trim(),
        subCategory: (subCategory || "General").trim(),
        brand: brand.trim() || undefined,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        regular_price: Number(regularPrice),
        sale_price: Number(salePrice || regularPrice),
        stock: Number(stock),
        starting_date: startingDate ? new Date(startingDate).toISOString() : null,
        ending_date: endingDate ? new Date(endingDate).toISOString() : null,
        cash_on_delivery: cashOnDelivery,
        images,
      };

      const res = await axiosInstance.post("/products/create-product", payload);
      return res.data;
    },
    onSuccess: async () => {
      setErrorMessage("");
      setSuccessMessage("Event created successfully.");
      setTitle("");
      setSlug("");
      setDescription("");
      setDetailedDescription("");
      setBrand("");
      setTags("");
      setRegularPrice("");
      setSalePrice("");
      setStock("10");
      setStartingDate("");
      setEndingDate("");
      setImages([]);

      await queryClient.invalidateQueries({ queryKey: ["seller-events"] });
      await queryClient.invalidateQueries({ queryKey: ["shop-products"] });
    },
    onError: (err: unknown) => {
      setSuccessMessage("");
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to create event.",
      );
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!title.trim() || !description.trim() || !category.trim()) {
      setErrorMessage("Please fill in title, description, and category.");
      return;
    }

    if (!startingDate || !endingDate) {
      setErrorMessage("Please select both start and end dates for the event.");
      return;
    }

    if (new Date(endingDate) < new Date(startingDate)) {
      setErrorMessage("End date must be after start date.");
      return;
    }

    if (images.length === 0) {
      setErrorMessage("Please upload at least one event image.");
      return;
    }

    createEventMutation.mutate();
  };

  return (
    <section className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-primary-text">
            Create Event
          </h1>
          <p className="mt-1 text-sm text-secondary-text">
            Publish a scheduled promotional event with pricing, dates, and media.
          </p>
        </div>

        <span className="flex h-10 items-center gap-2 rounded-lg border border-primary/20 bg-primary/10 px-3 text-xs font-medium text-primary">
          <Calendar size={15} />
          <span>Seller Events</span>
        </span>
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
        <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-primary-text">
          <CheckCircle2 size={16} className="text-primary" />
          <span>{successMessage}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-6 lg:grid-cols-3"
      >
        <div className="space-y-5 rounded-xl border border-border bg-background p-6 lg:col-span-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-primary-text">
                Event Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Winter Flash Sale"
                className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-primary-text">
                Slug
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="winter-flash-sale"
                className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-primary-text">
              Short Description *
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summarize the offer and who it is for..."
              className="w-full rounded-lg border border-border bg-background p-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-primary-text">
              Detailed Description
            </label>
            <textarea
              rows={4}
              value={detailedDescription}
              onChange={(e) => setDetailedDescription(e.target.value)}
              placeholder="Terms, conditions, and highlights..."
              className="w-full rounded-lg border border-border bg-background p-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-primary-text">
                Starting Date *
              </label>
              <input
                type="datetime-local"
                value={startingDate}
                onChange={(e) => setStartingDate(e.target.value)}
                className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-primary-text">
                Ending Date *
              </label>
              <input
                type="datetime-local"
                value={endingDate}
                onChange={(e) => setEndingDate(e.target.value)}
                className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-primary-text">
                Regular Price *
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={regularPrice}
                onChange={(e) => setRegularPrice(e.target.value)}
                placeholder="100"
                className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-primary-text">
                Event Price *
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                placeholder="75"
                className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-primary-text">
                Stock *
              </label>
              <input
                type="number"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
              />
            </div>
          </div>
        </div>

        <div className="space-y-5 rounded-xl border border-border bg-background p-6">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-primary-text">
              Category *
            </label>
            {categories.length > 0 ? (
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setSubCategory("");
                }}
                className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
              >
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Electronics"
                className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
              />
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-primary-text">
              Subcategory
            </label>
            {subCategories.length > 0 ? (
              <select
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
              >
                <option value="">Select subcategory</option>
                {subCategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                placeholder="Accessories"
                className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
              />
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-primary-text">
              Brand
            </label>
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Optional brand name"
              className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-primary-text">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="sale, winter, promo"
              className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-primary-text outline-none transition-colors focus:border-primary"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface px-3.5 py-3 text-sm text-primary-text">
            <input
              type="checkbox"
              checked={cashOnDelivery}
              onChange={(e) => setCashOnDelivery(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            <span>Cash on Delivery available</span>
          </label>

          <div className="space-y-2.5">
            <span className="block text-xs font-medium text-primary-text">
              Event Images *
            </span>

            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface p-5 text-center transition-colors hover:border-primary">
              {isUploading ? (
                <Loader2 size={20} className="animate-spin text-primary" />
              ) : (
                <ImagePlus size={20} className="text-primary" />
              )}
              <span className="text-xs font-medium text-primary-text">
                {isUploading ? "Uploading..." : "Upload event images"}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={isUploading}
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>

            {images.length > 0 && (
              <div className="grid grid-cols-3 gap-2.5">
                {images.map((img) => (
                  <div
                    key={img.fileId}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-surface"
                  >
                    <Image
                      src={img.file_url}
                      alt="Event preview"
                      fill
                      sizes="120px"
                      className="object-cover"
                      unoptimized
                    />
                    <button
                      type="button"
                      onClick={() => void handleRemoveImage(img.fileId)}
                      aria-label="Remove image"
                      className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-md border border-border bg-background/90 text-primary-text transition-colors hover:border-primary hover:text-primary"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={createEventMutation.isPending || isUploading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-background transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            {createEventMutation.isPending && (
              <Loader2 size={16} className="animate-spin" />
            )}
            <span>
              {createEventMutation.isPending ? "Publishing..." : "Publish Event"}
            </span>
          </button>
        </div>
      </form>
    </section>
  );
}