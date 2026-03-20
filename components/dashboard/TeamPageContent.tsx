"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Search, UserPlus, Users, Loader2, X } from "lucide-react";
import { getCurrentUserId } from "@/lib/auth-client";

export interface TeamMember {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
}

const SEARCH_DEBOUNCE_MS = 300;

export function TeamPageContent() {
  const searchParams = useSearchParams();
  const [userId, setUserId] = useState<string | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<TeamMember[]>([]);
  const [searching, setSearching] = useState(false);
  const [loadingTeam, setLoadingTeam] = useState(true);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const fetchTeam = useCallback(async (uid: string) => {
    try {
      const res = await fetch("/api/team", {
        headers: { "X-User-Id": uid },
      });
      const data = await res.json();
      if (data.ok && Array.isArray(data.team)) setTeam(data.team);
    } catch {
      setTeam([]);
    } finally {
      setLoadingTeam(false);
    }
  }, []);

  useEffect(() => {
    const uid = getCurrentUserId();
    setUserId(uid);
    if (uid) fetchTeam(uid);
    else setLoadingTeam(false);
  }, [fetchTeam]);

  const addToTeamById = useCallback(
    async (memberId: string) => {
      if (!userId) return;
      try {
        const res = await fetch("/api/team", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-User-Id": userId },
          body: JSON.stringify({ memberId }),
        });
        const data = await res.json();
        if (data.ok) fetchTeam(userId);
      } catch {
        /* ignore */
      }
    },
    [userId, fetchTeam]
  );

  useEffect(() => {
    const addUserId = searchParams?.get("addUserId")?.trim();
    if (!addUserId || !userId) return;
    addToTeamById(addUserId);
    const url = new URL(window.location.href);
    url.searchParams.delete("addUserId");
    window.history.replaceState({}, "", url.toString());
  }, [searchParams?.get("addUserId"), userId, addToTeamById]);

  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSearchResults([]);
      return;
    }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(searchQuery)}`);
        const data = await res.json();
        if (data.ok && Array.isArray(data.users)) setSearchResults(data.users);
        else setSearchResults([]);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const addToTeam = async (member: TeamMember) => {
    if (!userId) return;
    setAddingId(member.id);
    try {
      const res = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-User-Id": userId },
        body: JSON.stringify({ memberId: member.id }),
      });
      const data = await res.json();
      if (data.ok) {
        setTeam((prev) => (prev.some((m) => m.id === member.id) ? prev : [...prev, member]));
        setSearchResults((prev) => prev.filter((m) => m.id !== member.id));
      }
    } finally {
      setAddingId(null);
    }
  };

  const removeFromTeam = async (memberId: string) => {
    if (!userId) return;
    setRemovingId(memberId);
    try {
      const res = await fetch(`/api/team/${encodeURIComponent(memberId)}`, {
        method: "DELETE",
        headers: { "X-User-Id": userId },
      });
      const data = await res.json();
      if (data.ok) setTeam((prev) => prev.filter((m) => m.id !== memberId));
    } finally {
      setRemovingId(null);
    }
  };

  const isInTeam = (id: string) => team.some((m) => m.id === id);

  if (!userId) {
    return (
      <div className="mt-6 rounded-2xl bg-amber-50 p-4 text-center text-[14px] text-amber-800" dir="rtl">
        سجّل الدخول لإدارة فريقك وإضافة أعضاء.
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-6" dir="rtl">
      {/* شريط البحث */}
      <div className="relative">
        <Search className="absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#64748B]" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="بحث بالاسم، البريد الإلكتروني، أو رقم الهاتف"
          className="w-full rounded-xl border border-[#E2E8F0] bg-white py-3 pr-10 pl-4 text-[14px] text-[#15314B] placeholder:text-[#94A3B8] focus:border-[#0E4A8A] focus:outline-none focus:ring-1 focus:ring-[#0E4A8A]"
          aria-label="بحث عن أشخاص مسجلين"
        />
      </div>

      {/* نتائج البحث */}
      {searchQuery.trim().length >= 2 && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-sm">
          <h3 className="mb-2 text-[13px] font-medium text-[#64748B]">نتائج البحث</h3>
          {searching ? (
            <div className="flex items-center justify-center gap-2 py-4 text-[#64748B]">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="text-[14px]">جاري البحث...</span>
            </div>
          ) : searchResults.length === 0 ? (
            <p className="py-4 text-center text-[14px] text-[#64748B]">لا توجد نتائج</p>
          ) : (
            <ul className="space-y-2">
              {searchResults.map((u) => (
                <li
                  key={u.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#F1F5F9] p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-[#15314B]">{u.fullName}</p>
                    <p className="truncate text-[13px] text-[#64748B]">{u.email}</p>
                    {u.phone && (
                      <p className="truncate text-[13px] text-[#64748B]">{u.phone}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => addToTeam(u)}
                    disabled={isInTeam(u.id) || addingId === u.id}
                    className="flex shrink-0 items-center gap-1 rounded-lg bg-[#0E4A8A] px-3 py-2 text-[13px] font-medium text-white transition-opacity disabled:opacity-50"
                  >
                    {addingId === u.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )}
                    {isInTeam(u.id) ? "في الفريق" : "إضافة للفريق"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* أعضاء فريقك */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
        <h2 className="mb-3 flex items-center gap-2 text-[16px] font-bold text-[#15314B]">
          <Users className="h-5 w-5 text-[#0E4A8A]" />
          أعضاء فريقك
        </h2>
        {loadingTeam ? (
          <div className="flex items-center justify-center gap-2 py-6 text-[#64748B]">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-[14px]">جاري التحميل...</span>
          </div>
        ) : team.length === 0 ? (
          <p className="py-6 text-center text-[14px] text-[#64748B]">
            لم تضف أعضاء بعد. ابحث أعلاه ثم اختر «إضافة للفريق».
          </p>
        ) : (
          <ul className="space-y-2">
            {team.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#F1F5F9] p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-[#15314B]">{m.fullName}</p>
                  <p className="truncate text-[13px] text-[#64748B]">{m.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromTeam(m.id)}
                  disabled={removingId === m.id}
                  className="flex shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] p-2 text-[#64748B] transition-colors hover:bg-[#F1F5F9] disabled:opacity-50"
                  aria-label={`إزالة ${m.fullName} من الفريق`}
                >
                  {removingId === m.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <X className="h-4 w-4" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
