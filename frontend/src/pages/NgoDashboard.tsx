import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  Wheat,
  UtensilsCrossed,
  ClipboardCheck,
  QrCode,
  PackageCheck,
  ShoppingBasket,
  History,
  MessageSquareWarning,
  AlertTriangle,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { DashboardLayout, SidebarItem } from '../components/DashboardLayout.tsx';
import {
  DonationStatusLabel,
  FeedbackBanner,
  MatchStatusLabel,
} from '../components/StatusText.tsx';
import { ComplaintPanel } from '../components/ComplaintPanel.tsx';
import { apiRequest, formatCurrencyInr, formatDateTime } from '../api/client.ts';
import type { Donation, FoodRequest, Sponsorship, User } from '../types/index.ts';

interface NgoDashboardProps {
  user: User;
  token: string;
  onGoHome: () => void;
  onLogout: () => void;
  onRefreshUser: () => void;
  onImpactChanged: () => void;
}

export function NgoDashboard({
  user,
  token,
  onGoHome,
  onLogout,
  onRefreshUser,
  onImpactChanged,
}: NgoDashboardProps) {
  const [activeTab, setActiveTab] = useState('browse');
  const [availableDonations, setAvailableDonations] = useState<Donation[]>([]);
  const [myDonations, setMyDonations] = useState<Donation[]>([]);
  const [myRequests, setMyRequests] = useState<FoodRequest[]>([]);
  const [sponsorships, setSponsorships] = useState<Sponsorship[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [matchFilter, setMatchFilter] = useState<string>('All');
  const [reservingId, setReservingId] = useState<string | null>(null);
  const [qrGeneratingId, setQrGeneratingId] = useState<string | null>(null);

  // Initial inspection inline forms state keyed by donationId
  const [initialForms, setInitialForms] = useState<
    Record<
      string,
      {
        notes: string;
        packagingIntact: boolean;
        storageAppropriate: boolean;
        labellingVerified: boolean;
        deadlineValid: boolean;
        allergenChecked: boolean;
      }
    >
  >({});
  const [inspectingId, setInspectingId] = useState<string | null>(null);

  // Final inspection inline forms state keyed by donationId
  const [finalForms, setFinalForms] = useState<
    Record<
      string,
      {
        notes: string;
        containerSealed: boolean;
        temperatureAcceptable: boolean;
        quantityMatched: boolean;
        visualCheckPassed: boolean;
      }
    >
  >({});

  // Grocery requirement creation form
  const [reqForm, setReqForm] = useState({
    item: '',
    quantity: '',
    unit: 'kg' as 'kg' | 'packs',
    city: user.city,
    dietaryRequirements: 'Vegetarian, Low Salt',
    notes: '',
  });
  const [reqSubmitting, setReqSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [availRes, mineRes, reqRes, sponRes] = await Promise.all([
        apiRequest<{ donations: Donation[] }>('/api/donations?scope=available', { token }),
        apiRequest<{ donations: Donation[] }>('/api/donations', { token }),
        apiRequest<{ requests: FoodRequest[] }>('/api/requests?mine=true', { token }),
        apiRequest<{ sponsorships: Sponsorship[] }>('/api/sponsorships', { token }),
      ]);
      setAvailableDonations(availRes.donations);
      setMyDonations(mineRes.donations);
      setMyRequests(reqRes.requests);
      setSponsorships(sponRes.sponsorships);
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to load NGO dashboard data.',
      });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const getInitialForm = (id: string) =>
    initialForms[id] || {
      notes: '',
      packagingIntact: true,
      storageAppropriate: true,
      labellingVerified: true,
      deadlineValid: true,
      allergenChecked: true,
    };

  const getFinalForm = (id: string) =>
    finalForms[id] || {
      notes: '',
      containerSealed: true,
      temperatureAcceptable: true,
      quantityMatched: true,
      visualCheckPassed: true,
    };

  const handleReserve = async (donationId: string) => {
    setBanner(null);
    setReservingId(donationId);
    try {
      const res = await apiRequest<{ message: string }>(`/api/donations/${donationId}/reserve`, {
        method: 'POST',
        token,
      });
      setBanner({ type: 'success', message: res.message });
      await loadAll();
      onImpactChanged();
      setActiveTab('initial-inspection');
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Reservation failed.',
      });
    } finally {
      setReservingId(null);
    }
  };

  const handleInitialInspection = async (donationId: string, decision: 'Approved' | 'Rejected') => {
    setBanner(null);
    setInspectingId(donationId);
    const form = getInitialForm(donationId);
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/donations/${donationId}/initial-inspection`,
        {
          method: 'POST',
          token,
          body: {
            decision,
            notes: form.notes,
            checklist: {
              packagingIntact: form.packagingIntact,
              storageAppropriate: form.storageAppropriate,
              labellingVerified: form.labellingVerified,
              deadlineValid: form.deadlineValid,
              allergenChecked: form.allergenChecked,
            },
          },
        }
      );
      setBanner({ type: 'success', message: res.message });
      await loadAll();
      onImpactChanged();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Initial inspection submission failed.',
      });
    } finally {
      setInspectingId(null);
    }
  };

  const handleGenerateDeliveryQr = async (donationId: string) => {
    setBanner(null);
    setQrGeneratingId(donationId);
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/donations/${donationId}/generate-delivery-code`,
        { method: 'POST', token }
      );
      setBanner({ type: 'success', message: res.message });
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to generate delivery QR code.',
      });
    } finally {
      setQrGeneratingId(null);
    }
  };

  const handleFinalInspection = async (donationId: string, decision: 'Approved' | 'Rejected') => {
    setBanner(null);
    setInspectingId(donationId);
    const form = getFinalForm(donationId);
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/donations/${donationId}/final-inspection`,
        {
          method: 'POST',
          token,
          body: {
            decision,
            notes: form.notes,
            checklist: {
              containerSealed: form.containerSealed,
              temperatureAcceptable: form.temperatureAcceptable,
              quantityMatched: form.quantityMatched,
              visualCheckPassed: form.visualCheckPassed,
            },
          },
        }
      );
      setBanner({ type: 'success', message: res.message });
      await loadAll();
      onImpactChanged();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Final inspection submission failed.',
      });
    } finally {
      setInspectingId(null);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    setReqSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/requests', {
        method: 'POST',
        token,
        body: {
          item: reqForm.item,
          quantity: Number(reqForm.quantity),
          unit: reqForm.unit,
          city: reqForm.city,
          dietaryRequirements: reqForm.dietaryRequirements
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          notes: reqForm.notes,
        },
      });
      setBanner({ type: 'success', message: res.message });
      setReqForm({
        item: '',
        quantity: '',
        unit: 'kg',
        city: user.city,
        dietaryRequirements: 'Vegetarian, Low Salt',
        notes: '',
      });
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to publish grocery requirement.',
      });
    } finally {
      setReqSubmitting(false);
    }
  };

  const handleCloseRequest = async (requestId: string) => {
    setBanner(null);
    try {
      const res = await apiRequest<{ message: string }>(`/api/requests/${requestId}/close`, {
        method: 'PATCH',
        token,
      });
      setBanner({ type: 'success', message: res.message });
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to close requirement.',
      });
    }
  };

  const reservedQueue = myDonations.filter((d) => d.status === 'Reserved');
  const pickedUpQueue = myDonations.filter((d) => d.status === 'Picked Up');
  const deliveredQueue = myDonations.filter((d) => d.status === 'Delivered');

  const sidebarItems: SidebarItem[] = [
    { id: 'browse', label: 'Browse & Dietary Match', icon: Search, count: availableDonations.length },
    {
      id: 'raw',
      label: 'Raw Food Donations',
      icon: Wheat,
      count: availableDonations.filter((d) => d.type === 'raw').length,
    },
    {
      id: 'cooked',
      label: 'Cooked Food Donations',
      icon: UtensilsCrossed,
      count: availableDonations.filter((d) => d.type === 'cooked').length,
    },
    {
      id: 'initial-inspection',
      label: 'Initial Inspection',
      icon: ClipboardCheck,
      count: reservedQueue.length,
    },
    {
      id: 'delivery-qr',
      label: 'Delivery QR Codes',
      icon: QrCode,
      count: pickedUpQueue.length,
    },
    {
      id: 'final-inspection',
      label: 'Final Inspection',
      icon: PackageCheck,
      count: deliveredQueue.length,
    },
    {
      id: 'grocery',
      label: 'Grocery Requirements',
      icon: ShoppingBasket,
      count: myRequests.filter((r) => r.status === 'Open').length,
    },
    { id: 'history', label: 'Distribution History', icon: History },
    { id: 'complaints', label: 'Submit Complaint', icon: MessageSquareWarning },
  ];

  const renderAvailableList = (typeOnly?: 'raw' | 'cooked') => {
    const filtered = availableDonations.filter((d) => {
      if (typeOnly && d.type !== typeOnly) return false;
      if (matchFilter !== 'All' && d.dietaryMatch?.status !== matchFilter) return false;
      return true;
    });

    return (
      <div className="space-y-5">
        {/* NGO Profile & Rule-Based Matching Disclaimer */}
        <div className="bg-white border border-[#DCE5DE] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#111C15]">
              Available Donations in {user.city}
            </h2>
            <p className="text-xs text-[#4B5D51]">
              Profile: Cooking Facilities:{' '}
              <strong>{user.kitchen.hasCookingFacilities ? 'Yes' : 'No'}</strong> ·{' '}
              {[
                user.dietary.vegetarianOnly && 'Vegetarian Only',
                user.dietary.lowSalt && 'Low Salt',
                user.dietary.lowOil && 'Low Oil',
                user.dietary.lowSpice && 'Low Spice',
                user.dietary.softFood && 'Soft Food',
              ]
                .filter(Boolean)
                .join(' · ') || 'Standard Diet'}
              {user.dietary.restrictedAllergens.length > 0 &&
                ` · Restricted Allergens: ${user.dietary.restrictedAllergens.join(', ')}`}
            </p>
            <p className="text-xs text-[#64756A]">
              Rule-based dietary screening assists NGO staff; it does not provide medical advice or
              certify food safety. Final suitability decisions rest solely with authorised NGO
              personnel.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-[#F2F6F2] rounded-lg">
              {['All', 'Potential Match', 'Verification Required', 'Dietary Mismatch'].map(
                (opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setMatchFilter(opt)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      matchFilter === opt
                        ? 'bg-white text-[#111C15] shadow-xs'
                        : 'text-[#4B5D51] hover:text-[#111C15]'
                    }`}
                  >
                    {opt}
                  </button>
                )
              )}
            </div>
            <button
              type="button"
              onClick={loadAll}
              className="p-2 text-[#4B5D51] border border-[#DCE5DE] rounded-lg hover:bg-[#F2F6F2]"
              aria-label="Refresh donations"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="bg-white border border-[#DCE5DE] rounded-xl p-8 text-center text-sm text-[#4B5D51]">
            Loading same-city donations...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-[#DCE5DE] rounded-xl p-8 text-center text-sm text-[#4B5D51]">
            No available donations match the current filter in {user.city}.
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((d) => {
              const match = d.dietaryMatch;
              const cookingBlocked =
                d.type === 'raw' && d.requiresCooking && !user.kitchen.hasCookingFacilities;

              return (
                <div
                  key={d._id}
                  className="bg-white border border-[#DCE5DE] rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5D51]">
                        <span className="capitalize font-medium text-[#15803D]">
                          {d.type === 'raw' ? 'Raw Food' : 'Cooked Food'}
                        </span>
                        <span>·</span>
                        <span>{d.category}</span>
                        <span>·</span>
                        <span className="font-mono font-semibold text-[#111C15]">
                          {d.quantity} {d.unit}
                        </span>
                        {d.type === 'cooked' && (
                          <>
                            <span>·</span>
                            <span>Spice: {d.spiceLevel}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-lg font-bold text-[#111C15] mt-1">{d.foodName}</h3>
                      <p className="text-xs text-[#64756A] mt-0.5">
                        Donor: {d.donor?.organisationName || d.donor?.name} · Pickup:{' '}
                        {d.pickupAddress} · Deadline:{' '}
                        <span className="font-mono text-[#111C15]">
                          {formatDateTime(d.deadline)}
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
                      {match && <MatchStatusLabel status={match.status} />}
                      <span className="text-xs text-[#64756A]">Storage: {d.storage}</span>
                    </div>
                  </div>

                  {/* Declared Attributes */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-[#E5ECE7] text-xs">
                    <div>
                      <span className="text-[#64756A] block">Ingredients</span>
                      <span className="text-[#111C15] font-medium">
                        {d.ingredients.join(', ') || 'Not listed'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64756A] block">Declared Allergens</span>
                      <span className="text-[#111C15] font-medium">
                        {d.allergenInfoUnknown ? 'Unknown (Unverified)' : d.allergens.join(', ')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64756A] block">Dietary Tags</span>
                      <span className="text-[#111C15] font-medium">
                        {d.dietaryTags.join(', ') || 'None specified'}
                      </span>
                    </div>
                  </div>

                  {/* Rule-Based Matching Details & Warnings */}
                  {match && (
                    <div className="p-3.5 bg-[#F8FAF8] border border-[#DCE5DE] rounded-lg space-y-2 text-xs">
                      {match.unknownAllergenWarning && (
                        <div className="flex items-start gap-2 text-[#92400E] font-medium">
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>
                            Unknown Allergen Warning: Donor has not confirmed allergen absence.
                            Authorised NGO staff must verify allergens directly before serving.
                          </span>
                        </div>
                      )}
                      {match.reasons.length > 0 && (
                        <ul className="list-disc pl-4 space-y-0.5 text-[#37473D]">
                          {match.reasons.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      )}
                      {match.warnings.length > 0 && (
                        <ul className="list-disc pl-4 space-y-0.5 text-[#92400E]">
                          {match.warnings.map((w, i) => (
                            <li key={i}>{w}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <span className="text-xs text-[#64756A]">
                      {cookingBlocked
                        ? 'Blocked: Your organisation profile indicates no cooking facilities for raw preparation.'
                        : d.type === 'cooked' && d.preparationTime
                        ? `Prepared: ${formatDateTime(d.preparationTime)}`
                        : 'Ready for reservation and initial inspection'}
                    </span>
                    <button
                      type="button"
                      disabled={!user.verified || cookingBlocked || reservingId === d._id}
                      onClick={() => handleReserve(d._id)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {reservingId === d._id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Reserve Food</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <DashboardLayout
      user={user}
      roleTitle="NGO Dashboard"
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

      {activeTab === 'browse' && renderAvailableList()}
      {activeTab === 'raw' && renderAvailableList('raw')}
      {activeTab === 'cooked' && renderAvailableList('cooked')}

      {/* TAB: INITIAL FOOD INSPECTION */}
      {activeTab === 'initial-inspection' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#DCE5DE] rounded-xl p-6">
            <h2 className="text-lg font-bold text-[#111C15]">
              Stage 1: Initial Food Inspection (Pre-Collection)
            </h2>
            <p className="text-sm text-[#4B5D51] mt-1">
              Before a volunteer is dispatched, authorised NGO personnel must review declared food
              details, complete the pre-collection checklist, and record an Approve or Reject
              decision. This software only records human inspection observations—it does not detect
              freshness or guarantee food safety.
            </p>
          </div>

          {reservedQueue.length === 0 ? (
            <div className="bg-white border border-[#DCE5DE] rounded-xl p-8 text-center text-sm text-[#4B5D51]">
              No reserved donations are currently awaiting initial inspection.
            </div>
          ) : (
            reservedQueue.map((d) => {
              const form = getInitialForm(d._id);
              const updateField = (patch: Partial<typeof form>) =>
                setInitialForms((prev) => ({
                  ...prev,
                  [d._id]: { ...getInitialForm(d._id), ...patch },
                }));

              return (
                <div key={d._id} className="bg-white border border-[#DCE5DE] rounded-xl p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#111C15]">{d.foodName}</h3>
                      <p className="text-xs text-[#4B5D51] mt-0.5">
                        {d.quantity} {d.unit} · Donor: {d.donor?.name} · Storage: {d.storage} ·
                        Deadline: <span className="font-mono">{formatDateTime(d.deadline)}</span>
                      </p>
                      <p className="text-xs text-[#64756A] mt-0.5">
                        Ingredients: {d.ingredients.join(', ')} · Allergens:{' '}
                        {d.allergenInfoUnknown ? 'Unknown' : d.allergens.join(', ')}
                      </p>
                    </div>
                    <DonationStatusLabel status={d.status} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2 border-t border-[#E5ECE7]">
                    {(
                      [
                        ['packagingIntact', 'Packaging & sealing confirmed'],
                        ['storageAppropriate', 'Storage conditions acceptable'],
                        ['labellingVerified', 'Ingredient & dietary labels verified'],
                        ['deadlineValid', 'Pickup deadline safely within window'],
                        ['allergenChecked', 'Allergen disclosures reviewed by NGO staff'],
                      ] as const
                    ).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex items-start gap-2 p-2.5 bg-[#F8FAF8] border border-[#DCE5DE] rounded-lg text-xs text-[#111C15] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={form[key]}
                          onChange={(e) => updateField({ [key]: e.target.checked })}
                          className="mt-0.5 accent-[#15803D]"
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                      Inspection Observations / Notes (required if rejecting)
                    </label>
                    <textarea
                      rows={2}
                      value={form.notes}
                      onChange={(e) => updateField({ notes: e.target.value })}
                      placeholder="Record human staff observations from donor verification..."
                      className="w-full px-3.5 py-2 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={!user.verified || inspectingId === d._id}
                      onClick={() => handleInitialInspection(d._id, 'Approved')}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-lg transition-colors"
                    >
                      Approve for Volunteer Pickup
                    </button>
                    <button
                      type="button"
                      disabled={!user.verified || inspectingId === d._id}
                      onClick={() => handleInitialInspection(d._id, 'Rejected')}
                      className="px-4 py-2 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] disabled:opacity-50 rounded-lg transition-colors"
                    >
                      Reject Donation
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB: DELIVERY QR CODES */}
      {activeTab === 'delivery-qr' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#DCE5DE] rounded-xl p-6">
            <h2 className="text-lg font-bold text-[#111C15]">Generate Delivery QR Confirmation Code</h2>
            <p className="text-sm text-[#4B5D51] mt-1">
              Once a volunteer has picked up a donation (Status: Picked Up), generate a unique
              single-use Delivery QR code here. Present this code to the volunteer upon arrival so
              they can confirm delivery.
            </p>
          </div>

          {pickedUpQueue.length === 0 ? (
            <div className="bg-white border border-[#DCE5DE] rounded-xl p-8 text-center text-sm text-[#4B5D51]">
              No donations are currently in transit (Picked Up) awaiting delivery confirmation.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {pickedUpQueue.map((d) => (
                <div key={d._id} className="bg-white border border-[#DCE5DE] rounded-xl p-6 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#111C15]">{d.foodName}</h3>
                      <p className="text-xs text-[#4B5D51] mt-0.5">
                        {d.quantity} {d.unit} · Volunteer: <strong>{d.volunteer?.name}</strong>
                      </p>
                    </div>
                    <DonationStatusLabel status={d.status} />
                  </div>

                  {d.deliveryCode && !d.deliveryCodeUsed ? (
                    <div className="p-4 bg-[#F8FAF8] border border-[#DCE5DE] rounded-lg flex flex-col sm:flex-row items-center gap-5">
                      <div className="p-2.5 bg-white border border-[#DCE5DE] rounded-lg shrink-0">
                        <QRCodeSVG
                          value={JSON.stringify({
                            type: 'FOODBRIDGE_DELIVERY',
                            donationId: d._id,
                            code: d.deliveryCode,
                          })}
                          size={112}
                        />
                      </div>
                      <div>
                        <p className="text-xs text-[#4B5D51]">Single-Use Delivery Code</p>
                        <p className="mt-1 text-xl font-bold font-mono tracking-wider text-[#15803D]">
                          {d.deliveryCode}
                        </p>
                        <p className="text-xs text-[#64756A] mt-1">
                          Volunteer enters this code on arrival. Code invalidates immediately after
                          verification.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!user.verified || qrGeneratingId === d._id}
                      onClick={() => handleGenerateDeliveryQr(d._id)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-lg transition-colors"
                    >
                      {qrGeneratingId === d._id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <QrCode className="w-4 h-4" />
                      )}
                      <span>Generate Delivery QR Code</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: FINAL FOOD INSPECTION */}
      {activeTab === 'final-inspection' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#DCE5DE] rounded-xl p-6">
            <h2 className="text-lg font-bold text-[#111C15]">
              Stage 2: Final Food Inspection (Post-Delivery)
            </h2>
            <p className="text-sm text-[#4B5D51] mt-1">
              After delivery is confirmed, authorised NGO staff must inspect the received food and
              record the final decision. Only food approved here can be marked Distributed and
              counted toward platform impact statistics.
            </p>
          </div>

          {deliveredQueue.length === 0 ? (
            <div className="bg-white border border-[#DCE5DE] rounded-xl p-8 text-center text-sm text-[#4B5D51]">
              No delivered donations are awaiting final inspection.
            </div>
          ) : (
            deliveredQueue.map((d) => {
              const form = getFinalForm(d._id);
              const updateField = (patch: Partial<typeof form>) =>
                setFinalForms((prev) => ({
                  ...prev,
                  [d._id]: { ...getFinalForm(d._id), ...patch },
                }));

              return (
                <div key={d._id} className="bg-white border border-[#DCE5DE] rounded-xl p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#111C15]">{d.foodName}</h3>
                      <p className="text-xs text-[#4B5D51] mt-0.5">
                        {d.quantity} {d.unit} · Delivered by {d.volunteer?.name} · Deadline:{' '}
                        <span className="font-mono">{formatDateTime(d.deadline)}</span>
                      </p>
                    </div>
                    <DonationStatusLabel status={d.status} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#E5ECE7]">
                    {(
                      [
                        ['containerSealed', 'Containers arrived clean and properly sealed'],
                        ['temperatureAcceptable', 'Holding temperature / physical condition acceptable'],
                        ['quantityMatched', 'Delivered quantity matches declared amount'],
                        ['visualCheckPassed', 'Visual & odour inspection passed by authorised staff'],
                      ] as const
                    ).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex items-start gap-2 p-2.5 bg-[#F8FAF8] border border-[#DCE5DE] rounded-lg text-xs text-[#111C15] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={form[key]}
                          onChange={(e) => updateField({ [key]: e.target.checked })}
                          className="mt-0.5 accent-[#15803D]"
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                      Final Inspection Notes (required if rejecting)
                    </label>
                    <textarea
                      rows={2}
                      value={form.notes}
                      onChange={(e) => updateField({ notes: e.target.value })}
                      placeholder="Record final inspection observations before distribution..."
                      className="w-full px-3.5 py-2 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={!user.verified || inspectingId === d._id}
                      onClick={() => handleFinalInspection(d._id, 'Approved')}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-lg transition-colors"
                    >
                      Approve &amp; Mark as Distributed
                    </button>
                    <button
                      type="button"
                      disabled={!user.verified || inspectingId === d._id}
                      onClick={() => handleFinalInspection(d._id, 'Rejected')}
                      className="px-4 py-2 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] disabled:opacity-50 rounded-lg transition-colors"
                    >
                      Reject After Delivery
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB: GROCERY REQUIREMENTS */}
      {activeTab === 'grocery' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white border border-[#DCE5DE] rounded-xl p-6">
            <h2 className="text-lg font-bold text-[#111C15]">Publish Grocery Requirement</h2>
            <p className="text-xs text-[#4B5D51] mt-1">
              Let verified donors know what raw ingredients or staples your kitchen currently needs.
            </p>
            <form onSubmit={handleCreateRequest} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Required Food Item *
                </label>
                <input
                  type="text"
                  required
                  value={reqForm.item}
                  onChange={(e) => setReqForm({ ...reqForm, item: e.target.value })}
                  placeholder="e.g., Sona Masoori Rice"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    required
                    value={reqForm.quantity}
                    onChange={(e) => setReqForm({ ...reqForm, quantity: e.target.value })}
                    placeholder="25"
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111C15] mb-1.5">Unit *</label>
                  <select
                    value={reqForm.unit}
                    onChange={(e) =>
                      setReqForm({ ...reqForm, unit: e.target.value as 'kg' | 'packs' })
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  >
                    <option value="kg">kg</option>
                    <option value="packs">packs</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">City *</label>
                <input
                  type="text"
                  required
                  value={reqForm.city}
                  onChange={(e) => setReqForm({ ...reqForm, city: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Dietary Requirements (comma-separated)
                </label>
                <input
                  type="text"
                  value={reqForm.dietaryRequirements}
                  onChange={(e) =>
                    setReqForm({ ...reqForm, dietaryRequirements: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={reqForm.notes}
                  onChange={(e) => setReqForm({ ...reqForm, notes: e.target.value })}
                  placeholder="Purpose or beneficiary details"
                  className="w-full px-3.5 py-2 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
              <button
                type="submit"
                disabled={reqSubmitting || !user.verified}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-lg transition-colors"
              >
                {reqSubmitting ? 'Publishing...' : 'Publish Requirement'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#DCE5DE] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#DCE5DE]">
              <h3 className="text-base font-bold text-[#111C15]">Your Published Requirements</h3>
            </div>
            {myRequests.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#4B5D51]">
                No grocery requirements published yet.
              </div>
            ) : (
              <div className="divide-y divide-[#DCE5DE]">
                {myRequests.map((r) => (
                  <div
                    key={r._id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#111C15]">
                        {r.item}{' '}
                        <span className="font-mono text-[#15803D]">
                          ({r.quantity} {r.unit})
                        </span>
                      </p>
                      <p className="text-xs text-[#4B5D51] mt-0.5">
                        {r.city} · Status:{' '}
                        <strong
                          className={r.status === 'Open' ? 'text-[#15803D]' : 'text-[#64756A]'}
                        >
                          {r.status}
                        </strong>
                      </p>
                      {r.notes && <p className="text-xs text-[#64756A] mt-0.5">{r.notes}</p>}
                    </div>
                    {r.status === 'Open' && (
                      <button
                        type="button"
                        disabled={!user.verified}
                        onClick={() => handleCloseRequest(r._id)}
                        className="px-3.5 py-1.5 text-xs font-medium text-[#111C15] border border-[#DCE5DE] hover:bg-[#F2F6F2] rounded-lg whitespace-nowrap shrink-0"
                      >
                        Close Requirement
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: DISTRIBUTION HISTORY */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#DCE5DE] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#DCE5DE]">
              <h2 className="text-base font-bold text-[#111C15]">
                Reserved &amp; Distributed Donation History
              </h2>
            </div>
            {myDonations.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#4B5D51]">
                No donation history yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#DCE5DE] bg-[#F8FAF8] text-xs font-medium text-[#4B5D51]">
                      <th className="py-3 px-4">Food Item</th>
                      <th className="py-3 px-4 text-right">Quantity</th>
                      <th className="py-3 px-4">Donor</th>
                      <th className="py-3 px-4">Initial / Final Inspection</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE5DE] text-sm">
                    {myDonations.map((d) => (
                      <tr key={d._id}>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#111C15]">{d.foodName}</p>
                          <p className="text-xs text-[#64756A]">
                            Updated: {formatDateTime(d.updatedAt)}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {d.quantity} {d.unit}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#4B5D51]">
                          {d.donor?.organisationName || d.donor?.name}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#4B5D51]">
                          Initial: <strong>{d.inspection.status}</strong> · Final:{' '}
                          <strong>{d.finalInspection.status}</strong>
                        </td>
                        <td className="py-3 px-4">
                          <DonationStatusLabel status={d.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white border border-[#DCE5DE] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#DCE5DE]">
              <h3 className="text-base font-bold text-[#111C15]">
                Simulated Meal Sponsorships Received
              </h3>
            </div>
            {sponsorships.length === 0 ? (
              <div className="p-6 text-sm text-[#4B5D51]">
                No simulated meal sponsorships recorded for your organisation yet.
              </div>
            ) : (
              <div className="divide-y divide-[#DCE5DE]">
                {sponsorships.map((s) => (
                  <div key={s._id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div>
                      <p className="font-semibold text-[#111C15]">
                        {s.meals} Meals · {formatCurrencyInr(s.amount)} (Simulated)
                      </p>
                      <p className="text-xs text-[#4B5D51]">
                        Donor: {s.donor?.name} · Ref:{' '}
                        <span className="font-mono">{s.referenceId}</span>
                      </p>
                    </div>
                    <span className="text-xs text-[#64756A] font-mono">
                      {formatDateTime(s.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'complaints' && <ComplaintPanel token={token} />}
    </DashboardLayout>
  );
}
