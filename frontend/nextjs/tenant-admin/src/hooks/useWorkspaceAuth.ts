"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ApiClientError,
  authApi,
  authStorage,
  Branch,
  MeResponse,
  orgApi,
} from "@/lib/api-client";

export function useWorkspaceAuth() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authStorage.getAccessToken()) {
      router.replace("/login");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const [meRes, branchRes] = await Promise.all([authApi.me(), orgApi.listBranches()]);
        if (!cancelled) {
          setMe(meRes);
          setBranches(branchRes.branches);
        }
      } catch (err) {
        if (!cancelled && err instanceof ApiClientError && err.status === 401) {
          authStorage.clear();
          router.replace("/login");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const activeMembership =
    me?.memberships.find((m) => m.tenant_id === me.active_tenant_id) ?? me?.memberships[0];

  const handleLogout = () => {
    authStorage.clear();
    router.replace("/login");
  };

  return { me, branches, loading, activeMembership, handleLogout };
}
