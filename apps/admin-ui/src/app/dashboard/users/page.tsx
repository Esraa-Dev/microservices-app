"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  useTable,
  createColumnHelper,
  tableFeatures,
  rowSortingFeature,
  createSortedRowModel,
  sortFn_alphanumeric,
  sortFn_text,
} from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Ban,
  X,
} from "lucide-react";

import axiosInstance from "@/utils/axiosInstance";

// Types
interface User {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin" | "seller";
  createdAt: string;
}

interface UsersResponse {
  success: boolean;
  data: User[];
  meta: {
    totalUsers: number;
    currentPage: number;
    totalPages: number;
  };
}

// Table Features
const usersTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
  },
});

const columnHelper = createColumnHelper<
  typeof usersTableFeatures,
  User
>();

export default function UsersPage() {
  const [page, setPage] = useState(1);
  const limit = 10;

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isBanModalOpen, setIsBanModalOpen] = useState(false);

  // Fetch Users
  const fetchUsers = async (): Promise<UsersResponse> => {
    const response = await axiosInstance.get<UsersResponse>(
      "/admin/get-all-users",
      {
        params: {
          page,
          limit,
        },
      }
    );

    return response.data;
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ["all-users", page, limit],
    queryFn: fetchUsers,
    placeholderData: (previousData) => previousData,
    staleTime: 1000 * 60 * 2,
  });

  const users = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;
  const totalUsers = data?.meta.totalUsers ?? 0;

  // Ban Modal
  const openBanModal = useCallback((user: User) => {
    setSelectedUser(user);
    setIsBanModalOpen(true);
  }, []);

  const closeBanModal = () => {
    setIsBanModalOpen(false);
    setSelectedUser(null);
  };

  const handleConfirmBan = () => {
    // Ban API will be connected later.
    closeBanModal();
  };

  // Table Columns
  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("name", {
          header: "Name",
          sortFn: "text",
          cell: (info) => (
            <span className="font-medium text-primary-text">
              {info.getValue()}
            </span>
          ),
        }),

        columnHelper.accessor("email", {
          header: "Email",
          sortFn: "text",
          cell: (info) => (
            <span className="text-secondary-text">
              {info.getValue()}
            </span>
          ),
        }),

        columnHelper.accessor("role", {
          header: "Role",
          sortFn: "alphanumeric",
          cell: (info) => {
            const role = info.getValue();

            return (
              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  role === "admin"
                    ? "bg-orange-100 text-orange-700"
                    : role === "seller"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-gray-100 text-gray-600"
                }`}
              >
                {role.charAt(0).toUpperCase() + role.slice(1)}
              </span>
            );
          },
        }),

        columnHelper.accessor("createdAt", {
          header: "Joined",
          sortFn: "alphanumeric",
          cell: (info) => {
            const date = new Date(info.getValue());

            return (
              <span className="text-secondary-text">
                {date.toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            );
          },
        }),

        columnHelper.display({
          id: "actions",
          header: "Actions",
          cell: (info) => (
            <button
              type="button"
              onClick={() => openBanModal(info.row.original)}
              title="Ban user"
              className="rounded-lg p-2 text-red-500 transition hover:bg-red-50"
            >
              <Ban size={18} />
            </button>
          ),
        }),
      ]),
    [openBanModal]
  );

  const table = useTable({
    features: usersTableFeatures,
    columns,
    data: users,
    getRowId: (row) => row.id,
  });

  return (
    <div className="w-full space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold text-primary-text">
          All Users
        </h1>

        <p className="mt-1 text-sm text-secondary-text">
          Manage all registered users.
        </p>
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-background">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead className="border-b border-border bg-surface">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className="px-5 py-4 font-semibold text-primary-text"
                    >
                      {header.isPlaceholder ? null : (
                        <button
                          type="button"
                          disabled={!header.column.getCanSort()}
                          onClick={header.column.getToggleSortingHandler()}
                          className="flex items-center gap-2"
                        >
                          {typeof header.column.columnDef.header ===
                          "function"
                            ? header.column.columnDef.header(
                                header.getContext()
                              )
                            : header.column.columnDef.header}

                          {header.column.getCanSort() && (
                            <>
                              {header.column.getIsSorted() === "asc" ? (
                                <ArrowUp size={14} />
                              ) : header.column.getIsSorted() === "desc" ? (
                                <ArrowDown size={14} />
                              ) : (
                                <ArrowUpDown
                                  size={14}
                                  className="text-muted-text"
                                />
                              )}
                            </>
                          )}
                        </button>
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-secondary-text"
                  >
                    Loading users...
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-red-500"
                  >
                    Failed to load users.
                  </td>
                </tr>
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-secondary-text"
                  >
                    No users found.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-border last:border-0 hover:bg-surface/60"
                  >
                    {row.getAllCells().map((cell) => (
                      <td key={cell.id} className="px-5 py-4">
                        {typeof cell.column.columnDef.cell === "function"
                          ? cell.column.columnDef.cell(cell.getContext())
                          : cell.column.columnDef.cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-secondary-text">
            Showing {users.length} of {totalUsers} users
            {" · "}
            Page {page} of {totalPages}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
              className="rounded-lg border border-border p-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border border-border p-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Ban Confirmation Modal */}
      {isBanModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-xl bg-background p-6 shadow-xl">
            <div className="mb-5 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-red-50 p-3 text-red-500">
                  <Ban size={22} />
                </div>

                <div>
                  <h2 className="text-lg font-semibold text-primary-text">
                    Confirm Ban
                  </h2>

                  <p className="mt-1 text-sm text-secondary-text">
                    This action can be reverted later.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeBanModal}
                className="text-muted-text hover:text-primary-text"
              >
                <X size={20} />
              </button>
            </div>

            <p className="text-sm leading-6 text-secondary-text">
              Are you sure you want to ban{" "}
              <span className="font-semibold text-primary-text">
                {selectedUser.name}
              </span>
              ?
            </p>

            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeBanModal}
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-primary-text hover:bg-surface"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmBan}
                className="rounded-lg bg-red-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-600"
              >
                Confirm Ban
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}