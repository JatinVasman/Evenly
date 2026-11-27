"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function FriendsPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/groups?tab=friends");
  }, [router]);

  return null;
}
