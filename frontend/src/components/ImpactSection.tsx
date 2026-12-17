import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { RefreshCw } from 'lucide-react';
import type { ImpactStats } from '../types/index.ts';
import { formatCurrencyInr } from '../api/client.ts';

interface ImpactSectionProps {
  impact: ImpactStats | null;
  loading: boolean;
  onRefresh?: () => void;
  compact?: boolean;
}

const STATUS_COLORS: Record<string, string> = {
  Available: '#15803D',
  Reserved: '#D97706',
  Approved: '#166534',
  'Volunteer Assigned': '#0F766E',
  'Picked Up': '#2563EB',
  Delivered: '#0284C7',
  Distributed: '#16A34A',
  Rejected: '#DC2626',
  Expired: '#94A3B8',
};

export function ImpactSection({
  impact,
  loading,
  onRefresh,
  compact = false,
}: ImpactSectionProps) {
  if (loading && !impact) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-24 bg-[#EFF4F0] rounded-lg border border-[#DCE5DE]" />
        ))}
      </div>
    );
  }

  if (!impact) {
    return (
      <div className="p-6 bg-white border border-[#DCE5DE] rounded-lg text-sm text-[#4B5D51]">
        Unable to load impact metrics right now.
      </div>
    );
  }

  const kpis = [
    {
      label: 'Raw Food Saved',
      value: `${impact.totalRawFoodSavedKg} kg`,
      sub:
        impact.totalRawPacksSaved > 0
          ? `+ ${impact.totalRawPacksSaved} packs distributed`
          : 'Approved & distributed raw food',
    },
    {
      label: 'Cooked Meals Distributed',
      value: impact.totalCookedMealsDistributed.toLocaleString('en-IN'),
      sub: 'Final-inspection approved meals',
    },
    {
      label: 'Completed Donations',
      value: String(impact.completedDonations),
      sub: `Out of ${impact.totalDonations} total records`,
    },
    {
      label: 'Verified Donors',
      value: String(impact.verifiedDonors),
      sub: 'Restaurants, caterers & grocers',
    },
    {
      label: 'Verified NGOs',
      value: String(impact.verifiedNgos),
      sub: 'Community kitchens & elder homes',
    },
    {
      label: 'Simulated Meal Sponsorships',
      value: `${impact.totalSponsoredMeals} meals`,
      sub: `${formatCurrencyInr(impact.totalSponsoredAmountInr)} (${impact.simulatedSponsorshipsCount} simulated records)`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className={compact ? 'text-xl font-bold text-[#111C15]' : 'text-3xl font-bold text-[#111C15]'}>
            Live Redistribution Impact
          </h2>
          <p className="text-sm text-[#4B5D51] mt-1 max-w-2xl">
            Every figure below is computed dynamically from simulated localStorage records. Only
            donations that pass final NGO inspection and reach Distributed status count toward food
            saved and meals distributed.
          </p>
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#111C15] bg-white border border-[#DCE5DE] rounded-lg hover:bg-[#F2F6F2] transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Data</span>
          </button>
        )}
      </div>

      {/* 6 Dynamic KPI cells */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((item) => (
          <div
            key={item.label}
            className="bg-white border border-[#DCE5DE] rounded-lg p-5 flex flex-col justify-between"
          >
            <span className="text-xs font-medium text-[#4B5D51]">{item.label}</span>
            <span className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#111C15]">
              {item.value}
            </span>
            <span className="mt-1.5 text-xs text-[#64756A]">{item.sub}</span>
          </div>
        ))}
      </div>

      {/* Two side-by-side analytical charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DCE5DE] rounded-lg p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-[#111C15]">
              Donation Status Distribution
            </h3>
            <p className="text-xs text-[#4B5D51] mt-0.5">
              Live count of donations across all lifecycle states
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={impact.statusDistribution}
                margin={{ top: 8, right: 12, left: -16, bottom: 28 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE7" vertical={false} />
                <XAxis
                  dataKey="status"
                  tick={{ fontSize: 11, fill: '#4B5D51' }}
                  angle={-25}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4B5D51' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #DCE5DE',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Donations" radius={[4, 4, 0, 0]}>
                  {impact.statusDistribution.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={STATUS_COLORS[entry.status] || '#15803D'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#DCE5DE] rounded-lg p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-[#111C15]">
              Raw vs. Cooked Food Donations
            </h3>
            <p className="text-xs text-[#4B5D51] mt-0.5">
              Total posted donations compared with approved distributed completions
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={impact.rawVsCooked}
                margin={{ top: 8, right: 12, left: -16, bottom: 12 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE7" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#111C15' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4B5D51' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #DCE5DE',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="total" name="Total Listed" fill="#86EFAC" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="completed"
                  name="Completed & Distributed"
                  fill="#15803D"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
