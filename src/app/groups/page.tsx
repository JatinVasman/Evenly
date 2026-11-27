"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCurrentUser } from "@/context/UserContext";
import { TopHeader } from "@/components/navigation/TopHeader";
import { GroupCard } from "@/components/groups/GroupCard";
import { CreateGroupModal } from "@/components/groups/CreateGroupModal";
import { FriendCard } from "@/components/friends/FriendCard";
import { AddFriendModal } from "@/components/friends/AddFriendModal";
import { InviteFriendModal } from "@/components/friends/InviteFriendModal";
import { SettleUpModal, SettleUpParticipant } from "@/components/settlement/SettleUpModal";
import { Plus, FolderKanban, Users, UserPlus, Share2, Search, Loader2 } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { Group, User } from "@/types";
import { useSWRQuery } from "@/lib/useSWRQuery";

interface GroupListItem {
  id: string;
  name: string;
  description?: string | null;
  createdById: string;
  role: string;
  membersCount: number;
  expensesCount: number;
  totalExpensesPaise: number;
  userNetPaise: number;
  updatedAt: string;
  members: Array<{
    userId: string;
    role: string;
    name: string;
    username: string;
    image?: string | null;
  }>;
}

interface GroupsApiResponse {
  groups?: GroupListItem[];
}

interface FriendItem {
  friendshipId: string;
  user: User;
  status: string;
  netBalancePaise: number;
}

interface FriendsApiResponse {
  friends?: FriendItem[];
}

function UnifiedGroupsAndFriendsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading: authLoading } = useCurrentUser();

  const [activeTab, setActiveTab] = useState<"groups" | "friends">(() => {
    return searchParams.get("tab") === "friends" ? "friends" : "groups";
  });

  // Groups state & data
  const {
    data: groupsData,
    isLoading: groupsLoading,
    isRevalidating: groupsRevalidating,
    refresh: loadGroups,
  } = useSWRQuery<GroupsApiResponse>(
    "/api/groups",
    async () => {
      const res = await fetch("/api/groups");
      if (!res.ok) throw new Error("Failed to fetch groups");
      return res.json();
    },
    { enabled: isAuthenticated, staleTimeMs: 30 * 1000 }
  );

  const groups = groupsData?.groups || [];
  const [isCreateGroupModalOpen, setIsCreateGroupModalOpen] = useState(false);

  // Friends state & data
  const {
    data: friendsData,
    isLoading: friendsLoading,
    isRevalidating: friendsRevalidating,
    refresh: loadFriends,
  } = useSWRQuery<FriendsApiResponse>(
    "/api/friends",
    async () => {
      const res = await fetch("/api/friends");
      if (!res.ok) throw new Error("Failed to fetch friends");
      return res.json();
    },
    { enabled: isAuthenticated, staleTimeMs: 30 * 1000 }
  );

  const friends = friendsData?.friends || [];
  const [friendFilter, setFriendFilter] = useState<"all" | "owed" | "owe">("all");
  const [friendSearch, setFriendSearch] = useState("");
  const [isAddFriendModalOpen, setIsAddFriendModalOpen] = useState(false);
  const [isInviteFriendModalOpen, setIsInviteFriendModalOpen] = useState(false);
  const [isSettleModalOpen, setIsSettleModalOpen] = useState(false);
  const [settleParticipant, setSettleParticipant] = useState<SettleUpParticipant | null>(null);
  const [settleNetPaise, setSettleNetPaise] = useState(0);

  const openSettleModal = (friendItem: FriendItem) => {
    setSettleParticipant({
      id: friendItem.user.id,
      name: friendItem.user.name,
      username: friendItem.user.username,
      image: friendItem.user.image,
    });
    setSettleNetPaise(friendItem.netBalancePaise);
    setIsSettleModalOpen(true);
  };

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [authLoading, isAuthenticated, router]);

  // Filter friends list
  const filteredFriends = friends.filter((f) => {
    const friend = f.user;
    const net = f.netBalancePaise;

    const matchesSearch =
      friend.name.toLowerCase().includes(friendSearch.toLowerCase()) ||
      friend.username.toLowerCase().includes(friendSearch.toLowerCase());

    if (!matchesSearch) return false;

    if (friendFilter === "owed") return net > 0;
    if (friendFilter === "owe") return net < 0;
    return true;
  });

  if (authLoading && !isAuthenticated) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-[#065F46]" />
      </div>
    );
  }

  const isRevalidating = activeTab === "groups" ? groupsRevalidating : friendsRevalidating;

  return (
    <div className="flex-1 flex flex-col pb-24">
      <TopHeader
        title="Groups & Friends"
        subtitle={
          activeTab === "groups"
            ? `${groups.length} active groups`
            : `${friends.length} friends`
        }
        isRevalidating={isRevalidating}
        rightAction={
          activeTab === "groups" ? (
            <button
              onClick={() => setIsCreateGroupModalOpen(true)}
              className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-[#065F46] dark:text-emerald-400 flex items-center justify-center border border-emerald-200/80 dark:border-emerald-800/60 transition active:scale-95 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
              aria-label="Create group"
              title="Create Group"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setIsInviteFriendModalOpen(true)}
                className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-[#1A2420] text-slate-700 dark:text-slate-300 flex items-center justify-center border border-slate-200 dark:border-[#22302A] transition active:scale-95"
                aria-label="Invite link"
                title="Share invite link"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsAddFriendModalOpen(true)}
                className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-[#065F46] dark:text-emerald-400 flex items-center justify-center border border-emerald-200/80 dark:border-emerald-800/60 transition active:scale-95 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                aria-label="Add friend"
                title="Add friend"
              >
                <UserPlus className="w-4 h-4" />
              </button>
            </div>
          )
        }
      />

      {/* Segmented Tab Switcher */}
      <div className="px-4 pt-2">
        <div className="flex p-1 bg-slate-100 dark:bg-[#1A2420] rounded-2xl border border-slate-200/60 dark:border-[#22302A]">
          <button
            onClick={() => setActiveTab("groups")}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 select-none ${
              activeTab === "groups"
                ? "bg-white dark:bg-[#22302A] text-slate-900 dark:text-white shadow-xs"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <FolderKanban className="w-4 h-4" />
            <span>Groups ({groups.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("friends")}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 select-none ${
              activeTab === "friends"
                ? "bg-white dark:bg-[#22302A] text-slate-900 dark:text-white shadow-xs"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Friends ({friends.length})</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Groups Content */}
      {activeTab === "groups" && (
        <div className="p-4 space-y-4 animate-in fade-in duration-150">
          {groupsLoading && groups.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#065F46]" />
              <p className="text-xs text-slate-500 mt-2">Loading groups...</p>
            </div>
          ) : groups.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No groups yet"
              description="Create a group to split trips, house bills, and events with friends"
              actionLabel="Create Group"
              onAction={() => setIsCreateGroupModalOpen(true)}
            />
          ) : (
            <div className="space-y-3">
              {groups.map((group) => (
                <GroupCard
                  key={group.id}
                  group={group as unknown as Group}
                  netPaise={group.userNetPaise}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Friends Content */}
      {activeTab === "friends" && (
        <div className="p-4 space-y-4 animate-in fade-in duration-150">
          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder=""
              value={friendSearch}
              onChange={(e) => setFriendSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-[#141B18] border border-slate-200/80 dark:border-[#22302A] rounded-2xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#065F46] focus:border-transparent transition"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {[
              { id: "all", label: "All Friends" },
              { id: "owed", label: "Owed to you" },
              { id: "owe", label: "You owe" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFriendFilter(f.id as "all" | "owed" | "owe")}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition select-none ${
                  friendFilter === f.id
                    ? "bg-[#065F46] text-white shadow-xs"
                    : "bg-white dark:bg-[#141B18] text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-[#22302A] hover:bg-slate-50 dark:hover:bg-[#1A2420]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Friends List */}
          {friendsLoading && friends.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#065F46]" />
              <p className="text-xs text-slate-500 mt-2">Loading friends...</p>
            </div>
          ) : filteredFriends.length === 0 ? (
            <EmptyState
              icon={Users}
              title={friendSearch ? "No friends match search" : "No friends connected yet"}
              description={
                friendSearch
                  ? "Try searching with a different name or username"
                  : "Add friends by username or share an invite link to split bills easily"
              }
              actionLabel={friendSearch ? undefined : "Add Friend"}
              onAction={friendSearch ? undefined : () => setIsAddFriendModalOpen(true)}
            />
          ) : (
            <div className="space-y-3">
              {filteredFriends.map((friendItem) => (
                <FriendCard
                  key={friendItem.friendshipId}
                  user={friendItem.user}
                  netPaise={friendItem.netBalancePaise}
                  onSettle={(e) => {
                    e.preventDefault();
                    openSettleModal(friendItem);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <CreateGroupModal
        isOpen={isCreateGroupModalOpen}
        onClose={() => setIsCreateGroupModalOpen(false)}
        onSuccess={loadGroups}
      />

      <AddFriendModal
        isOpen={isAddFriendModalOpen}
        onClose={() => setIsAddFriendModalOpen(false)}
        onRequestSent={loadFriends}
      />

      <InviteFriendModal
        isOpen={isInviteFriendModalOpen}
        onClose={() => setIsInviteFriendModalOpen(false)}
      />

      {settleParticipant && (
        <SettleUpModal
          isOpen={isSettleModalOpen}
          onClose={() => {
            setIsSettleModalOpen(false);
            setSettleParticipant(null);
          }}
          friend={settleParticipant}
          netPaise={settleNetPaise}
          onSettled={loadFriends}
        />
      )}
    </div>
  );
}

export default function GroupsListPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-[#065F46]" />
        </div>
      }
    >
      <UnifiedGroupsAndFriendsContent />
    </Suspense>
  );
}
