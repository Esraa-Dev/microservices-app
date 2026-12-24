
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  useTable,
  createColumnHelper,
  tableFeatures,
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  createFilteredRowModel,
  createSortedRowModel,
  createPaginatedRowModel,
  filterFn_includesString,
  sortFn_alphanumeric,
  sortFn_text,  
} from "@tanstack/react-table";
    
import {
  ResponsiveContainer,
  Tooltip,
  Legend,
  CartesianGrid,
  XAxis,
  YAxis,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import {
  ComposableMap,
  Geographies,
  Geography,
} from "react-simple-maps";

import {
  DollarSign,
  ShoppingBag,
  Users,
  Store,
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Eye,
  TrendingUp,
  Monitor,
  Smartphone,
  Tablet,
} from "lucide-react";

// --------------------------------------------------
// Types
// --------------------------------------------------

interface Order {
  id: string;
  customer: string;
  status: "paid" | "pending" | "failed";
  total: number;
  createdAt: string;
}

// --------------------------------------------------
// Static Data
// --------------------------------------------------

const salesData = [
  { month: "July", count: 31 },
  { month: "August", count: 40 },
  { month: "September", count: 28 },
  { month: "October", count: 51 },
  { month: "November", count: 42 },
  { month: "December", count: 109 },
];

const deviceData = [
  { name: "Mobile", value: 55 },
  { name: "Desktop", value: 25 },
  { name: "Tablet", value: 20 },
];

const deviceColors = ["#e37937", "#2563eb", "#10b981"];

const distributionData = [
  { name: "Users", value: 75 },
  { name: "Sellers", value: 25 },
];

const distributionColors = ["#e37937", "#2563eb"];

const orders: Order[] = [
  {
    id: "ORD-2026-001",
    customer: "Ahmed Mohamed",
    status: "paid",
    total: 450,
    createdAt: "2026-12-01",
  },
  {
    id: "ORD-2026-002",
    customer: "Sara Ali",
    status: "pending",
    total: 280,
    createdAt: "2026-12-02",
  },
  {
    id: "ORD-2026-003",
    customer: "Omar Hassan",
    status: "failed",
    total: 120,
    createdAt: "2026-12-03",
  },
  {
    id: "ORD-2026-004",
    customer: "Mona Ibrahim",
    status: "paid",
    total: 620,
    createdAt: "2026-12-04",
  },
  {
    id: "ORD-2026-005",
    customer: "Youssef Ali",
    status: "pending",
    total: 350,
    createdAt: "2026-12-05",
  },
];

const countryActivity: Record<string, string> = {
  Egypt: "#e37937",
  "Saudi Arabia": "#2563eb",
  "United States of America": "#10b981",
  "United Kingdom": "#2563eb",
  Germany: "#e37937",
  France: "#10b981",
  India: "#2563eb",
  "United Arab Emirates": "#e37937",
  Canada: "#10b981",
  Australia: "#2563eb",
};

const geoUrl =
  "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

// --------------------------------------------------
// React Table Configuration
// --------------------------------------------------

const ordersTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: {
    includesString: filterFn_includesString,
  },
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
  },
});

const columnHelper = createColumnHelper<
  typeof ordersTableFeatures,
  Order
>();

// --------------------------------------------------
// Reusable Components
// --------------------------------------------------

const SummaryCard = ({
  title,
  value,
  percentage,
  icon,
}: {
  title: string;
  value: string;
  percentage: string;
  icon: React.ReactNode;
}) => {
  return (
    <div className="rounded-xl border border-border bg-background p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-secondary-text">{title}</p>

        <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </div>
      </div>

      <h3 className="mt-4 text-2xl font-bold text-primary-text">
        {value}
      </h3>

      <div className="mt-2 flex items-center gap-1 text-xs text-green-600">
        <TrendingUp size={14} />
        <span>{percentage} from last month</span>
      </div>
    </div>
  );
};

// --------------------------------------------------
// Dashboard Page
// --------------------------------------------------

