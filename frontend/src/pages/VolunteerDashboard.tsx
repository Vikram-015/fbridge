import React, { useEffect, useState, useCallback } from 'react';
import {
  Truck,
  ClipboardList,
  KeyRound,
  PackageCheck,
  History,
  MessageSquareWarning,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { DashboardLayout, SidebarItem } from '../components/DashboardLayout.tsx';
import { DonationStatusLabel, FeedbackBanner } from '../components/StatusText.tsx';
import { ComplaintPanel } from '../components/ComplaintPanel.tsx';
import { apiRequest, formatDateTime } from '../api/client.ts';
import type { Donation, User } from '../types/index.ts';

interface VolunteerDashboardProps {
  user: User;
  token: string;
  onGoHome: () => void;
  onLogout: () => void;
  onRefreshUser: () => void;
  onImpactChanged: () => void;
}

export function VolunteerDashboard({
  user,
  token,
  onGoHome,
  onLogout,
  onRefreshUser,
  onImpactChanged,
}: VolunteerDashboardProps) {
  const [activeTab, setActiveTab] = useState('available');
  const [availableTasks, setAvailableTasks] = useState<Donation[]>([]);
  const [myTasks, setMyTasks] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [pickupCodes, setPickupCodes] = useState<Record<string, string>>({});
  const [deliveryCodes, setDeliveryCodes] = useState<Record<string, string>>({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [availRes, mineRes] = await Promise.all([
        apiRequest<{ donations: Donation[] }>('/api/donations?scope=available', { token }),
        apiRequest<{ donations: Donation[] }>('/api/donations', { token }),
      ]);
      setAvailableTasks(availRes.donations);
      setMyTasks(mineRes.donations);
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to load volunteer tasks.',
      });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAcceptTask = async (donationId: string) => {
    setBanner(null);
    setAcceptingId(donationId);
    try {
      const res = await apiRequest<{ message: string }>(`/api/donations/${donationId}/accept-task`, {
        method: 'POST',
        token,
      });
      setBanner({ type: 'success', message: res.message });
      await loadAll();
      onImpactChanged();
      setActiveTab('pickup-verify');
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not accept delivery task.',
      });
    } finally {
      setAcceptingId(null);
    }
  };

  const handleVerifyPickup = async (e: React.FormEvent, donationId: string) => {
    e.preventDefault();
    setBanner(null);
    setVerifyingId(donationId);
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/donations/${donationId}/verify-pickup`,
        {
          method: 'POST',
          token,
          body: { code: pickupCodes[donationId] || '' },
        }
      );
      setBanner({ type: 'success', message: res.message });
      setPickupCodes((prev) => ({ ...prev, [donationId]: '' }));
      await loadAll();
      onImpactChanged();
      setActiveTab('delivery-verify');
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Pickup code verification failed.',
      });
    } finally {
      setVerifyingId(null);
    }
  };

  const handleVerifyDelivery = async (e: React.FormEvent, donationId: string) => {
    e.preventDefault();
    setBanner(null);
    setVerifyingId(donationId);
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/donations/${donationId}/verify-delivery`,
        {
          method: 'POST',
          token,
          body: { code: deliveryCodes[donationId] || '' },
        }
      );
      setBanner({ type: 'success', message: res.message });
      setDeliveryCodes((prev) => ({ ...prev, [donationId]: '' }));
      await loadAll();
      onImpactChanged();
      setActiveTab('history');
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Delivery code verification failed.',
      });
    } finally {
      setVerifyingId(null);
    }
  };

  const assignedActive = myTasks.filter(
    (d) => d.status === 'Volunteer Assigned' || d.status === 'Picked Up'
  );
  const awaitingPickup = myTasks.filter((d) => d.status === 'Volunteer Assigned');
  const awaitingDelivery = myTasks.filter((d) => d.status === 'Picked Up');
  const completedTasks = myTasks.filter(
    (d) => d.status === 'Delivered' || d.status === 'Distributed'
  );

  const sidebarItems: SidebarItem[] = [
    { id: 'available', label: 'Available Tasks', icon: Truck, count: availableTasks.length },
    { id: 'assigned', label: 'Assigned Tasks', icon: ClipboardList, count: assignedActive.length },
    { id: 'pickup-verify', label: 'Pickup Verification', icon: KeyRound, count: awaitingPickup.length },
    {
      id: 'delivery-verify',
      label: 'Delivery Verification',
      icon: PackageCheck,
      count: awaitingDelivery.length,
    },
    { id: 'history', label: 'Delivery History', icon: History, count: completedTasks.length },
    { id: 'complaints', label: 'Submit Complaint', icon: MessageSquareWarning },
  ];

  return (
    <DashboardLayout
      user={user}
      roleTitle="Volunteer Dashboard"
      items={sidebarItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onGoHome={onGoHome}
      onLogout={onLogout}
      onRefreshUser={onRefreshUser}
    >
      {banner && (
        <FeedbackBanner
          type={banner.type}
          message={banner.message}
          onDismiss={() => setBanner(null)}
        />
      )}

      {/* Top KPI summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Available Tasks', value: availableTasks.length, sub: 'NGO-approved pickups' },
          { label: 'Awaiting Pickup', value: awaitingPickup.length, sub: 'Needs Donor QR code' },
          { label: 'In Transit', value: awaitingDelivery.length, sub: 'Needs NGO Delivery code' },
          { label: 'Completed Deliveries', value: completedTasks.length, sub: 'Delivered or Distributed' },
        ].map((card) => (
          <div key={card.label} className="bg-white border border-[#DCE5DE] rounded-xl p-5">
            <p className="text-xs font-medium text-[#4B5D51]">{card.label}</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#111C15]">
              {card.value}
            </p>
            <p className="text-xs text-[#64756A] mt-1">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* TAB: AVAILABLE DELIVERY TASKS */}
      {activeTab === 'available' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#DCE5DE] rounded-xl p-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#111C15]">Available Delivery Tasks</h2>
              <p className="text-xs text-[#4B5D51] mt-0.5">
                Approved by NGO initial inspection and ready for pickup. Only one volunteer can
                accept each task.
              </p>
            </div>
            <button
              type="button"
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111C15] border border-[#DCE5DE] rounded-lg hover:bg-[#F2F6F2]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {loading ? (
            <div className="bg-white border border-[#DCE5DE] rounded-xl p-8 text-center text-sm text-[#4B5D51]">
              Loading available tasks...
            </div>
          ) : availableTasks.length === 0 ? (
            <div className="bg-white border border-[#DCE5DE] rounded-xl p-8 text-center text-sm text-[#4B5D51]">
              No approved delivery tasks are waiting for a volunteer right now.
            </div>
          ) : (
            <div className="space-y-4">
              {availableTasks.map((d) => (
                <div key={d._id} className="bg-white border border-[#DCE5DE] rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-[#111C15]">{d.foodName}</h3>
                      <p className="text-xs text-[#4B5D51] mt-0.5">
                        Quantity:{' '}
                        <strong className="font-mono text-[#111C15]">
                          {d.quantity} {d.unit}
                        </strong>{' '}
                        · Deadline:{' '}
                        <strong className="font-mono text-[#111C15]">
                          {formatDateTime(d.deadline)}
                        </strong>
                      </p>
                    </div>
                    <DonationStatusLabel status={d.status} />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#E5ECE7] text-xs">
                    <div>
                      <span className="text-[#64756A] block">Donor Pickup Location</span>
                      <span className="font-semibold text-[#111C15]">
                        {d.donor?.organisationName || d.donor?.name}
                      </span>
                      <span className="block text-[#4B5D51] mt-0.5">
                        {d.pickupAddress}, {d.city}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64756A] block">NGO Drop-off Location</span>
                      <span className="font-semibold text-[#111C15]">
                        {d.ngo?.organisationName || d.ngo?.name}
                      </span>
                      <span className="block text-[#4B5D51] mt-0.5">
                        {d.ngo?.address || d.city}
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={!user.verified || acceptingId === d._id}
                      onClick={() => handleAcceptTask(d._id)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-lg transition-colors"
                    >
                      {acceptingId === d._id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Accept Delivery Task</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: ASSIGNED TASKS */}
      {activeTab === 'assigned' && (
        <div className="bg-white border border-[#DCE5DE] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DCE5DE]">
            <h2 className="text-base font-bold text-[#111C15]">My Active Assigned Tasks</h2>
          </div>
          {assignedActive.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#4B5D51]">
              You have no active delivery tasks right now. Browse Available Tasks to accept one.
            </div>
          ) : (
            <div className="divide-y divide-[#DCE5DE]">
              {assignedActive.map((d) => (
                <div key={d._id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <h3 className="text-sm font-bold text-[#111C15]">{d.foodName}</h3>
                      <DonationStatusLabel status={d.status} />
                    </div>
                    <p className="text-xs text-[#4B5D51]">
                      From: <strong>{d.pickupAddress}</strong> → To:{' '}
                      <strong>{d.ngo?.organisationName || d.ngo?.name}</strong> (
                      {d.ngo?.address || d.city})
                    </p>
                    <p className="text-xs font-mono text-[#64756A]">
                      {d.quantity} {d.unit} · Deadline: {formatDateTime(d.deadline)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveTab(
                        d.status === 'Volunteer Assigned' ? 'pickup-verify' : 'delivery-verify'
                      )
                    }
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg whitespace-nowrap shrink-0"
                  >
                    {d.status === 'Volunteer Assigned'
                      ? 'Enter Pickup Code'
                      : 'Enter Delivery Code'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: PICKUP VERIFICATION */}
      {activeTab === 'pickup-verify' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#DCE5DE] rounded-xl p-6">
            <h2 className="text-lg font-bold text-[#111C15]">Pickup QR Code Verification</h2>
            <p className="text-sm text-[#4B5D51] mt-1">
              Ask the Donor to generate their Pickup QR Code and enter the confirmation code manually
              below. The simulated verification checks assignment, status, and deadline, then
              invalidates the code after use.
            </p>
          </div>

          {awaitingPickup.length === 0 ? (
            <div className="bg-white border border-[#DCE5DE] rounded-xl p-8 text-center text-sm text-[#4B5D51]">
              No assigned tasks are awaiting pickup verification.
            </div>
          ) : (
            awaitingPickup.map((d) => (
              <form
                key={d._id}
                onSubmit={(e) => handleVerifyPickup(e, d._id)}
                className="bg-white border border-[#DCE5DE] rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#111C15]">{d.foodName}</h3>
                    <p className="text-xs text-[#4B5D51] mt-0.5">
                      Donor: <strong>{d.donor?.name}</strong> · Pickup: {d.pickupAddress} ·{' '}
                      <span className="font-mono">
                        {d.quantity} {d.unit}
                      </span>
                    </p>
                    <p className="text-xs text-[#64756A] mt-0.5">
                      NGO Destination: {d.ngo?.organisationName || d.ngo?.name} · Deadline:{' '}
                      <span className="font-mono">{formatDateTime(d.deadline)}</span>
                    </p>
                  </div>
                  <DonationStatusLabel status={d.status} />
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 pt-2 border-t border-[#E5ECE7]">
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                      Donor Pickup Confirmation Code
                    </label>
                    <input
                      type="text"
                      required
                      value={pickupCodes[d._id] || ''}
                      onChange={(e) =>
                        setPickupCodes((prev) => ({ ...prev, [d._id]: e.target.value }))
                      }
                      placeholder="e.g., FB-PK-DEMO1"
                      className="w-full px-3.5 py-2.5 text-sm font-mono uppercase border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!user.verified || verifyingId === d._id}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {verifyingId === d._id && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Verify Pickup</span>
                  </button>
                </div>
              </form>
            ))
          )}
        </div>
      )}

      {/* TAB: DELIVERY VERIFICATION */}
      {activeTab === 'delivery-verify' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#DCE5DE] rounded-xl p-6">
            <h2 className="text-lg font-bold text-[#111C15]">Delivery QR Code Verification</h2>
            <p className="text-sm text-[#4B5D51] mt-1">
              Upon arriving at the NGO drop-off location, enter the single-use Delivery Confirmation
              Code generated by the NGO to mark the batch as Delivered.
            </p>
          </div>

          {awaitingDelivery.length === 0 ? (
            <div className="bg-white border border-[#DCE5DE] rounded-xl p-8 text-center text-sm text-[#4B5D51]">
              No picked-up deliveries are currently awaiting drop-off verification.
            </div>
          ) : (
            awaitingDelivery.map((d) => (
              <form
                key={d._id}
                onSubmit={(e) => handleVerifyDelivery(e, d._id)}
                className="bg-white border border-[#DCE5DE] rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#111C15]">{d.foodName}</h3>
                    <p className="text-xs text-[#4B5D51] mt-0.5">
                      Deliver To: <strong>{d.ngo?.organisationName || d.ngo?.name}</strong> (
                      {d.ngo?.address || d.city})
                    </p>
                    <p className="text-xs font-mono text-[#64756A] mt-0.5">
                      {d.quantity} {d.unit} · Deadline: {formatDateTime(d.deadline)}
                    </p>
                  </div>
                  <DonationStatusLabel status={d.status} />
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 pt-2 border-t border-[#E5ECE7]">
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                      NGO Delivery Confirmation Code
                    </label>
                    <input
                      type="text"
                      required
                      value={deliveryCodes[d._id] || ''}
                      onChange={(e) =>
                        setDeliveryCodes((prev) => ({ ...prev, [d._id]: e.target.value }))
                      }
                      placeholder="e.g., FB-DL-XXXXXX"
                      className="w-full px-3.5 py-2.5 text-sm font-mono uppercase border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!user.verified || verifyingId === d._id}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {verifyingId === d._id && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Verify Delivery</span>
                  </button>
                </div>
              </form>
            ))
          )}
        </div>
      )}

      {/* TAB: COMPLETED DELIVERIES & HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-white border border-[#DCE5DE] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DCE5DE]">
            <h2 className="text-base font-bold text-[#111C15]">
              Completed Deliveries &amp; History
            </h2>
          </div>
          {completedTasks.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#4B5D51]">
              No completed deliveries recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE5DE] bg-[#F8FAF8] text-xs font-medium text-[#4B5D51]">
                    <th className="py-3 px-4">Food Item</th>
                    <th className="py-3 px-4 text-right">Quantity</th>
                    <th className="py-3 px-4">Route (Donor → NGO)</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5DE] text-sm">
                  {completedTasks.map((d) => (
                    <tr key={d._id}>
                      <td className="py-3 px-4 font-semibold text-[#111C15]">{d.foodName}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {d.quantity} {d.unit}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#4B5D51]">
                        {d.donor?.name} → {d.ngo?.organisationName || d.ngo?.name}
                      </td>
                      <td className="py-3 px-4">
                        <DonationStatusLabel status={d.status} />
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#64756A]">
                        {formatDateTime(d.updatedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'complaints' && <ComplaintPanel token={token} />}
    </DashboardLayout>
  );
}
