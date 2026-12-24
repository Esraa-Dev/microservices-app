
"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { Plus, X, ShieldCheck } from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";

type UserRole = "user" | "seller" | "admin";

interface Admin {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

interface AdminsResponse {
  success: boolean;
  admins: Admin[];
}

interface UpdateRoleResponse {
  success: boolean;
  updatedUser: Admin;
  message?: string;
}

interface ApiError {
  message?: string;
}

export default function ManagementPage() {
  const queryClient = useQueryClient();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("admin");
  const [serverError, setServerError] = useState("");

  // Get All Admins
  const { data, isLoading, isError } = useQuery({
    queryKey: ["all-admins"],
    queryFn: async () => {
      const response = await axiosInstance.get<AdminsResponse>(
        "/admin/get-all-admins"
      );

      return response.data;
    },
  });

  const admins = data?.admins ?? [];

  // Update User Role
  const { mutate: addAdmin, isPending } = useMutation({
    mutationFn: async () => {
      const response = await axiosInstance.patch<UpdateRoleResponse>(
        "/admin/update-user-role",
        {
          email,
          role,
        }
      );

      return response.data;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["all-admins"],
      });

      handleCancel();
    },

    onError: (error: AxiosError<ApiError>) => {
      setServerError(
        error.response?.data?.message || "Something went wrong"
      );
    },
  });

  // Cancel Form
  const handleCancel = () => {
    setEmail("");
    setRole("admin");
    setServerError("");
    setIsModalOpen(false);
  };

  // Submit Form
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError("");

    if (!email.trim()) {
      setServerError("Email is required");
      return;
    }

    addAdmin();
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-primary-text">
            Team Management
          </h1>

          <p className="mt-1 text-sm text-secondary-text">
            Manage your team members and their roles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:opacity-90"
        >
          <Plus size={18} />
          Add Admin
        </button>
      </div>

      {/* Admins Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-background">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-border bg-surface">
              <tr>
                <th className="px-5 py-4 font-semibold text-primary-text">
                  Name
                </th>

                <th className="px-5 py-4 font-semibold text-primary-text">
                  Email
                </th>

                <th className="px-5 py-4 font-semibold text-primary-text">
                  Role
                </th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-5 py-10 text-center text-secondary-text"
                  >
                    Loading team members...
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-5 py-10 text-center text-red-500"
                  >
                    Failed to load team members.
                  </td>
                </tr>
              ) : admins.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-5 py-10 text-center text-secondary-text"
                  >
                    No team members found.
                  </td>
                </tr>
              ) : (
                admins.map((admin) => (
                  <tr
                    key={admin.id}
                    className="border-b border-border last:border-0 hover:bg-surface/60"
                  >
                    <td className="px-5 py-4 font-medium text-primary-text">
                      {admin.name}
                    </td>

                    <td className="px-5 py-4 text-secondary-text">
                      {admin.email}
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                        <ShieldCheck size={14} />
                        {admin.role}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Admin Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-xl bg-background p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-primary-text">
                  Add Admin
                </h2>

                <p className="mt-1 text-sm text-secondary-text">
                  Assign a role to an existing user.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCancel}
                className="text-muted-text hover:text-primary-text"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email */}
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-2 block text-sm font-medium text-primary-text"
                >
                  Email
                </label>

                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter user email"
                  required
                  className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-primary-text outline-none focus:border-primary"
                />
              </div>

              {/* Role */}
              <div>
                <label
                  htmlFor="admin-role"
                  className="mb-2 block text-sm font-medium text-primary-text"
                >
                  Role
                </label>

                <select
                  id="admin-role"
                  value={role}
                  onChange={(event) =>
                    setRole(event.target.value as UserRole)
                  }
                  className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-primary-text outline-none focus:border-primary"
                >
                  <option value="admin">Admin</option>
                  <option value="seller">Seller</option>
                  <option value="user">User</option>
                </select>
              </div>

              {/* Server Error */}
              {serverError && (
                <p className="text-sm text-red-500">
                  {serverError}
                </p>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={isPending}
                  className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-primary-text hover:bg-surface disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isPending ? "Adding..." : "Add Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
