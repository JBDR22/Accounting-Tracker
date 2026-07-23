import { useState, useEffect, useMemo } from 'react';
import type { PurchaseRequest } from '../types';
import { getPurchaseRequests } from '../services/purchaseRequestService';
import {
  FileText,
  FileStack,
  Receipt,
  ClipboardCheck,
  Clock,
  CheckCircle,
  Plus,
  ArrowRight,
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

const COLORS = ['#0F2D52', '#F4C542', '#333333', '#C62828', '#16A34A', '#9333EA'];

interface CalendarDateParts {
  year: number;
  month: number;
  day: number;
}

function parsePRCalendarDate(dateStr: string | null | undefined): CalendarDateParts | null {
  const match = dateStr
    ?.trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/);
  if (!match) return null;

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));
  const valid =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;

  return valid ? { year, month, day } : null;
}

function formatPeso(value: number): string {
  return `\u20b1${value.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function hasDocumentNumber(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Format a YYYY-MM-DD (or ISO timestamp) as "DD MMM YYYY" using UTC, avoiding
 * timezone shifts. Returns '' for invalid or missing values.
 */
function formatPRDate(dateStr: string | null | undefined): string {
  const parsed = parsePRCalendarDate(dateStr);
  if (!parsed) return '';

  return new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).toLocaleDateString('en-PH', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
}

interface DashboardProps {
  setActivePage: (page: string) => void;
}

export default function Dashboard({ setActivePage }: DashboardProps) {
  const [purchaseRequests, setPurchaseRequests] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getPurchaseRequests();
        if (!cancelled) setPurchaseRequests(data);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Failed to load dashboard data.';
        if (!cancelled) setError(message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    window.addEventListener('pr_saved', load);
    return () => {
      cancelled = true;
      window.removeEventListener('pr_saved', load);
    };
  }, []);

  // --- KPI metrics derived from live data ---
  // Rule: pr.amount is pre-computed by the backend (sum of PRItem.totalCost).
  // Rule: completed documents count each PR and each related form with a
  //       nonblank identifying document number.
  const stats = useMemo(() => {
    const totalPRs = purchaseRequests.length;
    const withRIS  = purchaseRequests.filter(p => p.ris != null).length;
    const completedDocuments = purchaseRequests.reduce((count, pr) => (
      count
      + 1
      + (hasDocumentNumber(pr.ris?.risNumber) ? 1 : 0)
      + (hasDocumentNumber(pr.iar?.iarNumber) ? 1 : 0)
      + (hasDocumentNumber(pr.pcv?.controlNumber) ? 1 : 0)
      + (hasDocumentNumber(pr.officialReceipt?.orNumber) ? 1 : 0)
    ), 0);
    const sum = purchaseRequests.reduce((acc, pr) => {
      const v = Number(pr.amount);
      return acc + (Number.isFinite(v) ? v : 0);
    }, 0);
    const totalAmount = formatPeso(sum);
    return { totalPRs, withRIS, completedDocuments, totalAmount };
  }, [purchaseRequests]);

  // --- Chart data: PRs and RIS counts for the current six-month calendar window ---
  // Every month is initialized to zero so a single active month remains readable.
  const byMonth = useMemo(() => {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, index) => {
      const offset = index - 5;
      const date = new Date(Date.UTC(now.getFullYear(), now.getMonth() + offset, 1));
      const year = date.getUTCFullYear();
      const month = date.getUTCMonth() + 1;

      return {
        key: `${year}-${String(month).padStart(2, '0')}`,
        name: date.toLocaleDateString('en-PH', {
          month: 'short',
          year: 'numeric',
          timeZone: 'UTC',
        }),
        purchaseRequests: 0,
        withRIS: 0,
      };
    });
    const byKey = new Map(months.map((month) => [month.key, month]));

    for (const pr of purchaseRequests) {
      const parsed = parsePRCalendarDate(pr.date);
      if (!parsed) continue;

      const key = `${parsed.year}-${String(parsed.month).padStart(2, '0')}`;
      const month = byKey.get(key);
      if (!month) continue;

      month.purchaseRequests += 1;
      if (pr.ris != null) month.withRIS += 1;
    }

    return months;
  }, [purchaseRequests]);

  // --- Chart data: PR amount grouped by division ---
  // Uses pr.amount (pre-computed by backend). Non-finite amounts are excluded.
  // Valid zero amounts are included. Division names are trimmed; blank → "Unspecified".
  // Sorted descending by total amount. divisionGrandTotal used to guard the chart
  // against an all-zero dataset (which renders a blank donut in Recharts).
  const byDivision = useMemo(() => {
    const map = new Map<string, number>();
    for (const pr of purchaseRequests) {
      const rawAmount: unknown = pr.amount;
      if (rawAmount === null || rawAmount === undefined) continue;
      if (typeof rawAmount !== 'number' && typeof rawAmount !== 'string') continue;
      if (typeof rawAmount === 'string' && rawAmount.trim() === '') continue;

      const amount = Number(rawAmount);
      if (!Number.isFinite(amount)) continue;

      const division = typeof pr.division === 'string' ? pr.division.trim() : '';
      const key = division || 'Unspecified';
      const nextTotal = (map.get(key) ?? 0) + amount;
      if (Number.isFinite(nextTotal)) map.set(key, nextTotal);
    }

    return Array.from(map.entries())
      .filter(([, value]) => value > 0)
      .sort(([, a], [, b]) => b - a)
      .map(([name, value]) => ({ name, value }));
  }, [purchaseRequests]);

  // --- Ongoing Transactions (table) ---
  // Rule: status !== 'Completed'. Draft, Processing, and 'Waiting for OR' are all
  // unfinished workflow states. Completed is the only terminal state in the model.
  // Sorted by pr.date descending; invalid dates sort to the end. Limited to 5.
  const ongoingPRs = useMemo(() => {
    const STATUS_ORDER: Record<string, number> = {
      'Processing': 0, 'Waiting for OR': 1, 'Draft': 2,
    };
    return purchaseRequests
      .filter(pr => pr.status !== 'Completed')
      .sort((a, b) => {
        const da = formatPRDate(a.date) ? a.date : '';
        const db = formatPRDate(b.date) ? b.date : '';
        if (da && db) return db.localeCompare(da);   // desc by date string
        if (da) return -1;
        if (db) return 1;
        return (STATUS_ORDER[a.status] ?? 3) - (STATUS_ORDER[b.status] ?? 3);
      })
      .slice(0, 5);
  }, [purchaseRequests]);

  // --- Recent Purchase Requests (activity feed) ---
  // No createdAt/updatedAt exists in the frontend type. pr.date is the only
  // available date field. Sorted descending by pr.date; limited to 5.
  const recentPRs = useMemo(() => {
    return [...purchaseRequests]
      .sort((a, b) => {
        const da = formatPRDate(a.date) ? a.date : '';
        const db = formatPRDate(b.date) ? b.date : '';
        if (da && db) return db.localeCompare(da);
        if (da) return -1;
        if (db) return 1;
        return 0;
      })
      .slice(0, 5);
  }, [purchaseRequests]);

  const hasDivisionAmount = byDivision.length > 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-sm text-gray-500">Loading dashboard data…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-sm text-[#C62828]">{error}</p>
      </div>
    );
  }

  if (purchaseRequests.length === 0) {
    return (
      <div className="flex h-full w-full min-w-0 max-w-full flex-col space-y-4 pb-4 sm:space-y-6 sm:pb-6">
        <div className="flex min-w-0 shrink-0 flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <h2 className="break-words text-2xl font-bold text-[#0F2D52]">Dashboard Overview</h2>
            <p className="text-sm text-gray-500 mt-1">No transaction records found.</p>
          </div>
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-center">
          <p className="break-words text-center text-sm text-gray-400">Create a Purchase Request to see dashboard statistics.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full min-w-0 max-w-full flex-col space-y-4 pb-4 sm:space-y-6 sm:pb-6">
      
      {/* Header & Quick Actions */}
      <div className="flex min-w-0 shrink-0 flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h2 className="break-words text-2xl font-bold text-[#0F2D52]">Dashboard Overview</h2>
          <p className="mt-1 break-words text-sm text-gray-500">Welcome back, here is what's happening today.</p>
        </div>
        <div className="flex w-full flex-col gap-3 min-[360px]:flex-row sm:w-auto">
          <button 
            onClick={() => setActivePage('purchase-request')}
            className="flex min-h-11 flex-1 items-center justify-center space-x-2 rounded-lg border border-gray-200 bg-white px-4 py-2 font-semibold text-[#333333] shadow-sm transition-all hover:border-[#0F2D52] hover:text-[#0F2D52] sm:flex-none"
          >
            <Plus className="w-4 h-4" />
            <span>New PR</span>
          </button>
          <button 
            onClick={() => setActivePage('requisition-issue-slip')}
            className="flex min-h-11 flex-1 items-center justify-center space-x-2 rounded-lg bg-[#0F2D52] px-4 py-2 font-semibold text-white shadow-sm transition-all hover:bg-[#F4C542] hover:text-[#0F2D52] sm:flex-none"
          >
            <Plus className="w-4 h-4" />
            <span>New RIS</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid min-w-0 shrink-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5">
        
        <div className="group flex min-w-0 max-w-full items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition-all hover:shadow-md sm:p-5">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Total PRs</p>
            <h3 className="text-3xl font-bold text-[#0F2D52]">{stats.totalPRs}</h3>
            <p className="text-xs text-[#C62828] mt-2 flex items-center font-medium"><Clock className="w-3 h-3 mr-1" /> On record</p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0F2D52]/5 transition-colors group-hover:bg-[#0F2D52]">
            <FileText className="w-6 h-6 text-[#0F2D52] group-hover:text-white transition-colors" />
          </div>
        </div>
        
        <div className="group flex min-w-0 max-w-full items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition-all hover:shadow-md sm:p-5">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">With RIS</p>
            <h3 className="text-3xl font-bold text-[#0F2D52]">{stats.withRIS}</h3>
            <p className="text-xs text-green-600 mt-2 flex items-center font-medium"><CheckCircle className="w-3 h-3 mr-1" /> RIS issued</p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F4C542]/10 transition-colors group-hover:bg-[#F4C542]">
            <FileStack className="w-6 h-6 text-[#F4C542] group-hover:text-[#0F2D52] transition-colors" />
          </div>
        </div>

        <div className="group flex min-w-0 max-w-full items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition-all hover:shadow-md sm:p-5">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Total Amount</p>
            <h3 className="break-words text-xl font-bold leading-tight text-[#0F2D52] sm:text-2xl">{stats.totalAmount}</h3>
            <p className="text-xs text-gray-500 mt-2 flex items-center font-medium">Requested value</p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-100 transition-colors group-hover:bg-gray-200">
            <Receipt className="w-6 h-6 text-gray-600" />
          </div>
        </div>

        <div className="group flex min-w-0 max-w-full items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition-all hover:shadow-md sm:p-5">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Completed Documents</p>
            <h3 className="text-3xl font-bold text-[#0F2D52]">{stats.completedDocuments}</h3>
            <p className="text-xs text-[#0F2D52] mt-2 flex items-center font-medium"><CheckCircle className="w-3 h-3 mr-1" /> Documents encoded</p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0F2D52]/5 transition-colors group-hover:bg-[#0F2D52]">
            <ClipboardCheck className="w-6 h-6 text-[#0F2D52] group-hover:text-white transition-colors" />
          </div>
        </div>

      </div>

      {/* Main Content Grid */}
      <div className="grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-3">
        
        {/* Left Column (Charts) */}
        <div className="flex min-w-0 flex-col space-y-4 sm:space-y-6 xl:col-span-2">
          
          {/* Line Chart — PRs by Month */}
          <div className="flex min-h-[320px] min-w-0 max-w-full flex-1 flex-col rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:min-h-[360px] sm:p-6">
            <h3 className="mb-4 break-words text-lg font-bold text-[#0F2D52] sm:mb-6">Purchase Requests by Month</h3>
            <div className="h-64 min-h-0 w-full min-w-0 flex-1 sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={byMonth} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} allowDecimals={false} domain={[0, 'auto']} />
                  <Tooltip
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                  <Line type="monotone" name="Purchase Requests" dataKey="purchaseRequests" stroke="#0F2D52" strokeWidth={3} dot={{ r: 4, fill: '#0F2D52', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
                  <Line type="monotone" name="With RIS" dataKey="withRIS" stroke="#F4C542" strokeWidth={3} dot={{ r: 4, fill: '#F4C542', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Ongoing Transactions Table */}
          <div className="flex min-w-0 max-w-full shrink-0 flex-col overflow-hidden rounded-xl border border-gray-100 bg-white p-0 shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-gray-100 bg-[#F5F7FA]/50 p-4 sm:p-5">
              <h3 className="text-lg font-bold text-[#0F2D52]">Ongoing Transactions</h3>
              <button
                onClick={() => setActivePage('transaction-monitoring')}
                className="flex min-h-11 shrink-0 items-center text-sm font-semibold text-[#0F2D52] transition-colors hover:text-[#F4C542]"
              >
                View All <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </div>
            <div className="max-w-full overflow-x-auto overscroll-x-contain">
              {ongoingPRs.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">All transactions are completed.</p>
              ) : (
                <table className="w-full min-w-[640px] text-left">
                  <thead className="bg-white">
                    <tr>
                      <th className="p-4 text-xs font-semibold text-gray-500 uppercase border-b">PR Number</th>
                      <th className="p-4 text-xs font-semibold text-gray-500 uppercase border-b">Requestor</th>
                      <th className="p-4 text-xs font-semibold text-gray-500 uppercase border-b">Date</th>
                      <th className="p-4 text-xs font-semibold text-gray-500 uppercase border-b text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ongoingPRs.map((pr) => (
                      <tr key={pr.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors cursor-pointer group">
                        <td className="p-4 font-medium text-[#0F2D52] group-hover:text-[#F4C542] transition-colors">{pr.prNumber}</td>
                        <td className="p-4 text-sm text-gray-600">{pr.requestor}</td>
                        <td className="p-4 text-sm text-gray-500">{formatPRDate(pr.date) || '—'}</td>
                        <td className="p-4 text-center">
                          <span className={`inline-block px-2.5 py-1 text-xs font-bold rounded-full ${
                            pr.status === 'Draft'          ? 'bg-gray-100 text-gray-600' :
                            pr.status === 'Processing'     ? 'bg-blue-100 text-[#0F2D52]' :
                            pr.status === 'Waiting for OR' ? 'bg-amber-100 text-amber-700' :
                            'bg-green-100 text-green-700'
                          }`}>
                            {pr.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

        </div>

        {/* Right Column (Pie Chart & Activity) */}
        <div className="flex min-w-0 flex-col space-y-4 sm:space-y-6">
          
          {/* Donut Chart — Amount by Division */}
          <div className="flex min-w-0 max-w-full shrink-0 flex-col rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-[#0F2D52] mb-2">Amount by Division</h3>
            <div className="h-72 min-h-[288px] w-full min-w-0 sm:h-80 xl:h-72">
              {(byDivision.length === 0 || !hasDivisionAmount) ? (
                <p className="text-sm text-gray-400 text-center pt-8">No amount data available</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={byDivision}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={byDivision.length > 1 ? 2 : 0}
                      cornerRadius={0}
                      stroke={byDivision.length > 1 ? '#FFFFFF' : 'none'}
                      dataKey="value"
                    >
                      {byDivision.map((_entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => {
                        const amount =
                          typeof value === 'number'
                            ? value
                            : typeof value === 'string' && value.trim() !== ''
                              ? Number(value)
                              : NaN;

                        return Number.isFinite(amount)
                          ? [formatPeso(amount), String(name)]
                          : ['', String(name)];
                      }}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Recent Purchase Requests */}
          {/* Note: no createdAt/updatedAt in the frontend type; pr.date is the only */}
          {/* available date field, so activity is sorted and labelled by PR date.   */}
          <div className="flex min-h-0 min-w-0 max-w-full flex-1 flex-col rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-[#0F2D52] mb-4">Recent Purchase Requests</h3>
            <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
              {recentPRs.length === 0 ? (
                <p className="text-sm text-gray-400 text-center pt-4">No records to display.</p>
              ) : (
                <div className="space-y-3">
                  {recentPRs.map((pr) => (
                    <div key={pr.id} className="flex min-w-0 items-start gap-3 rounded-lg border border-gray-100 p-3 transition-colors hover:bg-gray-50">
                      <div className="w-8 h-8 rounded-full bg-[#0F2D52]/5 flex items-center justify-center shrink-0 mt-0.5">
                        <FileText className="w-4 h-4 text-[#0F2D52]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex min-w-0 flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <span className="break-all text-sm font-semibold text-[#0F2D52] sm:break-words">{pr.prNumber}</span>
                          <span className={`inline-block max-w-full rounded-full px-2 py-0.5 text-xs font-bold sm:shrink-0 ${
                            pr.status === 'Completed'      ? 'bg-green-100 text-green-700' :
                            pr.status === 'Processing'     ? 'bg-blue-100 text-[#0F2D52]' :
                            pr.status === 'Waiting for OR' ? 'bg-amber-100 text-amber-700' :
                            'bg-gray-100 text-gray-600'
                          }`}>{pr.status}</span>
                        </div>
                        <p className="mt-1 break-words text-xs text-gray-500">{pr.requestor} &middot; {pr.division}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{formatPRDate(pr.date) || '—'}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
