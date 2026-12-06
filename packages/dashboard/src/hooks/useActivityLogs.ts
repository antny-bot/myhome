import { useState, useEffect, useCallback } from "react";
import { fetchActivityLogs, fetchActivityStats } from "../api";
import type { UserActivityLog, ActivityStats } from "../types";

export function useActivityLogs(initialLimit: number = 15) {
  // 상태 변수
  const [logs, setLogs] = useState<UserActivityLog[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<ActivityStats | null>(null);

  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadingStats, setLoadingStats] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // 필터 및 페이징 상태
  const [filterUser, setFilterUser] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [debouncedUser, setDebouncedUser] = useState("");
  const [limit] = useState(initialLimit);
  const [page, setPage] = useState(1);

  // 모달 상태
  const [selectedPayload, setSelectedPayload] = useState<string | null>(null);

  // 사용자 이메일 검색 디바운싱
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedUser(filterUser);
      setPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [filterUser]);

  // 통계 데이터 조회
  const loadStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const data = await fetchActivityStats();
      setStats(data);
    } catch (err: any) {
      console.error("Failed to load activity stats:", err);
    } finally {
      setLoadingStats(false);
    }
  }, []);

  // 로그 리스트 조회 (page === 1이면 교체, page > 1이면 누적)
  const loadLogs = useCallback(async () => {
    const isInitial = page === 1;
    if (isInitial) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }
    setErrorMsg("");
    try {
      const offset = (page - 1) * limit;
      const data = await fetchActivityLogs({
        limit,
        offset,
        userEmail: debouncedUser.trim() || undefined,
        activityType: filterType || undefined,
        date: filterDate || undefined,
      });
      setLogs((prev) => (isInitial ? data.logs : [...prev, ...data.logs]));
      setTotal(data.total);
    } catch (err: any) {
      console.error("Failed to load activity logs:", err);
      setErrorMsg(err.message || "로그 데이터를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [page, limit, debouncedUser, filterType, filterDate]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const handleRefresh = useCallback(() => {
    void loadStats();
    if (page === 1) {
      void loadLogs();
    } else {
      setPage(1);
    }
  }, [loadStats, loadLogs, page]);

  const handleDateClick = useCallback((clickedDate: string) => {
    if (!clickedDate) return;
    setFilterDate((prev) => (prev === clickedDate ? "" : clickedDate));
    setPage(1);
  }, []);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const hasMore = logs.length < total;

  const loadMore = useCallback(() => {
    if (!loading && !loadingMore && hasMore) {
      setPage((prev) => prev + 1);
    }
  }, [loading, loadingMore, hasMore]);

  return {
    logs,
    total,
    stats,
    loading,
    loadingMore,
    loadingStats,
    errorMsg,
    filterUser,
    setFilterUser,
    filterType,
    setFilterType,
    filterDate,
    setFilterDate,
    page,
    setPage,
    limit,
    totalPages,
    hasMore,
    loadMore,
    selectedPayload,
    setSelectedPayload,
    handleRefresh,
    handleDateClick,
    loadStats,
    loadLogs,
  };
}
