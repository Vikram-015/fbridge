import React, { useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo.tsx';
import { ImpactSection } from '../components/ImpactSection.tsx';
import { FeedbackBanner, ResilientImage } from '../components/StatusText.tsx';
import { apiRequest } from '../api/client.ts';
import type { ImpactStats, User } from '../types/index.ts';

interface LandingPageProps {
  impact: ImpactStats | null;
  impactLoading: boolean;
  onRefreshImpact: () => void;
  user: User | null;
  onNavigateAuth: (mode: 'login' | 'register') => void;
  onGoDashboard: () => void;
}

import heroImg from '@/src/assets/images/hero_food_redistribution_1797323831027.jpg';
import rawImg from '@/src/assets/images/illustration_raw_produce_1797323832287.jpg';
import cookedImg from '@/src/assets/images/illustration_cooked_meals_1797323832745.jpg';
import volunteerImg from '@/src/assets/images/illustration_volunteer_delivery_1797323833120.jpg';

const HERO_IMG = heroImg;
const RAW_IMG = rawImg;
const COOKED_IMG = cookedImg;
const VOLUNTEER_IMG = volunteerImg;

const LIFECYCLE_STEPS = [
  {
    num: '01',
    title: 'Post Surplus Raw or Cooked Food',
    desc: 'Verified restaurants, hotels, supermarkets, and wedding caterers declare ingredients, allergens, storage conditions, and pickup deadlines.',
  },
  {
    num: '02',
    title: 'Rule-Based Dietary Matching',
    desc: 'NGOs in the same city screen listings against low-salt, low-oil, low-spice, soft-food, vegetarian, allergen, and kitchen-facility requirements.',
  },
  {
    num: '03',
    title: 'Initial Inspection & Approval',
    desc: 'After reserving food, authorised NGO personnel complete an inspection checklist and record human approval or rejection before dispatch.',
  },
  {
    num: '04',
    title: 'Volunteer Task Acceptance',
    desc: 'Approved donations open to verified volunteers. Atomic task assignment ensures only one volunteer claims each pickup.',
  },
  {
    num: '05',
    title: 'Dual QR Code Handoff Verification',
    desc: 'Donors issue a unique single-use Pickup QR code and NGOs issue a Delivery QR code; backend checks invalidate each code after verification.',
  },
  {
    num: '06',
    title: 'Final Inspection & Impact Accounting',
    desc: 'NGO staff record final post-delivery inspection decisions. Only approved, distributed food updates live redistribution statistics.',
  },
];

export function LandingPage({
  impact,
  impactLoading,
  onRefreshImpact,
  user,
  onNavigateAuth,
  onGoDashboard,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    city: 'Bengaluru',
    message: '',
  });
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactFeedback, setContactFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactFeedback(null);
    setContactSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/contact', {
        method: 'POST',
        body: contactForm,
      });
      setContactFeedback({ type: 'success', message: res.message });
      setContactForm({ name: '', email: '', city: 'Bengaluru', message: '' });
    } catch (err) {
      setContactFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to send message.',
      });
    } finally {
      setContactSubmitting(false);
    }
  };

  return (
    <div id="home" className="min-h-screen bg-[#F8FAF8] text-[#111C15] flex flex-col">
      {/* Strict 3-zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#DCE5DE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <BrandLogo
            onClick={() => {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4B5D51]"
          >
            <a href="#home" className="hover:text-[#111C15] transition-colors whitespace-nowrap shrink-0">
              Home
            </a>
            <a href="#about" className="hover:text-[#111C15] transition-colors whitespace-nowrap shrink-0">
              About
            </a>
            <a href="#how-it-works" className="hover:text-[#111C15] transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#impact" className="hover:text-[#111C15] transition-colors whitespace-nowrap shrink-0">
              Impact
            </a>
            <a href="#contact" className="hover:text-[#111C15] transition-colors whitespace-nowrap shrink-0">
              Contact
            </a>
          </nav>

          {/* Zone 3: Auth Action */}
          <div className="hidden md:flex items-center gap-4 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={onGoDashboard}
                className="px-4 py-2 text-sm font-medium text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Open Dashboard
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigateAuth('login')}
                  className="text-sm font-medium text-[#111C15] hover:text-[#15803D] transition-colors whitespace-nowrap shrink-0"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateAuth('register')}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Register
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 text-[#111C15] rounded-lg hover:bg-[#F2F6F2]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-[#DCE5DE] px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2 text-sm font-medium text-[#4B5D51]">
              <a href="#home" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Home
              </a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                About
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                How It Works
              </a>
              <a href="#impact" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Impact
              </a>
              <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Contact
              </a>
            </div>
            <div className="pt-3 border-t border-[#DCE5DE] flex items-center gap-3">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onGoDashboard();
                  }}
                  className="w-full py-2.5 text-sm font-medium text-white bg-[#15803D] rounded-lg"
                >
                  Open Dashboard
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigateAuth('login');
                    }}
                    className="flex-1 py-2.5 text-sm font-medium text-[#111C15] border border-[#DCE5DE] rounded-lg"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigateAuth('register');
                    }}
                    className="flex-1 py-2.5 text-sm font-medium text-white bg-[#15803D] rounded-lg"
                  >
                    Register
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Split Section */}
        <section className="bg-white border-b border-[#DCE5DE]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-medium text-[#15803D] tracking-normal mb-3">
                  Food Waste Management · Health-Based Redistribution · Academic Prototype
                </p>
                <h1 className="font-display font-bold tracking-tight text-[#111C15] text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] max-w-xl">
                  Bridge Surplus Food to People in Need.
                </h1>
                <p className="mt-5 text-base text-[#4B5D51] leading-relaxed max-w-xl">
                  FoodBridge connects verified restaurants, hotels, supermarkets, and caterers with
                  community kitchens, old-age homes, and volunteers. Screen surplus ingredients and
                  unserved meals against dietary profiles, record two-stage NGO inspections, and
                  confirm every handoff with unique QR codes.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => (user ? onGoDashboard() : onNavigateAuth('register'))}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{user ? 'Go to Your Dashboard' : 'Register as Donor, NGO, or Volunteer'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  {!user && (
                    <button
                      type="button"
                      onClick={() => onNavigateAuth('login')}
                      className="px-5 py-3 text-sm font-semibold text-[#111C15] bg-white border border-[#DCE5DE] hover:bg-[#F2F6F2] rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      Sign In with Demo Account
                    </button>
                  )}
                </div>

                <p className="mt-6 text-xs text-[#64756A] max-w-lg">
                  Interactive GitHub Pages demonstration prototype using fictional data and
                  simulated browser localStorage authentication &amp; database operations. Dietary
                  screening is rule-based only and requires human NGO verification; meal
                  sponsorships are simulated records without real payment processing.
                </p>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[280px] lg:min-h-[380px] rounded-xl overflow-hidden border border-[#DCE5DE] bg-[#ECF5EE]">
                  <ResilientImage
                    src={HERO_IMG}
                    alt="Restaurant chef handing crates of fresh vegetables and stainless steel meal containers to a community kitchen volunteer"
                    fallbackTitle="Surplus Food Redistribution"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Full-width 4-column live KPI strip directly below the hero split */}
            <div className="mt-12 pt-8 border-t border-[#DCE5DE] grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="text-xs font-medium text-[#4B5D51]">Raw Food Saved</p>
                <p className="mt-1 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#111C15]">
                  {impact ? `${impact.totalRawFoodSavedKg} kg` : '—'}
                </p>
                <p className="text-xs text-[#64756A] mt-0.5">Verified &amp; distributed</p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#4B5D51]">Cooked Meals Distributed</p>
                <p className="mt-1 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#111C15]">
                  {impact ? impact.totalCookedMealsDistributed.toLocaleString('en-IN') : '—'}
                </p>
                <p className="text-xs text-[#64756A] mt-0.5">Final inspection approved</p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#4B5D51]">Verified Network Partners</p>
                <p className="mt-1 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#111C15]">
                  {impact ? impact.verifiedDonors + impact.verifiedNgos : '—'}
                </p>
                <p className="text-xs text-[#64756A] mt-0.5">
                  {impact ? `${impact.verifiedDonors} donors · ${impact.verifiedNgos} NGOs` : 'Loading'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#4B5D51]">Simulated Sponsored Meals</p>
                <p className="mt-1 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#111C15]">
                  {impact ? impact.totalSponsoredMeals.toLocaleString('en-IN') : '—'}
                </p>
                <p className="text-xs text-[#64756A] mt-0.5">
                  {impact ? `₹${impact.totalSponsoredAmountInr.toLocaleString('en-IN')} recorded` : 'Loading'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* About Section */}
        <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-[#15803D] mb-2">About FoodBridge</p>
              <h2 className="text-3xl font-bold tracking-tight text-[#111C15]">
                Structured food recovery designed around dietary dignity and human oversight.
              </h2>
            </div>
            <div className="lg:col-span-7 space-y-4 text-[#4B5D51] text-base leading-relaxed">
              <p>
                Large volumes of usable groceries and unserved event meals go to waste daily while
                old-age homes, shelters, and community kitchens face recurring shortages. Generic
                food-sharing boards overlook a critical reality: beneficiaries often have strict
                dietary needs such as low-salt, low-spice, soft-textured, vegetarian, or
                allergen-free food, and many shelters lack cooking stoves for raw produce.
              </p>
              <p>
                FoodBridge solves this by combining city-matched surplus listings, rule-based
                dietary compatibility screening, administrator account verification, two-stage NGO
                inspection records, and single-use pickup and delivery QR confirmation codes.
              </p>
              <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#DCE5DE]">
                <div>
                  <h3 className="text-sm font-semibold text-[#111C15]">Verified Roles</h3>
                  <p className="text-xs text-[#4B5D51] mt-1">
                    Separate dashboards for Donors, NGOs, Volunteers, and Administrators with
                    mandatory account approval.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#111C15]">Human Inspections</h3>
                  <p className="text-xs text-[#4B5D51] mt-1">
                    Software records checklists and observations—authorised NGO personnel always
                    make final safety decisions.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#111C15]">Expiry Protection</h3>
                  <p className="text-xs text-[#4B5D51] mt-1">
                    Backend deadline checks automatically mark overdue food Expired and block
                    collection or distribution.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works & Illustrated Bento Capabilities */}
        <section id="how-it-works" className="bg-white border-y border-[#DCE5DE] py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#15803D] mb-2">How It Works</p>
              <h2 className="text-3xl font-bold tracking-tight text-[#111C15]">
                From surplus kitchen to verified community distribution in six accountable steps.
              </h2>
            </div>

            {/* Asymmetric Visual Bento Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-[#F8FAF8] border border-[#DCE5DE] rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-[4/3] bg-[#ECF5EE] overflow-hidden">
                  <ResilientImage
                    src={RAW_IMG}
                    alt="Fresh surplus raw vegetables, rice, and lentils arranged in clean crates"
                    fallbackTitle="Raw Food Ingredients"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1">
                  <h3 className="text-lg font-semibold text-[#111C15]">
                    Raw Ingredients &amp; NGO Grocery Needs
                  </h3>
                  <p className="text-sm text-[#4B5D51] mt-1.5 leading-relaxed">
                    Supermarkets and wholesale donors list vegetables, grains, pulses, and packaged
                    groceries. Raw items requiring preparation are matched exclusively to NGOs with
                    verified cooking facilities.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-4 bg-[#F8FAF8] border border-[#DCE5DE] rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-[4/3] bg-[#ECF5EE] overflow-hidden">
                  <ResilientImage
                    src={COOKED_IMG}
                    alt="Hygienic cooked meals packed in stainless steel catering trays and insulated containers"
                    fallbackTitle="Cooked Meal Redistribution"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1">
                  <h3 className="text-lg font-semibold text-[#111C15]">
                    Health-Screened Cooked Meals
                  </h3>
                  <p className="text-sm text-[#4B5D51] mt-1.5 leading-relaxed">
                    Unserved meals declare preparation time, spice level, allergens, and dietary
                    tags. Unknown allergens automatically raise verification warnings.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-3 bg-[#F8FAF8] border border-[#DCE5DE] rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-[4/3] bg-[#ECF5EE] overflow-hidden">
                  <ResilientImage
                    src={VOLUNTEER_IMG}
                    alt="Community volunteer verifying QR handoff code with an insulated food box"
                    fallbackTitle="QR-Verified Delivery"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1">
                  <h3 className="text-lg font-semibold text-[#111C15]">
                    Dual QR Handoffs
                  </h3>
                  <p className="text-sm text-[#4B5D51] mt-1.5 leading-relaxed">
                    Unique pickup and delivery codes verify every volunteer transfer and are
                    invalidated immediately after use.
                  </p>
                </div>
              </div>
            </div>

            {/* 6-Step Editorial Workflow Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8 pt-4">
              {LIFECYCLE_STEPS.map((step) => (
                <div key={step.num} className="pt-4 border-t border-[#DCE5DE]">
                  <span className="font-mono text-xs font-semibold text-[#15803D]">
                    {step.num}
                  </span>
                  <h3 className="mt-1.5 text-base font-semibold text-[#111C15]">{step.title}</h3>
                  <p className="mt-1.5 text-sm text-[#4B5D51] leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Live Impact Dashboard Section */}
        <section id="impact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <ImpactSection
            impact={impact}
            loading={impactLoading}
            onRefresh={onRefreshImpact}
          />
        </section>

        {/* Contact Section */}
        <section id="contact" className="bg-white border-t border-[#DCE5DE] py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-medium text-[#15803D] mb-2">Contact &amp; Inquiries</p>
                <h2 className="text-3xl font-bold tracking-tight text-[#111C15]">
                  Partner with FoodBridge in your city.
                </h2>
                <p className="mt-3 text-sm text-[#4B5D51] leading-relaxed">
                  Questions about onboarding a community kitchen, restaurant group, or campus
                  volunteer drive? Send a message below or register directly for administrator
                  review.
                </p>

                <dl className="mt-8 space-y-4 text-sm border-t border-[#DCE5DE] pt-6">
                  <div>
                    <dt className="text-xs font-medium text-[#64756A]">Demonstration Hub</dt>
                    <dd className="text-[#111C15] font-medium mt-0.5">
                      MG Road Civic Coordination Desk, Bengaluru (Sample Location)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[#64756A]">Coordination Email</dt>
                    <dd className="font-mono text-[#111C15] mt-0.5">contact@foodbridge-demo.org</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[#64756A]">Project Scope</dt>
                    <dd className="text-[#4B5D51] mt-0.5">
                      Academic MERN Full-Stack Prototype (College Demonstration &amp; Viva)
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="lg:col-span-7 bg-[#F8FAF8] border border-[#DCE5DE] rounded-xl p-6 sm:p-8">
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  {contactFeedback && (
                    <FeedbackBanner
                      type={contactFeedback.type}
                      message={contactFeedback.message}
                      onDismiss={() => setContactFeedback(null)}
                    />
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contact-name" className="block text-xs font-medium text-[#111C15] mb-1.5">
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={contactForm.name}
                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                        placeholder="e.g., Priya Nair"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="block text-xs font-medium text-[#111C15] mb-1.5">
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        placeholder="you@organisation.org"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="contact-city" className="block text-xs font-medium text-[#111C15] mb-1.5">
                      City
                    </label>
                    <input
                      id="contact-city"
                      type="text"
                      value={contactForm.city}
                      onChange={(e) => setContactForm({ ...contactForm, city: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-message" className="block text-xs font-medium text-[#111C15] mb-1.5">
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      required
                      minLength={10}
                      value={contactForm.message}
                      onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                      placeholder="Tell us whether you represent a donor kitchen, NGO, or volunteer group..."
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={contactSubmitting}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors"
                  >
                    {contactSubmitting ? 'Sending Message...' : 'Send Inquiry'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-[#111C15] text-[#D1DDD5] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-display font-bold text-white text-base">FoodBridge</p>
            <p className="text-xs text-[#9BB0A3] mt-1 max-w-xl">
              Academic Prototype (GitHub Pages Simulated Demo using browser localStorage and
              fictional data). Not a certified food safety authority, production authentication
              service, or real payment platform.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-[#B7C8BD]">
            <a href="#about" className="hover:text-white transition-colors">
              About
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#impact" className="hover:text-white transition-colors">
              Impact
            </a>
            <button
              type="button"
              onClick={() => onNavigateAuth('login')}
              className="hover:text-white transition-colors"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => onNavigateAuth('register')}
              className="hover:text-white transition-colors"
            >
              Register
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
