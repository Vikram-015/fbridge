import React, { useEffect, useState, useCallback } from 'react';
import {
  LayoutDashboard,
  Wheat,
  UtensilsCrossed,
  Route,
  ShoppingBasket,
  HeartHandshake,
  QrCode,
  MessageSquareWarning,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { DashboardLayout, SidebarItem } from '../components/DashboardLayout.tsx';
import { DonationStatusLabel, FeedbackBanner } from '../components/StatusText.tsx';
import { ComplaintPanel } from '../components/ComplaintPanel.tsx';
import { apiRequest, formatCurrencyInr, formatDateTime } from '../api/client.ts';
import type { Donation, FoodRequest, Sponsorship, User } from '../types/index.ts';

interface DonorDashboardProps {
  user: User;
  token: string;
  onGoHome: () => void;
  onLogout: () => void;
  onRefreshUser: () => void;
  onImpactChanged: () => void;
}

const LIFECYCLE_STAGES = [
  'Available',
  'Reserved',
  'Approved',
  'Volunteer Assigned',
  'Picked Up',
  'Delivered',
  'Distributed',
] as const;

function toLocalDateTimeInput(hoursOffset: number): string {
  const d = new Date(Date.now() + hoursOffset * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function DonorDashboard({
  user,
  token,
  onGoHome,
  onLogout,
  onRefreshUser,
  onImpactChanged,
}: DonorDashboardProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [donations, setDonations] = useState<Donation[]>([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, completed: 0, rejected: 0 });
  const [requests, setRequests] = useState<FoodRequest[]>([]);
  const [ngos, setNgos] = useState<User[]>([]);
  const [sponsorships, setSponsorships] = useState<Sponsorship[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Raw Food Form State
  const [rawForm, setRawForm] = useState({
    foodName: '',
    category: 'Vegetables',
    quantity: '',
    unit: 'kg' as 'kg' | 'packs',
    requiresCooking: true,
    ingredients: '',
    allergens: 'None',
    allergenInfoUnknown: false,
    storage: 'Cool Dry Crates',
    city: user.city,
    pickupAddress: user.address || '',
    deadline: toLocalDateTimeInput(12),
    declaration: false,
    groceryRequestId: '',
  });
  const [rawSubmitting, setRawSubmitting] = useState(false);

  // Cooked Food Form State
  const [cookedForm, setCookedForm] = useState({
    foodName: '',
    quantity: '',
    category: 'Vegetarian' as 'Vegetarian' | 'Non-Vegetarian',
    ingredients: '',
    allergens: 'None',
    allergenInfoUnknown: false,
    preparationTime: toLocalDateTimeInput(-1),
    deadline: toLocalDateTimeInput(6),
    storage: 'Insulated Stainless Steel Hot Boxes',
    spiceLevel: 'Low' as 'None' | 'Low' | 'Medium' | 'High',
    dietaryTags: ['Low Salt', 'Low Oil', 'Low Spice'] as string[],
    city: user.city,
    pickupAddress: user.address || '',
    declaration: false,
  });
  const [cookedSubmitting, setCookedSubmitting] = useState(false);

  // Sponsorship Form State
  const [sponsorForm, setSponsorForm] = useState({
    ngoId: '',
    meals: '25',
    amount: '1250',
    note: '',
  });
  const [sponsorSubmitting, setSponsorSubmitting] = useState(false);
  const [qrGeneratingId, setQrGeneratingId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [donRes, reqRes, ngoRes, sponRes] = await Promise.all([
        apiRequest<{ donations: Donation[]; stats: typeof stats }>('/api/donations', { token }),
        apiRequest<{ requests: FoodRequest[] }>('/api/requests?status=Open', { token }),
        apiRequest<{ ngos: User[] }>('/api/auth/ngos', { token }),
        apiRequest<{ sponsorships: Sponsorship[] }>('/api/sponsorships', { token }),
      ]);
      setDonations(donRes.donations);
      setStats(donRes.stats);
      setRequests(reqRes.requests);
      setNgos(ngoRes.ngos);
      setSponsorships(sponRes.sponsorships);
      if (ngoRes.ngos.length > 0 && !sponsorForm.ngoId) {
        setSponsorForm((prev) => ({ ...prev, ngoId: ngoRes.ngos[0]._id }));
      }
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to load donor data.',
      });
    } finally {
      setLoading(false);
    }
  }, [token, sponsorForm.ngoId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    setRawSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/donations/raw', {
        method: 'POST',
        token,
        body: {
          ...rawForm,
          quantity: Number(rawForm.quantity),
          ingredients: rawForm.ingredients
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          allergens: rawForm.allergenInfoUnknown
            ? ['Unknown']
            : rawForm.allergens
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
        },
      });
      setBanner({ type: 'success', message: res.message });
      setRawForm({
        foodName: '',
        category: 'Vegetables',
        quantity: '',
        unit: 'kg',
        requiresCooking: true,
        ingredients: '',
        allergens: 'None',
        allergenInfoUnknown: false,
        storage: 'Cool Dry Crates',
        city: user.city,
        pickupAddress: user.address || '',
        deadline: toLocalDateTimeInput(12),
        declaration: false,
        groceryRequestId: '',
      });
      await loadAll();
      onImpactChanged();
      setActiveTab('overview');
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to create raw food donation.',
      });
    } finally {
      setRawSubmitting(false);
    }
  };

  const handleCookedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    setCookedSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/donations/cooked', {
        method: 'POST',
        token,
        body: {
          ...cookedForm,
          quantity: Number(cookedForm.quantity),
          ingredients: cookedForm.ingredients
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          allergens: cookedForm.allergenInfoUnknown
            ? ['Unknown']
            : cookedForm.allergens
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
        },
      });
      setBanner({ type: 'success', message: res.message });
      setCookedForm({
        foodName: '',
        quantity: '',
        category: 'Vegetarian',
        ingredients: '',
        allergens: 'None',
        allergenInfoUnknown: false,
        preparationTime: toLocalDateTimeInput(-1),
        deadline: toLocalDateTimeInput(6),
        storage: 'Insulated Stainless Steel Hot Boxes',
        spiceLevel: 'Low',
        dietaryTags: ['Low Salt', 'Low Oil', 'Low Spice'],
        city: user.city,
        pickupAddress: user.address || '',
        declaration: false,
      });
      await loadAll();
      onImpactChanged();
      setActiveTab('overview');
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to create cooked food donation.',
      });
    } finally {
      setCookedSubmitting(false);
    }
  };

  const handleGeneratePickupQr = async (donationId: string) => {
    setBanner(null);
    setQrGeneratingId(donationId);
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/donations/${donationId}/generate-pickup-code`,
        { method: 'POST', token }
      );
      setBanner({ type: 'success', message: res.message });
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to generate pickup QR code.',
      });
    } finally {
      setQrGeneratingId(null);
    }
  };

  const handleSponsorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    setSponsorSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/sponsorships', {
        method: 'POST',
        token,
        body: {
          ngoId: sponsorForm.ngoId,
          meals: Number(sponsorForm.meals),
          amount: Number(sponsorForm.amount),
          note: sponsorForm.note,
        },
      });
      setBanner({ type: 'success', message: res.message });
      setSponsorForm((prev) => ({ ...prev, note: '' }));
      await loadAll();
      onImpactChanged();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Sponsorship failed.',
      });
    } finally {
      setSponsorSubmitting(false);
    }
  };

  const prefillFromGroceryRequest = (req: FoodRequest) => {
    setRawForm({
      ...rawForm,
      foodName: req.item,
      category: req.item.toLowerCase().includes('rice')
        ? 'Rice'
        : req.item.toLowerCase().includes('dal')
        ? 'Pulses'
        : 'Groceries',
      quantity: String(req.quantity),
      unit: req.unit,
      requiresCooking: true,
      ingredients: req.item,
      city: req.city,
      groceryRequestId: req._id,
    });
    setActiveTab('donate-raw');
  };

  const readyForPickupQr = donations.filter((d) => d.status === 'Volunteer Assigned');

  const sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'My Donations', icon: LayoutDashboard, count: donations.length },
    { id: 'donate-raw', label: 'Donate Raw Food', icon: Wheat },
    { id: 'donate-cooked', label: 'Donate Cooked Food', icon: UtensilsCrossed },
    { id: 'track', label: 'Track Donation Status', icon: Route },
    { id: 'pickup-qr', label: 'Pickup QR Codes', icon: QrCode, count: readyForPickupQr.length },
    { id: 'grocery-needs', label: 'NGO Grocery Needs', icon: ShoppingBasket, count: requests.length },
    { id: 'sponsor', label: 'Sponsor Meals', icon: HeartHandshake },
    { id: 'complaints', label: 'Submit Complaint', icon: MessageSquareWarning },
  ];

  const toggleCookedTag = (tag: string) => {
    setCookedForm((prev) => ({
      ...prev,
      dietaryTags: prev.dietaryTags.includes(tag)
        ? prev.dietaryTags.filter((t) => t !== tag)
        : [...prev.dietaryTags, tag],
    }));
  };

  return (
    <DashboardLayout
      user={user}
      roleTitle="Donor Dashboard"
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

      {/* TAB: OVERVIEW & MY DONATIONS */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Donations', value: stats.total, sub: 'All posted batches' },
              { label: 'Pending / Active', value: stats.pending, sub: 'In redistribution pipeline' },
              { label: 'Completed', value: stats.completed, sub: 'Approved & distributed' },
              { label: 'Rejected / Expired', value: stats.rejected, sub: 'Not distributed' },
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

          <div className="bg-white border border-[#DCE5DE] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#DCE5DE] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#111C15]">My Posted Donations</h2>
                <p className="text-xs text-[#4B5D51]">
                  Live status updates from NGO reservation through volunteer handoff and distribution
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={loadAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111C15] border border-[#DCE5DE] rounded-lg hover:bg-[#F2F6F2]"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('donate-raw')}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg whitespace-nowrap"
                >
                  + Donate Food
                </button>
              </div>
            </div>

            {loading ? (
              <div className="p-8 text-center text-sm text-[#4B5D51]">Loading donations...</div>
            ) : donations.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm text-[#4B5D51]">No donations posted yet.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('donate-raw')}
                  className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-lg"
                >
                  Create Your First Donation
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#DCE5DE] bg-[#F8FAF8] text-xs font-medium text-[#4B5D51]">
                      <th className="py-3 px-4">Food Item</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4 text-right">Quantity</th>
                      <th className="py-3 px-4">Deadline</th>
                      <th className="py-3 px-4">Assigned NGO / Volunteer</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE5DE] text-sm">
                    {donations.map((d) => (
                      <tr key={d._id} className="hover:bg-[#F8FAF8]">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#111C15]">{d.foodName}</p>
                          <p className="text-xs text-[#64756A]">
                            {d.category} · {d.city}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#4B5D51] capitalize">{d.type}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-[#111C15]">
                          {d.quantity} {d.unit}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#4B5D51] whitespace-nowrap">
                          {formatDateTime(d.deadline)}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#4B5D51]">
                          <p>{d.ngo ? d.ngo.organisationName || d.ngo.name : 'Unassigned'}</p>
                          {d.volunteer && (
                            <p className="text-[#64756A]">Vol: {d.volunteer.name}</p>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <DonationStatusLabel status={d.status} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {d.status === 'Volunteer Assigned' ? (
                            <button
                              type="button"
                              onClick={() => setActiveTab('pickup-qr')}
                              className="px-3 py-1.5 text-xs font-semibold text-[#15803D] bg-[#F0FDF4] border border-[#BBF7D0] rounded-md hover:bg-[#DCFCE7]"
                            >
                              Pickup QR
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setActiveTab('track')}
                              className="text-xs font-medium text-[#4B5D51] hover:text-[#111C15] underline underline-offset-2"
                            >
                              Track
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
        </div>
      )}

      {/* TAB: DONATE RAW FOOD */}
      {activeTab === 'donate-raw' && (
        <div className="bg-white border border-[#DCE5DE] rounded-xl p-6 sm:p-8">
          <h2 className="text-xl font-bold text-[#111C15]">Donate Raw Food Ingredients</h2>
          <p className="text-sm text-[#4B5D51] mt-1">
            List unused vegetables, fruits, rice, pulses, groceries, or sealed packaged food. Raw
            ingredients requiring preparation are automatically restricted to NGOs with verified
            cooking facilities.
          </p>

          <form onSubmit={handleRawSubmit} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Food Name *
                </label>
                <input
                  type="text"
                  required
                  value={rawForm.foodName}
                  onChange={(e) => setRawForm({ ...rawForm, foodName: e.target.value })}
                  placeholder="e.g., Fresh Carrots, Spinach & Beans"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Food Category *
                </label>
                <select
                  value={rawForm.category}
                  onChange={(e) => {
                    const cat = e.target.value;
                    setRawForm({
                      ...rawForm,
                      category: cat,
                      requiresCooking: !['Fruits', 'Packaged Food'].includes(cat),
                    });
                  }}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                >
                  <option value="Vegetables">Vegetables</option>
                  <option value="Fruits">Fruits</option>
                  <option value="Rice">Rice</option>
                  <option value="Pulses">Pulses</option>
                  <option value="Groceries">Groceries</option>
                  <option value="Packaged Food">Packaged Food</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Quantity *
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  required
                  value={rawForm.quantity}
                  onChange={(e) => setRawForm({ ...rawForm, quantity: e.target.value })}
                  placeholder="e.g., 27"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">Unit *</label>
                <select
                  value={rawForm.unit}
                  onChange={(e) =>
                    setRawForm({ ...rawForm, unit: e.target.value as 'kg' | 'packs' })
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                >
                  <option value="kg">Kilograms (kg)</option>
                  <option value="packs">Packs</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Donation Deadline *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={rawForm.deadline}
                  onChange={(e) => setRawForm({ ...rawForm, deadline: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-[#111C15] cursor-pointer">
              <input
                type="checkbox"
                checked={rawForm.requiresCooking}
                onChange={(e) => setRawForm({ ...rawForm, requiresCooking: e.target.checked })}
                className="accent-[#15803D]"
              />
              <span>
                Requires kitchen cooking facilities (restricts reservation to NGOs with cooking
                equipment)
              </span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Ingredients (comma-separated) *
                </label>
                <input
                  type="text"
                  required
                  value={rawForm.ingredients}
                  onChange={(e) => setRawForm({ ...rawForm, ingredients: e.target.value })}
                  placeholder="e.g., Carrots, Spinach, French Beans"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Allergen Information (comma-separated, or &quot;None&quot;)
                </label>
                <input
                  type="text"
                  disabled={rawForm.allergenInfoUnknown}
                  value={rawForm.allergenInfoUnknown ? 'Unknown' : rawForm.allergens}
                  onChange={(e) => setRawForm({ ...rawForm, allergens: e.target.value })}
                  placeholder="e.g., None, Gluten, Peanuts"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg disabled:bg-[#F2F6F2] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
                <label className="inline-flex items-center gap-2 mt-1.5 text-xs text-[#4B5D51] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rawForm.allergenInfoUnknown}
                    onChange={(e) =>
                      setRawForm({ ...rawForm, allergenInfoUnknown: e.target.checked })
                    }
                    className="accent-[#15803D]"
                  />
                  <span>Allergen information is unknown (will alert NGOs for manual check)</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Storage Conditions *
                </label>
                <input
                  type="text"
                  required
                  value={rawForm.storage}
                  onChange={(e) => setRawForm({ ...rawForm, storage: e.target.value })}
                  placeholder="e.g., Refrigerated 4°C or Dry Pantry"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">City *</label>
                <input
                  type="text"
                  required
                  value={rawForm.city}
                  onChange={(e) => setRawForm({ ...rawForm, city: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Pickup Address *
                </label>
                <input
                  type="text"
                  required
                  value={rawForm.pickupAddress}
                  onChange={(e) => setRawForm({ ...rawForm, pickupAddress: e.target.value })}
                  placeholder="Full street address for volunteer pickup"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
            </div>

            <div className="p-4 bg-[#F8FAF8] border border-[#DCE5DE] rounded-lg">
              <label className="flex items-start gap-2.5 text-sm text-[#111C15] cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={rawForm.declaration}
                  onChange={(e) => setRawForm({ ...rawForm, declaration: e.target.checked })}
                  className="mt-1 accent-[#15803D]"
                />
                <span>
                  <strong>Donor Declaration:</strong> I declare that these raw ingredients are
                  unused, stored hygienically, accurately labelled, and within usable shelf life. I
                  understand NGO personnel will inspect and may reject this batch at any stage.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={rawSubmitting || !user.verified}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-lg transition-colors"
            >
              {rawSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{rawSubmitting ? 'Publishing...' : 'Publish Raw Food Donation'}</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB: DONATE COOKED FOOD */}
      {activeTab === 'donate-cooked' && (
        <div className="bg-white border border-[#DCE5DE] rounded-xl p-6 sm:p-8">
          <h2 className="text-xl font-bold text-[#111C15]">Donate Eligible Unserved Cooked Food</h2>
          <p className="text-sm text-[#4B5D51] mt-1">
            Declare preparation time, spice level, allergens, and dietary characteristics accurately
            so NGOs can evaluate suitability for elderly or health-sensitive beneficiaries.
          </p>

          <form onSubmit={handleCookedSubmit} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Dish / Meal Name *
                </label>
                <input
                  type="text"
                  required
                  value={cookedForm.foodName}
                  onChange={(e) => setCookedForm({ ...cookedForm, foodName: e.target.value })}
                  placeholder="e.g., Soft Vegetable Khichdi & Dal"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Number of Meals *
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={cookedForm.quantity}
                  onChange={(e) => setCookedForm({ ...cookedForm, quantity: e.target.value })}
                  placeholder="e.g., 50"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Category *
                </label>
                <select
                  value={cookedForm.category}
                  onChange={(e) =>
                    setCookedForm({
                      ...cookedForm,
                      category: e.target.value as 'Vegetarian' | 'Non-Vegetarian',
                    })
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                >
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Non-Vegetarian">Non-Vegetarian</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Spice Level *
                </label>
                <select
                  value={cookedForm.spiceLevel}
                  onChange={(e) =>
                    setCookedForm({
                      ...cookedForm,
                      spiceLevel: e.target.value as 'None' | 'Low' | 'Medium' | 'High',
                    })
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                >
                  <option value="None">None (Plain)</option>
                  <option value="Low">Low (Mild)</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High (Spicy)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Storage Conditions *
                </label>
                <input
                  type="text"
                  required
                  value={cookedForm.storage}
                  onChange={(e) => setCookedForm({ ...cookedForm, storage: e.target.value })}
                  placeholder="e.g., Insulated Hot Box (>60°C)"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Preparation Date &amp; Time * (must not be in future)
                </label>
                <input
                  type="datetime-local"
                  required
                  value={cookedForm.preparationTime}
                  onChange={(e) =>
                    setCookedForm({ ...cookedForm, preparationTime: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Donation Deadline * (must be in future)
                </label>
                <input
                  type="datetime-local"
                  required
                  value={cookedForm.deadline}
                  onChange={(e) => setCookedForm({ ...cookedForm, deadline: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#111C15] mb-2">
                Dietary Characteristics
              </span>
              <div className="flex flex-wrap gap-3">
                {['Low Salt', 'Low Oil', 'Low Spice', 'Soft Food'].map((tag) => (
                  <label
                    key={tag}
                    className="inline-flex items-center gap-2 px-3 py-2 bg-[#F8FAF8] border border-[#DCE5DE] rounded-lg text-xs font-medium text-[#111C15] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={cookedForm.dietaryTags.includes(tag)}
                      onChange={() => toggleCookedTag(tag)}
                      className="accent-[#15803D]"
                    />
                    <span>{tag}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Ingredients (comma-separated) *
                </label>
                <input
                  type="text"
                  required
                  value={cookedForm.ingredients}
                  onChange={(e) => setCookedForm({ ...cookedForm, ingredients: e.target.value })}
                  placeholder="e.g., Rice, Moong Dal, Bottle Gourd, Turmeric"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Allergens (comma-separated, or &quot;None&quot;)
                </label>
                <input
                  type="text"
                  disabled={cookedForm.allergenInfoUnknown}
                  value={cookedForm.allergenInfoUnknown ? 'Unknown' : cookedForm.allergens}
                  onChange={(e) => setCookedForm({ ...cookedForm, allergens: e.target.value })}
                  placeholder="e.g., Dairy, Gluten, Peanuts, or None"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg disabled:bg-[#F2F6F2] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
                <label className="inline-flex items-center gap-2 mt-1.5 text-xs text-[#4B5D51] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cookedForm.allergenInfoUnknown}
                    onChange={(e) =>
                      setCookedForm({ ...cookedForm, allergenInfoUnknown: e.target.checked })
                    }
                    className="accent-[#15803D]"
                  />
                  <span>Allergen info unknown (triggers mandatory verification warning)</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">City *</label>
                <input
                  type="text"
                  required
                  value={cookedForm.city}
                  onChange={(e) => setCookedForm({ ...cookedForm, city: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Pickup Address *
                </label>
                <input
                  type="text"
                  required
                  value={cookedForm.pickupAddress}
                  onChange={(e) => setCookedForm({ ...cookedForm, pickupAddress: e.target.value })}
                  placeholder="Kitchen entrance / pickup gate address"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
            </div>

            <div className="p-4 bg-[#F8FAF8] border border-[#DCE5DE] rounded-lg">
              <label className="flex items-start gap-2.5 text-sm text-[#111C15] cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={cookedForm.declaration}
                  onChange={(e) => setCookedForm({ ...cookedForm, declaration: e.target.checked })}
                  className="mt-1 accent-[#15803D]"
                />
                <span>
                  <strong>Donor Declaration:</strong> I confirm this cooked food is completely
                  unserved surplus prepared hygienically, kept under declared temperature
                  conditions, and accurately described for NGO inspection.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={cookedSubmitting || !user.verified}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-lg transition-colors"
            >
              {cookedSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{cookedSubmitting ? 'Publishing...' : 'Publish Cooked Food Donation'}</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB: TRACK DONATION STATUS */}
      {activeTab === 'track' && (
        <div className="space-y-4">
          {donations.length === 0 ? (
            <div className="bg-white border border-[#DCE5DE] rounded-xl p-8 text-center text-sm text-[#4B5D51]">
              No donations to track yet.
            </div>
          ) : (
            donations.map((d) => {
              const stageIndex = LIFECYCLE_STAGES.indexOf(
                d.status as (typeof LIFECYCLE_STAGES)[number]
              );
              return (
                <div key={d._id} className="bg-white border border-[#DCE5DE] rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-[#111C15]">{d.foodName}</h3>
                      <p className="text-xs text-[#4B5D51] mt-0.5">
                        {d.quantity} {d.unit} · {d.type === 'raw' ? 'Raw Food' : 'Cooked Food'} ·
                        Deadline: <span className="font-mono">{formatDateTime(d.deadline)}</span>
                      </p>
                    </div>
                    <DonationStatusLabel status={d.status} />
                  </div>

                  {d.status === 'Rejected' || d.status === 'Expired' ? (
                    <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]">
                      {d.status === 'Expired'
                        ? 'This donation passed its deadline and was automatically marked Expired.'
                        : `Rejected during NGO inspection: ${
                            d.finalInspection.status === 'Rejected'
                              ? d.finalInspection.notes
                              : d.inspection.notes || 'Did not meet inspection criteria.'
                          }`}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                      {LIFECYCLE_STAGES.map((stage, idx) => {
                        const reached = stageIndex >= idx;
                        return (
                          <div
                            key={stage}
                            className={`px-2.5 py-2 rounded-md border text-xs ${
                              reached
                                ? 'bg-[#F0FDF4] border-[#86EFAC] text-[#14532D] font-semibold'
                                : 'bg-[#F8FAF8] border-[#E5ECE7] text-[#64756A]'
                            }`}
                          >
                            <span className="font-mono text-[10px] block opacity-75">
                              0{idx + 1}
                            </span>
                            <span className="leading-tight block mt-0.5">{stage}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-[#4B5D51] pt-2 border-t border-[#E5ECE7]">
                    <span>
                      NGO: <strong className="text-[#111C15]">{d.ngo?.organisationName || d.ngo?.name || 'Awaiting NGO'}</strong>
                    </span>
                    <span>
                      Volunteer: <strong className="text-[#111C15]">{d.volunteer?.name || 'Awaiting Volunteer'}</strong>
                    </span>
                    <span>
                      Initial Inspection: <strong className="text-[#111C15]">{d.inspection.status}</strong>
                    </span>
                    <span>
                      Final Inspection: <strong className="text-[#111C15]">{d.finalInspection.status}</strong>
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB: GENERATE PICKUP QR CODE */}
      {activeTab === 'pickup-qr' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#DCE5DE] rounded-xl p-6">
            <h2 className="text-lg font-bold text-[#111C15]">Pickup QR Code Verification</h2>
            <p className="text-sm text-[#4B5D51] mt-1">
              When a volunteer is assigned to collect your approved donation, generate a unique
              single-use Pickup QR confirmation code below. Share the code with the assigned
              volunteer at pickup so they can verify collection in their dashboard.
            </p>
          </div>

          {readyForPickupQr.length === 0 ? (
            <div className="bg-white border border-[#DCE5DE] rounded-xl p-8 text-center text-sm text-[#4B5D51]">
              No donations currently have a Volunteer Assigned waiting for pickup.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {readyForPickupQr.map((d) => (
                <div
                  key={d._id}
                  className="bg-white border border-[#DCE5DE] rounded-xl p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-[#111C15]">{d.foodName}</h3>
                      <DonationStatusLabel status={d.status} />
                    </div>
                    <p className="text-xs text-[#4B5D51] mt-1">
                      Quantity: <span className="font-mono font-semibold">{d.quantity} {d.unit}</span> ·
                      Assigned Volunteer: <strong>{d.volunteer?.name}</strong>
                    </p>
                    <p className="text-xs text-[#64756A] mt-0.5">
                      Delivering to: {d.ngo?.organisationName || d.ngo?.name} · Deadline:{' '}
                      <span className="font-mono">{formatDateTime(d.deadline)}</span>
                    </p>
                  </div>

                  {d.pickupCode && !d.pickupCodeUsed ? (
                    <div className="p-4 bg-[#F8FAF8] border border-[#DCE5DE] rounded-lg flex flex-col sm:flex-row items-center gap-5">
                      <div className="p-2.5 bg-white border border-[#DCE5DE] rounded-lg shrink-0">
                        <QRCodeSVG
                          value={JSON.stringify({
                            type: 'FOODBRIDGE_PICKUP',
                            donationId: d._id,
                            code: d.pickupCode,
                          })}
                          size={112}
                        />
                      </div>
                      <div className="text-center sm:text-left">
                        <p className="text-xs font-medium text-[#4B5D51]">
                          Single-Use Pickup Confirmation Code
                        </p>
                        <p className="mt-1 text-xl font-bold font-mono tracking-wider text-[#15803D]">
                          {d.pickupCode}
                        </p>
                        <p className="text-xs text-[#64756A] mt-1.5">
                          Give this code to {d.volunteer?.name} at handoff. It invalidates
                          automatically once verified.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!user.verified || qrGeneratingId === d._id}
                      onClick={() => handleGeneratePickupQr(d._id)}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-lg transition-colors"
                    >
                      {qrGeneratingId === d._id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <QrCode className="w-4 h-4" />
                      )}
                      <span>Generate Pickup QR Code</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: NGO GROCERY REQUIREMENTS */}
      {activeTab === 'grocery-needs' && (
        <div className="bg-white border border-[#DCE5DE] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DCE5DE]">
            <h2 className="text-base font-bold text-[#111C15]">Open NGO Grocery Requirements</h2>
            <p className="text-xs text-[#4B5D51] mt-0.5">
              Browse ingredient needs published by verified NGOs and create a matching raw food
              donation with one click.
            </p>
          </div>
          {requests.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#4B5D51]">
              No open grocery requirements right now.
            </div>
          ) : (
            <div className="divide-y divide-[#DCE5DE]">
              {requests.map((r) => (
                <div
                  key={r._id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8FAF8]"
                >
                  <div>
                    <p className="text-base font-bold text-[#111C15]">
                      {r.item}{' '}
                      <span className="font-mono text-sm font-semibold text-[#15803D]">
                        ({r.quantity} {r.unit})
                      </span>
                    </p>
                    <p className="text-xs text-[#4B5D51] mt-1">
                      Requested by{' '}
                      <strong className="text-[#111C15]">
                        {r.ngo?.organisationName || r.ngo?.name}
                      </strong>{' '}
                      · {r.city}
                      {r.dietaryRequirements.length > 0 &&
                        ` · Dietary: ${r.dietaryRequirements.join(', ')}`}
                    </p>
                    {r.notes && <p className="text-xs text-[#64756A] mt-1">{r.notes}</p>}
                  </div>
                  <button
                    type="button"
                    disabled={!user.verified}
                    onClick={() => prefillFromGroceryRequest(r)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Create Matching Donation
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: SPONSOR MEALS (SIMULATED) */}
      {activeTab === 'sponsor' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white border border-[#DCE5DE] rounded-xl p-6">
            <h2 className="text-lg font-bold text-[#111C15]">Sponsor Healthy Meals</h2>
            <p className="text-xs text-[#4B5D51] mt-1 leading-relaxed">
              Academic prototype simulation only: record a healthy meal sponsorship in Indian
              Rupees (₹) for a verified NGO. No actual payment or banking information is processed.
            </p>

            <form onSubmit={handleSponsorSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Select Verified NGO *
                </label>
                <select
                  required
                  value={sponsorForm.ngoId}
                  onChange={(e) => setSponsorForm({ ...sponsorForm, ngoId: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                >
                  {ngos.map((n) => (
                    <option key={n._id} value={n._id}>
                      {n.organisationName || n.name} ({n.city})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                    Number of Meals *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={sponsorForm.meals}
                    onChange={(e) => {
                      const m = e.target.value;
                      setSponsorForm({
                        ...sponsorForm,
                        meals: m,
                        amount: m ? String(Number(m) * 50) : '',
                      });
                    }}
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                    Simulated Amount (₹ INR) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={sponsorForm.amount}
                    onChange={(e) => setSponsorForm({ ...sponsorForm, amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111C15] mb-1.5">
                  Dedication / Dietary Note (Optional)
                </label>
                <input
                  type="text"
                  value={sponsorForm.note}
                  onChange={(e) => setSponsorForm({ ...sponsorForm, note: e.target.value })}
                  placeholder="e.g., Nutritious low-salt dinner for senior citizens"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>

              <button
                type="submit"
                disabled={sponsorSubmitting || !user.verified || ngos.length === 0}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-lg transition-colors"
              >
                {sponsorSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Record Simulated Sponsorship</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#DCE5DE] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#DCE5DE]">
              <h3 className="text-base font-bold text-[#111C15]">Sponsorship History</h3>
              <p className="text-xs text-[#4B5D51]">
                Simulated academic records contributed by your account
              </p>
            </div>
            {sponsorships.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#4B5D51]">
                No simulated sponsorships recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#DCE5DE] bg-[#F8FAF8] text-xs font-medium text-[#4B5D51]">
                      <th className="py-3 px-4">Reference</th>
                      <th className="py-3 px-4">NGO</th>
                      <th className="py-3 px-4 text-right">Meals</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE5DE] text-sm">
                    {sponsorships.map((s) => (
                      <tr key={s._id}>
                        <td className="py-3 px-4 font-mono text-xs text-[#111C15]">
                          {s.referenceId}
                          <span className="block text-[#64756A]">{formatDateTime(s.createdAt)}</span>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#111C15]">
                          {s.ngo?.organisationName || s.ngo?.name}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{s.meals}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#15803D]">
                          {formatCurrencyInr(s.amount)}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#4B5D51]">{s.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: SUBMIT COMPLAINT */}
      {activeTab === 'complaints' && <ComplaintPanel token={token} />}
    </DashboardLayout>
  );
}
