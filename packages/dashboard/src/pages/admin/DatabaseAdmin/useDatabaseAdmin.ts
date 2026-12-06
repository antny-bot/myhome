import { useEffect, useMemo, useState } from "react";
import {
  clearDatabase,
  deleteDbComplex,
  deleteDbRegion,
  executeAdminDbQuery,
  loadAdminDbTables,
  searchComplexNames,
} from "../../../api.js";
import { useToast } from "../../../components/ui/index.js";
import type { RegionSearchResult } from "../../../types.js";
import type { QueryResult, SchemaInfo } from "./types.js";
import { useAdminGeocoding } from "./useAdminGeocoding.js";

export function useDatabaseAdmin() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<"sql" | "geocode" | "manage" | "auction">(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    if (tabParam === "sql" || tabParam === "geocode" || tabParam === "manage" || tabParam === "auction") {
      return tabParam;
    }
    return "sql";
  });

  const handleTabChange = (tab: "sql" | "geocode" | "manage" | "auction") => {
    setActiveTab(tab);
    const params = new URLSearchParams(window.location.search);
    params.set("tab", tab);
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(window.history.state, "", newUrl);
  };

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam === "sql" || tabParam === "geocode" || tabParam === "manage" || tabParam === "auction") {
        setActiveTab(tabParam);
      } else {
        setActiveTab("sql");
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // 1. SQL 콘솔 & 스키마 상태
  const [tables, setTables] = useState<string[]>([]);
  const [schemas, setSchemas] = useState<Record<string, SchemaInfo[]>>({});
  const [selectedTable, setSelectedTable] = useState<string>("");
  const [loadingSchema, setLoadingSchema] = useState(false);

  const [sql, setSql] = useState<string>("SELECT * FROM transactions LIMIT 20;");
  const [executing, setExecuting] = useState(false);
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const [queryError, setQueryError] = useState<string>("");
  const [resultFilter, setResultFilter] = useState<string>("");
  const [isWrapText, setIsWrapText] = useState<boolean>(false);
  const [selectedRowDetail, setSelectedRowDetail] = useState<Record<string, any> | null>(null);
  const [writeConfirmOpen, setWriteConfirmOpen] = useState(false);

  async function loadSchemaData() {
    setLoadingSchema(true);
    try {
      const data = await loadAdminDbTables();
      setTables(data.tables);
      setSchemas(data.schemas);
      if (data.tables.length > 0 && !selectedTable) {
        setSelectedTable(data.tables[0]);
      }
    } catch (err) {
      console.error("Failed to load schema", err);
    } finally {
      setLoadingSchema(false);
    }
  }

  useEffect(() => {
    void loadSchemaData();
  }, []);

  async function runQuery(confirmWrite: boolean) {
    setExecuting(true);
    setQueryError("");
    setQueryResult(null);
    try {
      const res = await executeAdminDbQuery(sql, confirmWrite);
      setQueryResult(res);
      void loadSchemaData();
    } catch (err: any) {
      setQueryError(err.message || "쿼리 실행 중 알 수 없는 에러가 발생했습니다.");
    } finally {
      setExecuting(false);
    }
  }

  async function handleExecute() {
    if (!sql.trim()) return;
    const isWrite = /\b(INSERT|UPDATE|DELETE|REPLACE|ALTER|CREATE)\b/i.test(sql);
    if (isWrite) {
      setWriteConfirmOpen(true);
      return;
    }
    await runQuery(false);
  }

  async function confirmExecuteWrite() {
    setWriteConfirmOpen(false);
    await runQuery(true);
  }

  function injectTemplate(query: string) {
    setSql(query);
  }

  async function handleQueryTableDirect(tableName: string) {
    const newSql = `SELECT * FROM ${tableName} LIMIT 20;`;
    setSql(newSql);
    setSelectedTable(tableName);
    setExecuting(true);
    setQueryError("");
    setQueryResult(null);
    try {
      const res = await executeAdminDbQuery(newSql);
      setQueryResult(res);
    } catch (err: any) {
      setQueryError(err.message || "쿼리 실행 중 알 수 없는 에러가 발생했습니다.");
    } finally {
      setExecuting(false);
    }
  }

  // 2. Geocoding 상태 및 배치 (서브 훅)
  const geocodingState = useAdminGeocoding();

  // 3. DB 관리 도구 상태
  const [deleteRegion, setDeleteRegion] = useState<RegionSearchResult | null>(null);
  const [deleteRegionName, setDeleteRegionName] = useState("");
  const [complexQuery, setComplexQuery] = useState("");
  const [showComplexDropdown, setShowComplexDropdown] = useState(false);
  const [activeAptIndex, setActiveAptIndex] = useState(-1);
  const [apartments, setApartments] = useState<string[]>([]);
  const [searchingComplexes, setSearchingComplexes] = useState(false);

  const filteredApartments = useMemo(() => {
    const q = complexQuery.trim().toLowerCase();
    if (!q) return apartments;
    return apartments.filter((apt) => apt.toLowerCase().includes(q));
  }, [apartments, complexQuery]);

  useEffect(() => {
    const q = complexQuery.trim();
    if (q.length <= 1) {
      if (q.length === 0) setApartments([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearchingComplexes(true);
      try {
        const found = await searchComplexNames(q);
        setApartments(found.map((c: any) => c.name));
      } catch (err) {
        console.error("Failed to search complexes:", err);
        setApartments([]);
      } finally {
        setSearchingComplexes(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [complexQuery]);

  const [deleteRegionConfirmOpen, setDeleteRegionConfirmOpen] = useState(false);
  const [deleteComplexConfirmTarget, setDeleteComplexConfirmTarget] = useState<string | null>(null);
  const [clearDbConfirmOpen, setClearDbConfirmOpen] = useState(false);
  const [managingLoading, setManagingLoading] = useState(false);

  const handleDeleteRegion = () => {
    if (!deleteRegion) {
      toast.warning("삭제할 지역을 검색하여 선택해 주세요.");
      return;
    }
    setDeleteRegionConfirmOpen(true);
  };

  const confirmDeleteRegion = async () => {
    if (!deleteRegion) return;
    const regionName = deleteRegion.displayName;
    setManagingLoading(true);
    try {
      await deleteDbRegion(deleteRegion.lawdCode);
      toast.success(`'${regionName}' 지역 데이터가 성공적으로 삭제되었습니다.`);
      setDeleteRegion(null);
      setDeleteRegionName("");
      setDeleteRegionConfirmOpen(false);
      void loadSchemaData();
    } catch (err: any) {
      toast.error(`삭제 실패: ${err.message || "오류가 발생했습니다."}`);
    } finally {
      setManagingLoading(false);
    }
  };

  const handleDeleteComplex = (complexName: string) => {
    if (!complexName.trim()) {
      toast.warning("삭제할 단지명을 입력하거나 선택해 주세요.");
      return;
    }
    setDeleteComplexConfirmTarget(complexName.trim());
  };

  const confirmDeleteComplex = async () => {
    if (!deleteComplexConfirmTarget) return;
    setManagingLoading(true);
    try {
      await deleteDbComplex(deleteComplexConfirmTarget);
      toast.success(`'${deleteComplexConfirmTarget}' 단지 데이터가 성공적으로 삭제되었습니다.`);
      setComplexQuery("");
      setShowComplexDropdown(false);
      setDeleteComplexConfirmTarget(null);
      void loadSchemaData();
    } catch (err: any) {
      toast.error(`삭제 실패: ${err.message || "오류가 발생했습니다."}`);
    } finally {
      setManagingLoading(false);
    }
  };

  const handleClearAllDatabase = () => {
    setClearDbConfirmOpen(true);
  };

  const confirmClearAllDatabase = async () => {
    setManagingLoading(true);
    try {
      await clearDatabase();
      toast.success("데이터베이스 전체 초기화가 완료되었습니다.");
      setDeleteRegion(null);
      setDeleteRegionName("");
      setComplexQuery("");
      setClearDbConfirmOpen(false);
      void loadSchemaData();
    } catch (err: any) {
      toast.error(`초기화 실패: ${err.message || "오류가 발생했습니다."}`);
    } finally {
      setManagingLoading(false);
    }
  };

  return {
    activeTab,
    handleTabChange,
    // SQL
    tables,
    schemas,
    selectedTable,
    setSelectedTable,
    loadingSchema,
    loadSchemaData,
    sql,
    setSql,
    executing,
    queryResult,
    queryError,
    resultFilter,
    setResultFilter,
    isWrapText,
    setIsWrapText,
    selectedRowDetail,
    setSelectedRowDetail,
    writeConfirmOpen,
    setWriteConfirmOpen,
    handleExecute,
    confirmExecuteWrite,
    handleQueryTableDirect,
    injectTemplate,
    // Geocode (forwarded from useAdminGeocoding)
    ...geocodingState,
    // Manage
    deleteRegion,
    setDeleteRegion,
    deleteRegionName,
    setDeleteRegionName,
    complexQuery,
    setComplexQuery,
    showComplexDropdown,
    setShowComplexDropdown,
    activeAptIndex,
    setActiveAptIndex,
    filteredApartments,
    searchingComplexes,
    managingLoading,
    handleDeleteRegion,
    confirmDeleteRegion,
    deleteRegionConfirmOpen,
    setDeleteRegionConfirmOpen,
    handleDeleteComplex,
    confirmDeleteComplex,
    deleteComplexConfirmTarget,
    setDeleteComplexConfirmTarget,
    handleClearAllDatabase,
    confirmClearAllDatabase,
    clearDbConfirmOpen,
    setClearDbConfirmOpen,
  };
}