export default function DashboardPage() {
  const router = useRouter();

  const [globalFilter, setGlobalFilter] = useState("");

  // Order Table Columns
  const orderColumns = columnHelper.columns([
    columnHelper.accessor("id", {
      header: "Order ID",
      cell: (info) => (
        <span className="font-semibold text-primary-text">
          #{info.getValue().slice(-6).toUpperCase()}
        </span>
      ),
    }),

    columnHelper.accessor("customer", {
      header: "Customer",
      cell: (info) => (
        <span className="font-medium text-primary-text">
          {info.getValue()}
        </span>
      ),
    }),

    columnHelper.accessor("total", {
      header: "Amount",
      cell: (info) => (
        <span className="font-semibold text-primary-text">
          ${Number(info.getValue()).toFixed(2)}
        </span>
      ),
    }),

    columnHelper.accessor("status", {
      header: "Status",
      cell: (info) => {
        const status = info.getValue();

        const statusColors = {
          paid: "bg-green-50 text-green-600 border-green-200",
          pending: "bg-yellow-50 text-yellow-600 border-yellow-200",
          failed: "bg-red-50 text-red-600 border-red-200",
        };

        return (
          <span
            className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium capitalize ${
              statusColors[status]
            }`}
          >
            {status}
          </span>
        );
      },
    }),

    columnHelper.accessor("createdAt", {
      header: "Date",
      cell: (info) => (
        <span className="text-sm text-secondary-text">
          {new Date(info.getValue()).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </span>
      ),
    }),

    columnHelper.display({
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() =>
            router.push(
              `/dashboard/orders/${encodeURIComponent(row.original.id)}`
            )
          }
          aria-label={`View order ${row.original.id}`}
          className="flex size-9 items-center justify-center rounded-lg border border-border text-secondary-text transition-colors hover:border-primary hover:bg-primary/5 hover:text-primary"
        >
          <Eye size={17} />
        </button>
      ),
    }),
  ]);

  // Create Table
  const table = useTable({
    features: ordersTableFeatures,
    columns: orderColumns,
    data: orders,
    getRowId: (row) => row.id,
    state: {
      globalFilter,
    },
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: "includesString",
    initialState: {
      pagination: {
        pageIndex: 0,
        pageSize: 5,
      },
    },
  });

  return (
    <main className="min-h-screen w-full space-y-7 bg-surface p-4 md:p-6 lg:p-8">

      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-primary-text">
          Dashboard
        </h1>

        <p className="mt-1 text-sm text-secondary-text">
          Welcome back! Here is what's happening with your store.
        </p>
      </div>

      {/* Revenue Summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <SummaryCard
          title="Total Revenue"
          value="$24,500"
          percentage="+12.5%"
          icon={<DollarSign size={20} />}
        />

        <SummaryCard
          title="Total Orders"
          value="1,250"
          percentage="+8.2%"
          icon={<ShoppingBag size={20} />}
        />

        <SummaryCard
          title="Total Users"
          value="8,450"
          percentage="+15.3%"
          icon={<Users size={20} />}
        />

        <SummaryCard
          title="Total Sellers"
          value="320"
          percentage="+5.4%"
          icon={<Store size={20} />}
        />

      </section>

      {/* Sales Performance + Device Usage */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">

        {/* Sales Chart */}
        <div className="rounded-xl border border-border bg-background p-5 xl:col-span-2">

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-primary-text">
                Sales Performance
              </h2>

              <p className="mt-1 text-sm text-secondary-text">
                Last six months performance
              </p>
            </div>

            <span className="rounded-lg bg-primary/10 px-3 py-2 text-xs font-medium text-primary">
              Last 6 Months
            </span>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={salesData}
                margin={{
                  top: 10,
                  right: 10,
                  left: -15,
                  bottom: 0,
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e5e7eb"
                />

                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#9a9a9a", fontSize: 12 }}
                />

                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#9a9a9a", fontSize: 12 }}
                />

                <Tooltip
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    border: "1px solid #e5e7eb",
                    borderRadius: "10px",
                  }}
                  cursor={{ fill: "#e3793710" }}
                />

                <Bar
                  dataKey="count"
                  name="Sales"
                  fill="#e37937"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={42}
                  activeBar={{
                    fill: "#c45e24",
                  }}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Device Usage */}
        <div className="rounded-xl border border-border bg-background p-5">

          <div className="mb-3">
            <h2 className="text-lg font-semibold text-primary-text">
              Device Usage
            </h2>

            <p className="mt-1 text-sm text-secondary-text">
              How users access your platform
            </p>
          </div>

          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={deviceData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                  strokeWidth={0}
                  animationBegin={0}
                  animationDuration={1000}
                >
                  {deviceData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={deviceColors[index % deviceColors.length]}
                    />
                  ))}
                </Pie>

                <Tooltip
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    border: "1px solid #e5e7eb",
                    borderRadius: "10px",
                  }}
                  formatter={(value) => [`${value}%`, "Usage"]}
                />

                <Legend
                  layout="horizontal"
                  verticalAlign="bottom"
                  align="center"
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => (
                    <span className="text-xs text-secondary-text">
                      {value}
                    </span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-secondary-text">
                <Smartphone size={16} />
                Mobile
              </div>
              <span className="font-semibold text-primary-text">55%</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-secondary-text">
                <Monitor size={16} />
                Desktop
              </div>
              <span className="font-semibold text-primary-text">25%</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-secondary-text">
                <Tablet size={16} />
                Tablet
              </div>
              <span className="font-semibold text-primary-text">20%</span>
            </div>
          </div>
        </div>
      </section>

      {/* Distribution + Geographical Map */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">

        {/* User and Seller Distribution */}
        <div className="rounded-xl border border-border bg-background p-5">

          <div className="mb-4">
            <h2 className="text-lg font-semibold text-primary-text">
              User & Seller Distribution
            </h2>

            <p className="mt-1 text-sm text-secondary-text">
              Visual breakdown of users and seller activity
            </p>
          </div>

          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">

            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distributionData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                    strokeWidth={0}
                  >
                    {distributionData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={
                          distributionColors[
                            index % distributionColors.length
                          ]
                        }
                      />
                    ))}
                  </Pie>

                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#ffffff",
                      border: "1px solid #e5e7eb",
                      borderRadius: "10px",
                    }}
                    formatter={(value) => [`${value}%`, "Distribution"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="flex flex-col gap-6">
              {distributionData.map((item, index) => (
                <div key={item.name}>
                  <div className="flex items-center gap-2">
                    <span
                      className="size-3 rounded-full"
                      style={{
                        backgroundColor: distributionColors[index],
                      }}
                    />

                    <span className="text-sm text-secondary-text">
                      {item.name}
                    </span>
                  </div>

                  <p className="mt-1 text-2xl font-bold text-primary-text">
                    {item.value}%
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Geographical Map */}
        <div className="rounded-xl border border-border bg-background p-5">

          <div className="mb-4">
            <h2 className="text-lg font-semibold text-primary-text">
              Geographical Distribution
            </h2>

            <p className="mt-1 text-sm text-secondary-text">
              User activity across different countries
            </p>
          </div>

          <div className="w-full overflow-hidden">
            <ComposableMap
              projectionConfig={{
                scale: 145,
              }}
              width={800}
              height={400}
              style={{
                width: "100%",
                height: "auto",
              }}
            >
              <Geographies geography={geoUrl}>
                {({ geographies }) =>
                  geographies.map((geo) => {
                    const countryName = geo.properties?.name;
                    const countryColor =
                      countryActivity[countryName] || "#e8edf2";

                    return (
                      <Geography
                        key={geo.rsmKey}
                        geography={geo}
                        fill={countryColor}
                        stroke="#ffffff"
                        strokeWidth={0.7}
                        
                      />
                    );
                  })
                }
              </Geographies>
            </ComposableMap>
          </div>

          <div className="mt-3 flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <span className="size-3 rounded-sm bg-[#e37937]" />
              <span className="text-xs text-secondary-text">
                High Activity
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="size-3 rounded-sm bg-[#2563eb]" />
              <span className="text-xs text-secondary-text">
                Medium Activity
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="size-3 rounded-sm bg-[#10b981]" />
              <span className="text-xs text-secondary-text">
                Active
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Orders */}
      <section className="w-full space-y-5">

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-primary-text">
              Recent Orders
            </h2>

            <p className="mt-1 text-sm text-secondary-text">
              Latest orders from your customers
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push("/dashboard/orders")}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-primary-text transition-colors hover:border-primary hover:text-primary"
          >
            View All Orders
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full max-w-sm">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-text"
          />

          <input
            type="search"
            value={globalFilter}
            onChange={(event) => setGlobalFilter(event.target.value)}
            placeholder="Search orders..."
            aria-label="Search orders"
            className="w-full rounded-lg border border-border bg-background py-3 pl-10 pr-4 text-sm text-primary-text outline-none placeholder:text-muted-text focus:border-primary"
          />
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-xl border border-border bg-background">

          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">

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
                      colSpan={orderColumns.length}
                      className="px-5 py-16 text-center"
                    >
                      <p className="font-medium text-primary-text">
                        No matching orders found
                      </p>

                      <p className="mt-1 text-sm text-secondary-text">
                        Try a different search term.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border px-5 py-4">

            <p className="text-sm text-secondary-text">
              Page{" "}
              <span className="font-medium text-primary-text">
                {table.state.pagination.pageIndex + 1}
              </span>{" "}
              of{" "}
              <span className="font-medium text-primary-text">
                {Math.max(table.getPageCount(), 1)}
              </span>
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                aria-label="Previous page"
                className="flex size-9 items-center justify-center rounded-lg border border-border text-primary-text hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                type="button"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                aria-label="Next page"
                className="flex size-9 items-center justify-center rounded-lg border border-border text-primary-text hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
