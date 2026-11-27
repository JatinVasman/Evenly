"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "@/context/UserContext";
import { TopHeader } from "@/components/navigation/TopHeader";
import { FriendCard } from "@/components/friends/FriendCard";
import { AddFriendModal } from "@/components/friends/AddFriendModal";
import { InviteFriendModal } from "@/components/friends/InviteFriendModal";
import { SettleUpModal, SettleUpParticipant } from "@/components/settlement/SettleUpModal";
import { UserPlus, Share2, Search, Loader2, Users } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { User } from "@/types";
import { useSWRQuery } from "@/lib/useSWRQuery";

interface FriendItem {
  friendshipId: string;
  user: User;
  status: string;
  netBalancePaise: number;
}

interface FriendsApiResponse {
  friends?: FriendItem[];
  pendingIncoming?: FriendItem[];
  pendingOutgoing?: FriendItem[];
}

export default function FriendsListPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useCurrentUser();
  const [filter, setFilter] = useState<"all" | "owed" | "owe">("all");
  const [search, setSearch] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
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

  const {
    data,
    isLoading,
    isRevalidating,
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

  const friends = data?.friends || [];

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [authLoading, isAuthenticated, router]);

  // Filter friends
  const filteredFriends = friends.filter((f) => {
    const friend = f.user;
    const net = f.netBalancePaise;

    const matchesSearch =
      friend.name.toLowerCase().includes(search.toLowerCase()) ||
      friend.username.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    if (filter === "owed") return net > 0;
    if (filter === "owe") return net < 0;
    return true;
  });

  if (authLoading && !isAuthenticated) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-[#065F46]" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col pb-24">
      <TopHeader
        title="Friends"
        subtitle={`${friends.length} connected`}
        isRevalidating={isRevalidating}
        rightAction={
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsInviteModalOpen(true)}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 hover:bg-slate-100 transition active:scale-95"
              aria-label="Invite link"
              title="Share Invite Link"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="w-9 h-9 rounded-xl bg-emerald-50 text-[#065F46] flex items-center justify-center border border-emerald-200/80 transition active:scale-95 hover:bg-emerald-100"
              aria-label="Add friend"
              title="Add Friend"
            >
              <UserPlus className="w-4 h-4" />
            </button>
          </div>
        }
      />

      <div className="p-4 space-y-4">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder=""
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-[#141B18] border border-slate-200 dark:border-[#22302A] rounded-2xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#065F46] focus:border-transparent transition shadow-xs"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex gap-2">
          {(
            [
              { id: "all", label: "All Friends" },
              { id: "owed", label: "Owes You" },
              { id: "owe", label: "You Owe" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition select-none ${
                filter === t.id
                  ? "bg-[#065F46] text-white shadow-xs"
                  : "bg-white dark:bg-[#141B18] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#22302A] hover:bg-slate-50 dark:hover:bg-[#1A2420]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Friends List */}
        {isLoading ? (
          <div className="py-12 text-center text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#065F46]" />
            <p className="text-xs text-slate-500 mt-2">Loading friends...</p>
          </div>
        ) : filteredFriends.length === 0 ? (
          <EmptyState
            icon={Users}
            title={search ? "No friends match your search" : "No friends yet"}
            description={
              search
                ? "Try searching with a different name or username."
                : "Add friends by username or share your invite link to start splitting expenses."
            }
            actionLabel="Add a Friend"
            onAction={() => setIsAddModalOpen(true)}
          />
        ) : (
          <div className="space-y-2.5">
            {filteredFriends.map((f) => (
              <FriendCard
                key={f.user.id}
                user={f.user}
                netPaise={f.netBalancePaise}
                onSettle={() => openSettleModal(f)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add Friend Modal */}
      <AddFriendModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onRequestSent={loadFriends}
      />

      {/* Invite Friend Modal */}
      <InviteFriendModal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
      />

      {/* Quick Settle Up Modal */}
      <SettleUpModal
        isOpen={isSettleModalOpen}
        onClose={() => setIsSettleModalOpen(false)}
        friend={settleParticipant}
        netPaise={settleNetPaise}
        onSettled={loadFriends}
      />
    </div>
  );
}
