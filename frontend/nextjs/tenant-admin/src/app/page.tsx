"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authStorage } from "@/lib/api-client";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    if (authStorage.getAccessToken()) {
      router.replace("/workspace");
    } else {
      router.replace("/login");
    }
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center text-sm text-slate-400">
      Redirecting...
    </main>
  );
}
