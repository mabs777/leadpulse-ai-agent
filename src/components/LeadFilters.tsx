import React from 'react';
import { 
  Search, 
  X, 
  ArrowUpDown, 
  Download, 
  LayoutGrid, 
  List, 
  Flame, 
  SunMedium, 
  Snowflake,
  Filter
} from 'lucide-react';
import { LeadClassification, ApprovalStatus, LeadFilterState } from '../types';

interface LeadFiltersProps {
  filterState: LeadFilterState;
  onFilterChange: (updates: Partial<LeadFilterState>) => void;
  onExportCsv: () => void;
  viewMode: 'table' | 'cards';
  onViewModeChange: (mode: 'table' | 'cards') => void;
  filteredCount: number;
  totalCount: number;
}

export const LeadFilters: React.FC<LeadFiltersProps> = ({
  filterState,
  onFilterChange,
  onExportCsv,
  viewMode,
  onViewModeChange,
  filteredCount,
  totalCount
}) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 mb-6 space-y-3.5">
      
      {/* Top row: search & primary filters */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        
        {/* Search input */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="lead-search-input"
            type="text"
            placeholder="Search leads by name, company, email, or service..."
            value={filterState.searchQuery}
            onChange={(e) => onFilterChange({ searchQuery: e.target.value })}
            className="w-full pl-10 pr-9 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
          />
          {filterState.searchQuery && (
            <button
              onClick={() => onFilterChange({ searchQuery: '' })}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Classification quick tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          <button
            id="filter-all"
            onClick={() => onFilterChange({ classification: 'All' })}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all ${
              filterState.classification === 'All'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Leads
          </button>

          <button
            id="filter-hot"
            onClick={() => onFilterChange({ classification: 'Hot' })}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all flex items-center gap-1.5 ${
              filterState.classification === 'Hot'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200/60'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Hot
          </button>

          <button
            id="filter-warm"
            onClick={() => onFilterChange({ classification: 'Warm' })}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all flex items-center gap-1.5 ${
              filterState.classification === 'Warm'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200/60'
            }`}
          >
            <SunMedium className="w-3.5 h-3.5" />
            Warm
          </button>

          <button
            id="filter-cold"
            onClick={() => onFilterChange({ classification: 'Cold' })}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all flex items-center gap-1.5 ${
              filterState.classification === 'Cold'
                ? 'bg-slate-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            <Snowflake className="w-3.5 h-3.5" />
            Cold
          </button>
        </div>

      </div>

      {/* Bottom row: secondary filters, sorting, view mode & export */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
        
        <div className="flex flex-wrap items-center gap-2">
          {/* Approval Status Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" />
              <span>Review:</span>
            </span>
            <select
              id="filter-approval-status"
              value={filterState.approvalStatus}
              onChange={(e) => onFilterChange({ approvalStatus: e.target.value as any })}
              className="bg-slate-50 border border-slate-200 rounded-md px-2 py-1 text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-orange-500"
            >
              <option value="All">All Statuses</option>
              <option value="Pending Approval">Pending Approval ⏳</option>
              <option value="Approved">Approved ✓</option>
              <option value="Sent">Sent 🚀</option>
              <option value="Draft">Draft</option>
              <option value="Declined">Declined ✗</option>
            </select>
          </div>

          {/* Sort By Dropdown */}
          <div className="flex items-center gap-1.5 ml-2">
            <span className="text-slate-400 flex items-center gap-1">
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Sort:</span>
            </span>
            <select
              id="sort-by-select"
              value={filterState.sortBy}
              onChange={(e) => onFilterChange({ sortBy: e.target.value as any })}
              className="bg-slate-50 border border-slate-200 rounded-md px-2 py-1 text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-orange-500"
            >
              <option value="score-desc">Highest Score (0-100)</option>
              <option value="score-asc">Lowest Score</option>
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="budget">Budget Level</option>
            </select>
          </div>

          {/* Count Badge */}
          <span className="text-slate-400 ml-2">
            Showing <strong className="text-slate-700">{filteredCount}</strong> of {totalCount} leads
          </span>
        </div>

        {/* View mode toggle & CSV export */}
        <div className="flex items-center gap-2">
          
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              id="view-table-btn"
              onClick={() => onViewModeChange('table')}
              className={`p-1.5 rounded-md transition-all ${
                viewMode === 'table' ? 'bg-white shadow-xs text-slate-800' : 'text-slate-400 hover:text-slate-600'
              }`}
              title="Table View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              id="view-cards-btn"
              onClick={() => onViewModeChange('cards')}
              className={`p-1.5 rounded-md transition-all ${
                viewMode === 'cards' ? 'bg-white shadow-xs text-slate-800' : 'text-slate-400 hover:text-slate-600'
              }`}
              title="Card View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            id="export-csv-btn"
            onClick={onExportCsv}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
            title="Export all filtered leads to CSV"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>

        </div>

      </div>

    </div>
  );
};
