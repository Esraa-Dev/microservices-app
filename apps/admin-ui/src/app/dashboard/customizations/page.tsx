
"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ImagePlus, Plus, X, FolderOpen } from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";

type CustomizationTab = "category" | "logo" | "banner";

interface SiteConfig {
  categories: string[];
  subCategories: Record<string, string[]>;
  logo: string;
  banner: string;
}

interface CustomizationsResponse {
  success: boolean;
  customizations: SiteConfig | null;
}

const defaultCategories = [
  "Electronics",
  "Fashion",
  "Home",
  "Kitchen",
  "Sports",
  "Fitness",
];

const defaultSubCategories: Record<string, string[]> = {
  Electronics: ["Mobiles", "Laptop", "Accessories", "Gaming"],
  Fashion: ["Men", "Women", "Kids", "Footwear"],
  Home: ["Furniture", "Decor"],
  Kitchen: ["Appliances"],
  Sports: ["Gym Equipment", "Outdoor Sports"],
  Fitness: ["Wearable"],
};

export default function CustomizationsPage() {
  const [activeTab, setActiveTab] =
    useState<CustomizationTab>("category");

  const [categories, setCategories] =
    useState<string[]>(defaultCategories);

  const [subCategories, setSubCategories] =
    useState<Record<string, string[]>>(defaultSubCategories);

  const [selectedCategory, setSelectedCategory] =
    useState("Electronics");

  const [newCategory, setNewCategory] = useState("");
  const [newSubCategory, setNewSubCategory] = useState("");

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState("");

  const [bannerFiles, setBannerFiles] = useState<File[]>([]);

  // Get Site Customizations
  const { data, isLoading, isError } = useQuery({
    queryKey: ["site-customizations"],
    queryFn: async () => {
      const response =
        await axiosInstance.get<CustomizationsResponse>(
          "/admin/get-all"
        );

      return response.data;
    },
  });

  const customizations = data?.customizations;

  // Set Existing Customizations
  useEffect(() => {
    if (!customizations) return;

    setCategories(customizations.categories ?? []);

    setSubCategories(
      customizations.subCategories ?? {}
    );

    setSelectedCategory(
      customizations.categories?.[0] ?? ""
    );

    setLogoPreview(customizations.logo ?? "");
  }, [customizations]);

  // Add Category
  const handleAddCategory = () => {
    const category = newCategory.trim();

    if (!category) return;

    const alreadyExists = categories.some(
      (item) => item.toLowerCase() === category.toLowerCase()
    );

    if (alreadyExists) return;

    setCategories((current) => [...current, category]);

    setSubCategories((current) => ({
      ...current,
      [category]: [],
    }));

    setSelectedCategory(category);
    setNewCategory("");
  };

  // Add Subcategory
  const handleAddSubCategory = () => {
    const subCategory = newSubCategory.trim();

    if (!subCategory || !selectedCategory) return;

    const currentSubCategories =
      subCategories[selectedCategory] ?? [];

    const alreadyExists = currentSubCategories.some(
      (item) => item.toLowerCase() === subCategory.toLowerCase()
    );

    if (alreadyExists) return;

    setSubCategories((current) => ({
      ...current,
      [selectedCategory]: [
        ...(current[selectedCategory] ?? []),
        subCategory,
      ],
    }));

    setNewSubCategory("");
  };

  // Remove Subcategory
  const handleRemoveSubCategory = (subCategory: string) => {
    setSubCategories((current) => ({
      ...current,
      [selectedCategory]: current[selectedCategory].filter(
        (item) => item !== subCategory
      ),
    }));
  };

  // Select Logo
  const handleLogoChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  // Select Banners
  const handleBannerChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files ?? []);

    setBannerFiles((current) => [...current, ...files]);

    event.target.value = "";
  };

  // Remove Selected Banner
  const handleRemoveBanner = (index: number) => {
    setBannerFiles((current) =>
      current.filter((_, fileIndex) => fileIndex !== index)
    );
  };

  const tabs = [
    { id: "category", label: "Category" },
    { id: "logo", label: "Logo" },
    { id: "banner", label: "Banner" },
  ] as const;

  if (isLoading) {
    return (
      <div className="py-10 text-center text-secondary-text">
        Loading customizations...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="py-10 text-center text-red-500">
        Failed to load customizations.
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold text-primary-text">
          Customizations
        </h1>

        <p className="mt-1 text-sm text-secondary-text">
          Manage your store categories, logo, and banners.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-6 border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`border-b-2 px-2 pb-3 text-sm font-medium transition ${
              activeTab === tab.id
                ? "border-primary text-primary"
                : "border-transparent text-secondary-text hover:text-primary-text"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Category Tab */}
      {activeTab === "category" && (
        <div className="space-y-6">
          {/* Add Category */}
          <div className="rounded-xl border border-border bg-background p-5">
            <h2 className="mb-4 text-lg font-semibold text-primary-text">
              Add Category
            </h2>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={newCategory}
                onChange={(event) =>
                  setNewCategory(event.target.value)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    handleAddCategory();
                  }
                }}
                placeholder="Enter category name"
                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
              />

              <button
                type="button"
                onClick={handleAddCategory}
                className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-medium text-white"
              >
                <Plus size={18} />
                Add Category
              </button>
            </div>
          </div>

          {/* Categories and Subcategories */}
          <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
            {/* Categories List */}
            <div className="rounded-xl border border-border bg-background p-5">
              <h2 className="mb-4 text-lg font-semibold text-primary-text">
                Categories
              </h2>

              <div className="space-y-2">
                {categories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`flex w-full items-center justify-between rounded-lg px-4 py-3 text-left text-sm transition ${
                      selectedCategory === category
                        ? "bg-primary/10 font-semibold text-primary"
                        : "text-secondary-text hover:bg-surface"
                    }`}
                  >
                    <span>{category}</span>

                    <span className="text-xs">
                      {subCategories[category]?.length ?? 0}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Subcategories */}
            <div className="rounded-xl border border-border bg-background p-5">
              <div className="mb-5">
                <h2 className="text-lg font-semibold text-primary-text">
                  Subcategories
                </h2>

                <p className="mt-1 text-sm text-secondary-text">
                  Add subcategories to {selectedCategory}.
                </p>
              </div>

              {/* Select Category */}
              <div className="mb-4">
                <label
                  htmlFor="selected-category"
                  className="mb-2 block text-sm font-medium text-primary-text"
                >
                  Select Category
                </label>

                <select
                  id="selected-category"
                  value={selectedCategory}
                  onChange={(event) =>
                    setSelectedCategory(event.target.value)
                  }
                  className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              {/* Add Subcategory */}
              <div className="mb-6 flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={newSubCategory}
                  onChange={(event) =>
                    setNewSubCategory(event.target.value)
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      handleAddSubCategory();
                    }
                  }}
                  placeholder="Enter subcategory name"
                  className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                />

                <button
                  type="button"
                  onClick={handleAddSubCategory}
                  className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-medium text-white"
                >
                  <Plus size={18} />
                  Add Subcategory
                </button>
              </div>

              {/* Subcategory List */}
              <div className="space-y-2">
                {(subCategories[selectedCategory] ?? []).map(
                  (subCategory) => (
                    <div
                      key={subCategory}
                      className="flex items-center justify-between rounded-lg border border-border px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <FolderOpen
                          size={17}
                          className="text-muted-text"
                        />

                        <span className="text-sm text-primary-text">
                          {subCategory}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleRemoveSubCategory(subCategory)
                        }
                        className="text-muted-text transition hover:text-red-500"
                        title="Remove subcategory"
                      >
                        <X size={17} />
                      </button>
                    </div>
                  )
                )}

                {(subCategories[selectedCategory] ?? []).length ===
                  0 && (
                  <p className="py-8 text-center text-sm text-secondary-text">
                    No subcategories found.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Logo Tab */}
      {activeTab === "logo" && (
        <div className="rounded-xl border border-border bg-background p-5">
          <h2 className="mb-2 text-lg font-semibold text-primary-text">
            Store Logo
          </h2>

          <p className="mb-6 text-sm text-secondary-text">
            Choose an image to use as your store logo.
          </p>

          <div className="flex flex-col items-start gap-5">
            {logoPreview ? (
              <div className="flex h-40 w-40 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface p-3">
                <img
                  src={logoPreview}
                  alt="Store logo preview"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            ) : (
              <div className="flex h-40 w-40 items-center justify-center rounded-xl border border-dashed border-border bg-surface">
                <ImagePlus
                  size={35}
                  className="text-muted-text"
                />
              </div>
            )}

            <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-medium text-white">
              <ImagePlus size={18} />
              Choose Logo

              <input
                type="file"
                accept="image/*"
                onChange={handleLogoChange}
                className="hidden"
              />
            </label>

            {logoFile && (
              <p className="text-sm text-secondary-text">
                Selected file: {logoFile.name}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Banner Tab */}
      {activeTab === "banner" && (
        <div className="rounded-xl border border-border bg-background p-5">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-primary-text">
                Store Banners
              </h2>

              <p className="mt-1 text-sm text-secondary-text">
                Choose banner images for your store.
              </p>
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-medium text-white">
              <Plus size={18} />
              Add Banner

              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleBannerChange}
                className="hidden"
              />
            </label>
          </div>

          {/* Existing Banner */}
          {customizations?.banner && (
            <div className="mb-4 overflow-hidden rounded-xl border border-border">
              <img
                src={customizations.banner}
                alt="Current store banner"
                className="h-48 w-full object-cover"
              />

              <p className="px-4 py-3 text-sm text-secondary-text">
                Current Banner
              </p>
            </div>
          )}

          {/* Selected Banners */}
          {bannerFiles.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {bannerFiles.map((file, index) => (
                <div
                  key={`${file.name}-${index}`}
                  className="overflow-hidden rounded-xl border border-border"
                >
                  <img
                    src={URL.createObjectURL(file)}
                    alt={file.name}
                    className="h-40 w-full object-cover"
                  />

                  <div className="flex items-center justify-between gap-2 p-3">
                    <span className="truncate text-sm text-primary-text">
                      {file.name}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleRemoveBanner(index)}
                      className="shrink-0 text-muted-text hover:text-red-500"
                      title="Remove banner"
                    >
                      <X size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            !customizations?.banner && (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16 text-center">
                <ImagePlus
                  size={35}
                  className="mb-3 text-muted-text"
                />

                <p className="text-sm text-secondary-text">
                  No banners selected yet.
                </p>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
