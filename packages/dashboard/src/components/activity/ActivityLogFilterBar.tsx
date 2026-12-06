import React, { useState } from "react";
import { Search, Calendar, X, SlidersHorizontal } from "lucide-react";
import { formatActivityType } from "./activityUtils";
import { useBreakpoint } from "../../useBreakpoint";
import { BottomSheet, Button } from "../ui";

interface ActivityLogFilterBarProps {
  filterUser: string;
  setFilterUser: (v: string) => void;
  filterType: string;
  setFilterType: (v: string) => void;
  filterDate: string;
  setFilterDate: (v: string) => void;
  setPage: (p: number | ((prev: number) => number)) => void;
  total: number;
  t: any;
}

export function ActivityLogFilterBar({
  filterUser,
  setFilterUser,
  filterType,
  setFilterType,
  filterDate,
  setFilterDate,
  setPage,
  total,
  t,
}: ActivityLogFilterBarProps) {
  const { isMobile } = useBreakpoint();
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const activeFilterCount = (filterType ? 1 : 0) + (filterDate ? 1 : 0);

  const renderTypeSelect = () => (
    <select
      value={filterType}
      onChange={(e) => {
        setFilterType(e.target.value);
        setPage(1);
      }}
      className="w-full bg-normal border border-normal rounded-lg px-3 py-2 text-xs text-strong outline-none focus:ring-1 focus:ring-primary focus:border-primary"
    >
      <option value="">{t.allTypes || "전체 유형"}</option>
      <option value="page_view">{formatActivityType("page_view", t)}</option>
      <option value="search_transactions">{formatActivityType("search_transactions", t)}</option>
      <option value="api_call">{formatActivityType("api_call", t)}</option>
      <option value="mcp_tool_call">{formatActivityType("mcp_tool_call", t)}</option>
      <option value="mcp_connect">{formatActivityType("mcp_connect", t)}</option>
      <option value="mcp_token_create">{formatActivityType("mcp_token_create", t)}</option>
      <option value="mcp_token_delete">{formatActivityType("mcp_token_delete", t)}</option>
      <option value="region_add">{formatActivityType("region_add", t)}</option>
      <option value="region_delete">{formatActivityType("region_delete", t)}</option>
      <option value="rule_create">{formatActivityType("rule_create", t)}</option>
      <option value="rule_update">{formatActivityType("rule_update", t)}</option>
      <option value="rule_delete">{formatActivityType("rule_delete", t)}</option>
      <option value="rule_test">{formatActivityType("rule_test", t)}</option>
      <option value="preset_create">{formatActivityType("preset_create", t)}</option>
      <option value="preset_delete">{formatActivityType("preset_delete", t)}</option>
    </select>
  );

  const renderDateInput = () => (
    <div className="flex items-center gap-2 w-full sm:w-auto">
      <div className="relative flex items-center flex-1 sm:flex-initial">
        <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-assistive pointer-events-none" />
        <input
          type="date"
          value={filterDate}
          onChange={(e) => {
            setFilterDate(e.target.value);
            setPage(1);
          }}
          className="w-full sm:w-auto bg-normal border border-normal rounded-lg pl-8 pr-2.5 py-2 text-xs text-strong outline-none focus:ring-1 focus:ring-primary focus:border-primary"
          title={t.filterDate || "일자 필터"}
        />
      </div>
      {filterDate && (
        <button
          onClick={() => {
            setFilterDate("");
            setPage(1);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 text-xs font-bold transition-colors shrink-0"
          title={t.clearDateFilter || "일자 필터 초기화"}
        >
          <X size={13} />
          <span>{t.allDates || "전체 일자"}</span>
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* 선택된 일자 필터 알림 배너 */}
      {filterDate && (
        <div className="flex items-center justify-between gap-2 bg-primary/10 border border-primary/20 rounded-xl px-4 py-2.5 text-xs text-primary font-medium">
          <div className="flex items-center gap-2 min-w-0">
            <Calendar size={15} className="shrink-0" />
            <span>
              <b>{filterDate}</b> 일자의 활동 로그만 필터링되어 표시 중입니다. (총 <b>{total}</b>건)
            </span>
          </div>
          <button
            onClick={() => {
              setFilterDate("");
              setPage(1);
            }}
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/20 hover:bg-primary/30 text-xs font-bold transition-colors text-primary"
          >
            <X size={13} />
            <span>필터 해제</span>
          </button>
        </div>
      )}

      {/* 필터 바 */}
      {isMobile ? (
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-assistive" />
            <input
              type="text"
              value={filterUser}
              onChange={(e) => setFilterUser(e.target.value)}
              placeholder={t.filterUser || "사용자 이메일 검색..."}
              className="w-full bg-normal border border-normal rounded-lg pl-9 pr-3 py-2 text-xs text-strong outline-none focus:ring-1 focus:ring-primary focus:border-primary placeholder-assistive"
            />
          </div>

          <button
            type="button"
            onClick={() => setFilterSheetOpen(true)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-bold transition-colors ${
              activeFilterCount > 0
                ? "bg-primary/10 border-primary/40 text-primary"
                : "bg-normal border-normal text-strong hover:bg-alternative"
            }`}
          >
            <SlidersHorizontal size={14} />
            <span>상세 필터</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white text-[10px] font-black">
                {activeFilterCount}
              </span>
            )}
          </button>

          <BottomSheet
            isOpen={filterSheetOpen}
            onClose={() => setFilterSheetOpen(false)}
            title="상세 로그 필터"
          >
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-neutral mb-1.5">활동 유형</label>
                {renderTypeSelect()}
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral mb-1.5">일자 필터</label>
                {renderDateInput()}
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-normal">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setFilterType("");
                    setFilterDate("");
                    setPage(1);
                  }}
                >
                  초기화
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setFilterSheetOpen(false)}
                >
                  적용
                </Button>
              </div>
            </div>
          </BottomSheet>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {/* 사용자 이메일 검색 */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-assistive" />
            <input
              type="text"
              value={filterUser}
              onChange={(e) => setFilterUser(e.target.value)}
              placeholder={t.filterUser || "사용자 이메일 검색..."}
              className="w-full bg-normal border border-normal rounded-lg pl-9 pr-3 py-2 text-xs text-strong outline-none focus:ring-1 focus:ring-primary focus:border-primary placeholder-assistive"
            />
          </div>

          {/* 활동 유형 필터 */}
          <div className="w-full sm:w-[200px]">{renderTypeSelect()}</div>

          {/* 일자 필터 */}
          {renderDateInput()}
        </div>
      )}
    </div>
  );
}
