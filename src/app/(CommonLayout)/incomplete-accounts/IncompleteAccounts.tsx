/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import CustomPagination from "@/components/cui/CustomPagination";
import GeneralStateCard from "@/components/cui/GeneralStateCard";
import TableHeader from "@/components/cui/TableHeader";
import CustomTable from "@/components/table/CustomTable";
import {
  useBulkDeleteUsersMutation,
  useDeleteUserMutation,
  useGetIncompleteUsersQuery,
  useGetIncompleteUsersAnalyticsQuery,
  useUpdateStatusMutation,
  useUpdateUserStatusMutation,
} from "@/features/userManagement/userApi";
import { useHeaders } from "@/hooks/useHeaders";
import { getUsersColumns } from "@/tableColumns/usersColumns";
import { TUserManagement } from "@/types/columnTypes";
import { Check, ChevronsUpDown, Filter, RotateCcw, Search, Trash2, X, AlertTriangle, Loader2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import UserVerificationModal from "../user-management/UserVerificationModal";
import AssignTeamsModal from "../user-management/AssignTeamsModal";
import DeleteConfirmationModal from "../user-management/DeleteConfirmationModal";
import UserEditProfileModal from "../user-management/UserEditProfileModal";

const IncompleteAccounts = () => {
  const { setHeaders } = useHeaders();
  const searchParams = useSearchParams();
  const page = searchParams.get("userPage") || "1";

  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [statusPopoverOpen, setStatusPopoverOpen] = useState<boolean>(false);

  const [selectedUser, setSelectedUser] = useState<TUserManagement | null>(null);
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState<boolean>(false);

  const [assignTargetUser, setAssignTargetUser] = useState<TUserManagement | null>(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState<boolean>(false);

  const [deleteTargetUser, setDeleteTargetUser] = useState<TUserManagement | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [isDeletingUser, setIsDeletingUser] = useState<boolean>(false);

  const [editTargetUser, setEditTargetUser] = useState<TUserManagement | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteMode, setBulkDeleteMode] = useState<"SELECTED" | "ALL" | null>(null);
  const [isBulkDeleting, setIsBulkDeleting] = useState<boolean>(false);

  const { data: incompleteData, isLoading } = useGetIncompleteUsersQuery({
    pageNumber: page,
    searchValue: searchTerm,
    status: statusFilter,
  });

  // Dedicated backend analytics query for complete incomplete users breakdown
  const { data: analyticsRes } = useGetIncompleteUsersAnalyticsQuery({});
  const analytics = analyticsRes?.data || {};

  const [toggleStatus] = useUpdateStatusMutation();
  const [updateUserStatus, { isLoading: isUpdatingUserStatus }] = useUpdateUserStatusMutation();
  const [deleteUser] = useDeleteUserMutation();
  const [bulkDeleteUsers] = useBulkDeleteUsersMutation();

  useEffect(() => {
    setHeaders({
      title: "Incomplete & Abandoned Accounts",
      des: "Review accounts with unverified emails, rejected applications, or incomplete registration setups.",
    });
  }, [setHeaders]);

  // Keep selected user details in sync when list refetches
  useEffect(() => {
    if (selectedUser) {
      const list = Array.isArray(incompleteData?.data)
        ? incompleteData.data
        : incompleteData?.data?.result || [];
      const updated = list.find(
        (u: any) => (u._id || u.id) === ((selectedUser as any)._id || (selectedUser as any).id)
      );
      if (updated) {
        setSelectedUser(updated);
      }
    }
  }, [incompleteData, selectedUser]);

  const handleToggleStatus = async (id: string) => {
    try {
      await toggleStatus({ id }).unwrap();
      toast.success("User verification status updated");
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to update verification status");
    }
  };

  const handleUpdateUserStatus = async (
    id: string,
    status: "APPROVED" | "REJECTED",
    rejectionReason?: string
  ) => {
    try {
      await updateUserStatus({ id, data: { status, rejectionReason } }).unwrap();
      toast.success(`User status updated to ${status}`);
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to update user status");
    }
  };

  const handleViewUser = (user: TUserManagement) => {
    setSelectedUser(user);
    setIsVerificationModalOpen(true);
  };

  const handleAssignTeams = (user: TUserManagement) => {
    setAssignTargetUser(user);
    setIsAssignModalOpen(true);
  };

  const handleApproveVerification = async (id: string) => {
    await handleUpdateUserStatus(id, "APPROVED");
  };

  const handleRejectVerification = async (id: string, rejectionReason?: string) => {
    await handleUpdateUserStatus(id, "REJECTED", rejectionReason);
  };

  const rawList = incompleteData?.data || [];

  // Count breakdowns directly from dedicated backend analytics API
  const totalIncomplete =
    analytics.totalIncomplete ?? (incompleteData?.pagination?.total || rawList.length);
  const unverifiedCount = analytics.unverifiedCount ?? 0;
  const verifiedCount = analytics.verifiedCount ?? 0;
  const rejectedCount = analytics.rejectedCount ?? 0;
  const pendingCount = analytics.pendingCount ?? 0;

  // Table data is directly fetched and filtered server-side via API query params
  const displayTableData = rawList;

  useEffect(() => {
    setSelectedIds([]);
  }, [page, searchTerm, statusFilter]);

  const visibleRowIds = useMemo(
    () =>
      displayTableData
        .map((u: any) => String(u._id || u.id || ""))
        .filter(Boolean),
    [displayTableData]
  );

  const allVisibleSelected =
    visibleRowIds.length > 0 &&
    visibleRowIds.every((id: string) => selectedIds.includes(id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleRowIds);
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirmBulkDelete = async () => {
    try {
      setIsBulkDeleting(true);
      const payload =
        bulkDeleteMode === "ALL"
          ? {
              deleteAllIncomplete: true,
              status: statusFilter,
              searchTerm,
            }
          : { ids: selectedIds };

      const res = await bulkDeleteUsers(payload).unwrap();
      toast.success(
        res?.message ||
          `${res?.data?.deletedCount || 0} account(s) deleted successfully!`
      );
      setSelectedIds([]);
      setBulkDeleteMode(null);
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to delete selected accounts");
    } finally {
      setIsBulkDeleting(false);
    }
  };

  const handleDeleteUserClick = (id: string) => {
    const target = rawList.find((u: any) => u._id === id);
    if (target) {
      setDeleteTargetUser(target);
    } else {
      setDeleteTargetUser({ _id: id } as any);
    }
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDeleteUser = async (id: string) => {
    try {
      setIsDeletingUser(true);
      await deleteUser({ id }).unwrap();
      toast.success("Account deleted successfully! Email is now free to register again.");
      setIsDeleteModalOpen(false);
      setDeleteTargetUser(null);
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to delete user");
    } finally {
      setIsDeletingUser(false);
    }
  };

  const handleEditProfile = (user: TUserManagement) => {
    setEditTargetUser(user);
    setIsEditModalOpen(true);
  };

  const items = [
    {
      title: "Total Incomplete Accounts",
      value: totalIncomplete,
      description: "Accounts requiring cleanup or completion",
      id: "inc1",
    },
    {
      title: "Unverified Email Signups",
      value: unverifiedCount,
      description: "Signups without OTP verification",
      id: "inc2",
    },
    {
      title: "Rejected Applications",
      value: rejectedCount,
      description: "Profiles rejected by platform admin",
      id: "inc3",
    },
    {
      title: "Actionable Accounts",
      value: totalIncomplete,
      description: "Safe to delete to allow clean re-registration",
      id: "inc4",
    },
  ];

  const tableHeaderPayload = {
    title: "Incomplete / Abandoned & Rejected Accounts",
    des: "Delete abandoned signups or rejected registrations so parents/users can re-register cleanly.",
    url: "#",
  };

  const baseColumns = getUsersColumns(
    handleToggleStatus,
    handleUpdateUserStatus,
    handleDeleteUserClick,
    handleViewUser,
    handleAssignTeams,
    "INCOMPLETE",
    handleEditProfile
  );

  const columns = useMemo(
    () => [
      {
        id: "select",
        header: () => (
          <div className="flex items-center justify-center">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={toggleSelectAllVisible}
              aria-label="Select all visible accounts"
              className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
            />
          </div>
        ),
        cell: ({ row }: any) => {
          const id = String(row.original._id || row.original.id || "");
          const isChecked = selectedIds.includes(id);
          return (
            <div
              className="flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <input
                type="checkbox"
                checked={isChecked}
                onChange={() => toggleSelectRow(id)}
                aria-label={`Select account ${id}`}
                className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
              />
            </div>
          );
        },
      },
      ...baseColumns,
    ],
    [baseColumns, allVisibleSelected, selectedIds]
  );

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6 pb-16">
      <GeneralStateCard items={items} className="grid-cols-4" />

      <div className="bg-white rounded-md py-4 flex flex-col space-y-4 shadow-sm border border-gray-100">
        {/* Table Header */}
        <div className="px-6">
          <TableHeader payload={tableHeaderPayload} />
        </div>

        {/* Status Filter Tabs & Controls Toolbar */}
        <div className="px-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4 pt-2 pb-2 border-y border-gray-100 bg-slate-50/50">
          {/* Status Quick Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "ALL", label: "All Accounts", count: totalIncomplete },
              { id: "UNVERIFIED", label: "Unverified Email", count: unverifiedCount },
              { id: "REJECTED", label: "Rejected", count: rejectedCount },
              { id: "PENDING", label: "Pending Approval", count: pendingCount },
              { id: "VERIFIED", label: "Verified", count: verifiedCount },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  statusFilter === tab.id
                    ? "bg-slate-900 text-white shadow-xs font-bold"
                    : "bg-white text-slate-600 hover:text-slate-900 border border-gray-200 hover:border-gray-300"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    statusFilter === tab.id
                      ? "bg-white/20 text-white font-bold"
                      : "bg-slate-100 text-slate-600 font-semibold"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
            {/* Custom Styled Status Filter Popover */}
            {(() => {
              const statusOptions = [
                {
                  value: "ALL",
                  label: "All Statuses",
                  count: totalIncomplete,
                  dotColor: "bg-slate-400",
                },
                {
                  value: "UNVERIFIED",
                  label: "Unverified Email",
                  count: unverifiedCount,
                  dotColor: "bg-amber-500",
                },
                {
                  value: "REJECTED",
                  label: "Rejected Status",
                  count: rejectedCount,
                  dotColor: "bg-rose-500",
                },
                {
                  value: "PENDING",
                  label: "Pending Approval",
                  count: pendingCount,
                  dotColor: "bg-blue-500",
                },
                {
                  value: "VERIFIED",
                  label: "Verified Email",
                  count: verifiedCount,
                  dotColor: "bg-emerald-500",
                },
              ];
              const selectedOpt =
                statusOptions.find((o) => o.value === statusFilter) || statusOptions[0];

              return (
                <Popover open={statusPopoverOpen} onOpenChange={setStatusPopoverOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="h-9 px-3.5 bg-white border border-gray-200 hover:border-slate-300 rounded-lg text-xs font-semibold text-slate-700 flex items-center justify-between gap-2.5 shadow-2xs hover:bg-slate-50 transition-all cursor-pointer min-w-[170px]"
                    >
                      <div className="flex items-center gap-2">
                        <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <div className={`w-2 h-2 rounded-full ${selectedOpt.dotColor}`} />
                        <span className="truncate">{selectedOpt.label}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 text-slate-400">
                        <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full">
                          {selectedOpt.count}
                        </span>
                        <ChevronsUpDown className="w-3.5 h-3.5" />
                      </div>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="start"
                    className="w-56 p-1.5 bg-white border border-gray-200 shadow-xl rounded-xl z-50"
                  >
                    <div className="px-2.5 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Filter by Status
                    </div>
                    {statusOptions.map((opt) => {
                      const isSelected = statusFilter === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setStatusFilter(opt.value);
                            setStatusPopoverOpen(false);
                          }}
                          className={`w-full px-2.5 py-2 text-xs rounded-lg flex items-center justify-between transition-all cursor-pointer text-left ${
                            isSelected
                              ? "bg-slate-900 text-white font-bold shadow-xs"
                              : "text-slate-700 hover:bg-slate-100 hover:text-slate-900 font-medium"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-2 h-2 rounded-full ${isSelected ? "bg-white" : opt.dotColor}`}
                            />
                            <span>{opt.label}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                                isSelected
                                  ? "bg-white/20 text-white"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {opt.count}
                            </span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                          </div>
                        </button>
                      );
                    })}
                  </PopoverContent>
                </Popover>
              );
            })()}

            {/* Search Bar */}
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 size-4" />
              <input
                type="text"
                placeholder="Search by name, email, role or reason..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-8 py-2 text-xs border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-blue-500 transition-colors"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>

            {/* Reset Filters Button */}
            {(statusFilter !== "ALL" || searchTerm !== "") && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("ALL");
                  setSearchTerm("");
                }}
                className="px-3 py-2 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer flex items-center gap-1 shrink-0"
              >
                <RotateCcw className="size-3.5" />
                Reset
              </button>
            )}

            {/* Select All Toggle Button */}
            {visibleRowIds.length > 0 && (
              <button
                type="button"
                onClick={toggleSelectAllVisible}
                className="px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                <Check className="size-3.5" />
                {allVisibleSelected ? "Unselect All" : "Select All"}
              </button>
            )}

            {/* Delete Selected Button */}
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setBulkDeleteMode("SELECTED")}
                className="px-3 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                <Trash2 className="size-3.5" />
                Delete Selected ({selectedIds.length})
              </button>
            )}

            {/* Delete All Matching Button */}
            {totalIncomplete > 0 && (
              <button
                type="button"
                onClick={() => setBulkDeleteMode("ALL")}
                className="px-3 py-2 text-xs font-semibold text-rose-700 hover:text-white bg-rose-50 hover:bg-rose-600 border border-rose-200 hover:border-rose-600 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                <Trash2 className="size-3.5" />
                Delete All
              </button>
            )}
          </div>
        </div>

        {/* Table Section */}
        <div className="px-6">
          <CustomTable columns={columns} data={displayTableData} isLoading={isLoading} />
        </div>

        {/* Pagination Section */}
        <div className="px-6 pt-4 flex justify-between items-center border-t border-gray-100">
          <p className="text-xs text-gray-500 font-medium">
            Showing <span className="font-semibold text-gray-900">{displayTableData.length}</span>{" "}
            entries
          </p>

          {incompleteData?.pagination && (
            <CustomPagination
              TOTAL_PAGES={
                (searchTerm.trim() !== "" || statusFilter !== "ALL") &&
                displayTableData.length < 10 &&
                Number(page) === 1
                  ? 1
                  : Math.max(
                      1,
                      incompleteData.pagination.totalPage ||
                        incompleteData.pagination.totalPages ||
                        1
                    )
              }
              qryName="userPage"
            />
          )}
        </div>
      </div>

      {/* Verification Modal */}
      {selectedUser && (
        <UserVerificationModal
          user={selectedUser}
          isOpen={isVerificationModalOpen}
          onClose={() => {
            setIsVerificationModalOpen(false);
            setSelectedUser(null);
          }}
          onApprove={handleApproveVerification}
          onReject={handleRejectVerification}
          isUpdating={isUpdatingUserStatus}
        />
      )}

      {/* Assign Teams Modal */}
      {assignTargetUser && (
        <AssignTeamsModal
          user={assignTargetUser}
          isOpen={isAssignModalOpen}
          onClose={() => {
            setIsAssignModalOpen(false);
            setAssignTargetUser(null);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        user={deleteTargetUser}
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setDeleteTargetUser(null);
        }}
        onConfirm={handleConfirmDeleteUser}
        isDeleting={isDeletingUser}
      />

      {/* Edit Profile Modal */}
      {editTargetUser && (
        <UserEditProfileModal
          user={editTargetUser}
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditTargetUser(null);
          }}
        />
      )}

      {/* Bulk Delete Confirmation Modal */}
      {bulkDeleteMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  {bulkDeleteMode === "ALL"
                    ? "Delete All Matching Incomplete Accounts?"
                    : `Delete ${selectedIds.length} Selected Account(s)?`}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {bulkDeleteMode === "ALL"
                    ? "This will permanently delete all incomplete/rejected accounts matching your current filter. Their emails will become free to register again. This action cannot be undone."
                    : "This will permanently delete the selected accounts. Their emails will become free to register again. This action cannot be undone."}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isBulkDeleting}
                onClick={() => setBulkDeleteMode(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isBulkDeleting}
                onClick={handleConfirmBulkDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {isBulkDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {isBulkDeleting
                    ? "Deleting..."
                    : bulkDeleteMode === "ALL"
                      ? "Yes, Delete All"
                      : "Yes, Delete Selected"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default IncompleteAccounts;
