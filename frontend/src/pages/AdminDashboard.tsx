import React, { useEffect, useState, useCallback } from 'react';
import {
  BarChart3,
  UserCheck,
  Package,
  HeartHandshake,
  MessageSquareWarning,
  RefreshCw,
} from 'lucide-react';
import { DashboardLayout, SidebarItem } from '../components/DashboardLayout.tsx';
import { DonationStatusLabel, FeedbackBanner } from '../components/StatusText.tsx';
import { ImpactSection } from '../components/ImpactSection.tsx';
import { apiRequest, formatCurrencyInr, formatDateTime } from '../api/client.ts';
import type { Complaint, Donation, ImpactStats, Sponsorship, User } from '../types/index.ts';

interface AdminDashboardProps {
  user: User;
  token: string;
  onGoHome: () => void;
  onLogout: () => void;
  onImpactChanged: () => void;
}

interface AdminSummary {
  totalUsers: number;
  totalDonors: number;
  totalNgos: number;
  totalVolunteers: number;
  pendingVerifications: number;
  impact: ImpactStats;
}

export function AdminDashboard({
  user,
  token,
  onGoHome,
  onLogout,
  onImpactChanged,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [sponsorships, setSponsorships] = useState<Sponsorship[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [userFilter, setUserFilter] = useState<'pending' | 'all' | 'donor' | 'ngo' | 'volunteer'>(
    'pending'
  );
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [resolutionDrafts, setResolutionDrafts] = useState<Record<string, string>>({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, usersRes, donRes, sponRes, compRes] = await Promise.all([
        apiRequest<{ summary: AdminSummary }>('/api/admin/overview', { token }),
        apiRequest<{ users: User[] }>('/api/admin/users', { token }),
        apiRequest<{ donations: Donation[] }>('/api/donations', { token }),
        apiRequest<{ sponsorships: Sponsorship[] }>('/api/sponsorships', { token }),
        apiRequest<{ complaints: Complaint[] }>('/api/complaints', { token }),
      ]);
      setSummary(ovRes.summary);
      setUsers(usersRes.users);
      setDonations(donRes.donations);
      setSponsorships(sponRes.sponsorships);
      setComplaints(compRes.complaints);
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to load administrator data.',
      });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleToggleVerify = async (targetUserId: string, verified: boolean) => {
    setBanner(null);
    try {
      const res = await apiRequest<{ message: string }>(`/api/admin/users/${targetUserId}/verify`, {
        method: 'PATCH',
        token,
        body: { verified },
      });
      setBanner({ type: 'success', message: res.message });
      await loadAll();
      onImpactChanged();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not update verification status.',
      });
    }
  };

  const handleResolveComplaint = async (complaintId: string) => {
    setBanner(null);
    const resolution = resolutionDrafts[complaintId] || '';
    try {
      const res = await apiRequest<{ message: string }>(`/api/complaints/${complaintId}/resolve`, {
        method: 'PATCH',
        token,
        body: { resolution },
      });
      setBanner({ type: 'success', message: res.message });
      setResolutionDrafts((prev) => ({ ...prev, [complaintId]: '' }));
      await loadAll();
      onImpactChanged();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not resolve complaint.',
      });
    }
  };

  const pendingUsersCount = users.filter((u) => !u.verified && u.role !== 'admin').length;
  const openComplaintsCount = complaints.filter((c) => c.status === 'Open').length;

  const sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'Platform Statistics', icon: BarChart3 },
    { id: 'verify', label: 'Verify User Accounts', icon: UserCheck, count: pendingUsersCount },
    { id: 'donations', label: 'Monitor All Donations', icon: Package, count: donations.length },
    { id: 'sponsorships', label: 'Sponsorship Records', icon: HeartHandshake, count: sponsorships.length },
    { id: 'complaints', label: 'Manage Complaints', icon: MessageSquareWarning, count: openComplaintsCount },
  ];

  const filteredUsers = users.filter((u) => {
    if (userFilter === 'pending') return !u.verified && u.role !== 'admin';
    if (userFilter === 'all') return true;
    return u.role === userFilter;
  });

  const filteredDonations = donations.filter((d) =>
    statusFilter === 'All' ? true : d.status === statusFilter
  );

  return (
    <DashboardLayout
      user={user}
      roleTitle="Administrator Dashboard"
      items={sidebarItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onGoHome={onGoHome}
      onLogout={onLogout}
    >
      {banner && (
        <FeedbackBanner
          type={banner.type}
          message={banner.message}
          onDismiss={() => setBanner(null)}
        />
      )}

      {/* TAB: OVERVIEW & PLATFORM STATISTICS */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Users', value: summary?.totalUsers ?? '—' },
              { label: 'Total Donors', value: summary?.totalDonors ?? '—' },
              { label: 'Total NGOs', value: summary?.totalNgos ?? '—' },
              { label: 'Total Volunteers', value: summary?.totalVolunteers ?? '—' },
              { label: 'Pending Verifications', value: summary?.pendingVerifications ?? '—' },
            ].map((item) => (
              <div key={item.label} className="bg-white border border-[#DCE5DE] rounded-xl p-5">
                <p className="text-xs font-medium text-[#4B5D51]">{item.label}</p>
                <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#111C15]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <ImpactSection
            impact={summary?.impact || null}
            loading={loading}
            onRefresh={loadAll}
            compact
          />
        </div>
      )}

      {/* TAB: VERIFY USER ACCOUNTS */}
      {activeTab === 'verify' && (
        <div className="bg-white border border-[#DCE5DE] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DCE5DE] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#111C15]">User Account Verification</h2>
              <p className="text-xs text-[#4B5D51]">
                Approve newly registered Donors, NGOs, and Volunteers to unlock operational actions.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-[#F2F6F2] rounded-lg">
                {(
                  [
                    ['pending', `Pending (${pendingUsersCount})`],
                    ['all', 'All Users'],
                    ['donor', 'Donors'],
                    ['ngo', 'NGOs'],
                    ['volunteer', 'Volunteers'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setUserFilter(key)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      userFilter === key
                        ? 'bg-white text-[#111C15] shadow-xs'
                        : 'text-[#4B5D51] hover:text-[#111C15]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={loadAll}
                className="p-2 text-[#4B5D51] border border-[#DCE5DE] rounded-lg hover:bg-[#F2F6F2]"
                aria-label="Refresh users"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#4B5D51]">
              No accounts match this filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE5DE] bg-[#F8FAF8] text-xs font-medium text-[#4B5D51]">
                    <th className="py-3 px-4">User / Organisation</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">City</th>
                    <th className="py-3 px-4">Facility / Dietary Info</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5DE] text-sm">
                  {filteredUsers.map((u) => (
                    <tr key={u._id} className="hover:bg-[#F8FAF8]">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#111C15]">{u.name}</p>
                        <p className="text-xs font-mono text-[#64756A]">{u.email}</p>
                        {u.organisationName && (
                          <p className="text-xs text-[#4B5D51]">{u.organisationName}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs capitalize font-medium text-[#111C15]">
                        {u.role}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#4B5D51]">{u.city}</td>
                      <td className="py-3 px-4 text-xs text-[#4B5D51]">
                        {u.role === 'ngo' ? (
                          <span>
                            Kitchen: <strong>{u.kitchen.hasCookingFacilities ? 'Yes' : 'No'}</strong>
                            {u.dietary.vegetarianOnly ? ' · Veg Only' : ''}
                            {u.dietary.lowSalt ? ' · Low Salt' : ''}
                          </span>
                        ) : (
                          <span>—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold">
                        {u.verified ? (
                          <span className="text-[#15803D]">Verified</span>
                        ) : (
                          <span className="text-[#B45309]">Pending</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {u.role === 'admin' ? (
                          <span className="text-xs text-[#64756A]">System Admin</span>
                        ) : u.verified ? (
                          <button
                            type="button"
                            onClick={() => handleToggleVerify(u._id, false)}
                            className="px-3 py-1.5 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] hover:bg-[#FEE2E2] rounded-md"
                          >
                            Revoke
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleVerify(u._id, true)}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md"
                          >
                            Verify Account
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: MONITOR ALL DONATIONS */}
      {activeTab === 'donations' && (
        <div className="bg-white border border-[#DCE5DE] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DCE5DE] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#111C15]">Monitor All Platform Donations</h2>
              <p className="text-xs text-[#4B5D51]">
                Full audit view across donors, NGOs, volunteers, inspections, and expiry enforcement.
              </p>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-[#DCE5DE] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            >
              {[
                'All',
                'Available',
                'Reserved',
                'Approved',
                'Volunteer Assigned',
                'Picked Up',
                'Delivered',
                'Distributed',
                'Rejected',
                'Expired',
              ].map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DCE5DE] bg-[#F8FAF8] text-xs font-medium text-[#4B5D51]">
                  <th className="py-3 px-4">Food Item</th>
                  <th className="py-3 px-4 text-right">Qty</th>
                  <th className="py-3 px-4">Donor</th>
                  <th className="py-3 px-4">NGO / Volunteer</th>
                  <th className="py-3 px-4">Deadline</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5DE] text-sm">
                {filteredDonations.map((d) => (
                  <tr key={d._id} className="hover:bg-[#F8FAF8]">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#111C15]">{d.foodName}</p>
                      <p className="text-xs text-[#64756A] capitalize">
                        {d.type} · {d.category} · {d.city}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {d.quantity} {d.unit}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4B5D51]">{d.donor?.name || '—'}</td>
                    <td className="py-3 px-4 text-xs text-[#4B5D51]">
                      <p>{d.ngo ? d.ngo.organisationName || d.ngo.name : 'Unclaimed'}</p>
                      {d.volunteer && <p className="text-[#64756A]">Vol: {d.volunteer.name}</p>}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#64756A] whitespace-nowrap">
                      {formatDateTime(d.deadline)}
                    </td>
                    <td className="py-3 px-4">
                      <DonationStatusLabel status={d.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: SPONSORSHIP RECORDS */}
      {activeTab === 'sponsorships' && (
        <div className="bg-white border border-[#DCE5DE] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DCE5DE]">
            <h2 className="text-base font-bold text-[#111C15]">
              Simulated Meal Sponsorship Records
            </h2>
            <p className="text-xs text-[#4B5D51]">
              Academic simulation log only — no financial transactions are processed.
            </p>
          </div>
          {sponsorships.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#4B5D51]">No sponsorship records yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE5DE] bg-[#F8FAF8] text-xs font-medium text-[#4B5D51]">
                    <th className="py-3 px-4">Reference ID</th>
                    <th className="py-3 px-4">Donor</th>
                    <th className="py-3 px-4">Beneficiary NGO</th>
                    <th className="py-3 px-4 text-right">Meals</th>
                    <th className="py-3 px-4 text-right">Simulated Amount</th>
                    <th className="py-3 px-4">Recorded At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5DE] text-sm">
                  {sponsorships.map((s) => (
                    <tr key={s._id}>
                      <td className="py-3 px-4 font-mono text-xs text-[#111C15]">
                        {s.referenceId}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#4B5D51]">{s.donor?.name}</td>
                      <td className="py-3 px-4 text-xs text-[#111C15]">
                        {s.ngo?.organisationName || s.ngo?.name}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{s.meals}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#15803D]">
                        {formatCurrencyInr(s.amount)}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#64756A]">
                        {formatDateTime(s.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: MANAGE COMPLAINTS */}
      {activeTab === 'complaints' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#DCE5DE] rounded-xl p-6">
            <h2 className="text-base font-bold text-[#111C15]">
              User Complaints &amp; Feedback Queue
            </h2>
            <p className="text-xs text-[#4B5D51] mt-0.5">
              Review open issues submitted by Donors, NGOs, and Volunteers and record resolution
              details.
            </p>
          </div>

          {complaints.length === 0 ? (
            <div className="bg-white border border-[#DCE5DE] rounded-xl p-8 text-center text-sm text-[#4B5D51]">
              No complaints submitted.
            </div>
          ) : (
            complaints.map((c) => (
              <div key={c._id} className="bg-white border border-[#DCE5DE] rounded-xl p-6 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#111C15]">{c.subject}</h3>
                    <p className="text-xs text-[#4B5D51] mt-0.5">
                      Submitted by <strong>{c.user?.name}</strong> ({c.user?.role}) ·{' '}
                      <span className="font-mono">{formatDateTime(c.createdAt)}</span>
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      c.status === 'Resolved' ? 'text-[#15803D]' : 'text-[#B45309]'
                    }`}
                  >
                    {c.status}
                  </span>
                </div>

                <p className="text-sm text-[#37473D]">{c.message}</p>

                {c.status === 'Resolved' ? (
                  <div className="p-3.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg text-xs text-[#14532D]">
                    <p className="font-semibold">Resolution Details:</p>
                    <p className="mt-0.5">{c.resolution}</p>
                    {c.resolvedAt && (
                      <p className="mt-1 font-mono text-[#166534]">
                        Resolved: {formatDateTime(c.resolvedAt)}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="pt-3 border-t border-[#E5ECE7] flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={resolutionDrafts[c._id] || ''}
                      onChange={(e) =>
                        setResolutionDrafts((prev) => ({ ...prev, [c._id]: e.target.value }))
                      }
                      placeholder="Enter resolution notes (min 5 characters)..."
                      className="flex-1 px-3.5 py-2 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                    <button
                      type="button"
                      onClick={() => handleResolveComplaint(c._id)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg whitespace-nowrap shrink-0"
                    >
                      Mark as Resolved
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
