
'use client';

import { Search, ChevronDown } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import axiosInstance from '@/utils/axiosInstance';

type SearchBarProps = {
  mobile?: boolean;
};

type CategoriesResponse = {
  categories?: string[];
};

export default function SearchBar({ mobile = false }: SearchBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [value, setValue] = useState(searchParams.get('q') ?? '');
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') ?? '',
  );

  // Fetch categories from the product service
  const { data: categories = [], isLoading } = useQuery<string[]>({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await axiosInstance.get<CategoriesResponse>(
        '/products/get-categories',
      );

      return res.data?.categories ?? [];
    },
    staleTime: 1000 * 60 * 10,
  });

  // Keep search fields synchronized with the current URL
  useEffect(() => {
    setValue(searchParams.get('q') ?? '');
    setSelectedCategory(searchParams.get('category') ?? '');
  }, [searchParams]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const params = new URLSearchParams();
    const searchValue = value.trim();

    if (searchValue) {
      params.set('q', searchValue);
    }

    if (selectedCategory) {
      params.set('category', selectedCategory);
    }

    const queryString = params.toString();

    router.push(queryString ? `/products?${queryString}` : '/products');
  };

  if (mobile) {
    return (
      <form
        role="search"
        onSubmit={handleSearch}
        className="flex h-11 w-full items-center overflow-hidden rounded-xl border border-white/20 bg-white shadow-sm transition focus-within:ring-2 focus-within:ring-white/40"
      >
        <Search className="ml-3 h-5 w-5 shrink-0 text-gray-400" />

        <input
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Search products, brands..."
          aria-label="Search products"
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-primary-text outline-none placeholder:text-gray-400"
        />

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          disabled={isLoading}
          aria-label="Select category"
          className="h-full max-w-24 cursor-pointer border-l border-border bg-white px-2 text-xs text-secondary-text outline-none disabled:opacity-50"
        >
          <option value="">All</option>

          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        <button
          type="submit"
          aria-label="Search"
          className="flex h-full w-12 shrink-0 cursor-pointer items-center justify-center bg-primary text-white transition hover:opacity-90"
        >
          <Search className="h-5 w-5" />
        </button>
      </form>
    );
  }

  return (
    <form
      role="search"
      onSubmit={handleSearch}
      className="group hidden h-12 w-full max-w-xl flex-1 items-center overflow-hidden rounded-full border border-[#e5e5e5] bg-[#fffaf6] shadow-sm transition-all duration-200 hover:border-[#d1d1d1] focus-within:border-[#e37937] focus-within:ring-2 focus-within:ring-[#e37937]/15 lg:flex"
    >
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search products, brands..."
        aria-label="Search products"
        className="h-full min-w-0 flex-1 bg-transparent px-5 text-sm text-[#1d1d1d] outline-none placeholder:text-[#9a9a9a]"
      />

      <div className="relative flex h-full shrink-0 items-center">
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          disabled={isLoading}
          aria-label="Select category"
          className="h-full max-w-40 cursor-pointer appearance-none bg-transparent py-0 pl-4 pr-9 text-sm font-medium text-[#666666] outline-none transition-colors hover:text-[#e37937] disabled:opacity-50"
        >
          <option value="">All Categories</option>

          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-[#666666]" />
      </div>

      <span
        aria-hidden="true"
        className="h-6 w-px shrink-0 bg-[#e5e5e5]"
      />

      <button
        type="submit"
        aria-label="Search products"
        className="flex h-full w-14 shrink-0 cursor-pointer items-center justify-center bg-[#e37937] text-white transition-colors duration-200 hover:bg-[#cf682b] active:bg-[#b85b25]"
      >
        <Search className="h-5 w-5" />
      </button>
    </form>
  );
}
