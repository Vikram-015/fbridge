import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Truck,
  PackageCheck,
  ShieldCheck,
  Ban,
} from 'lucide-react';
import type { DonationStatus, MatchResultStatus } from '../types/index.ts';

export function DonationStatusLabel({ status }: { status: DonationStatus }) {
  const styles: Record<DonationStatus, { color: string; Icon: React.ComponentType<{ className?: string }> }> = {
    Available: { color: 'text-[#15803D]', Icon: CheckCircle2 },
    Reserved: { color: 'text-[#B45309]', Icon: Clock },
    Approved: { color: 'text-[#166534]', Icon: ShieldCheck },
    'Volunteer Assigned': { color: 'text-[#0F766E]', Icon: Truck },
    'Picked Up': { color: 'text-[#1D4ED8]', Icon: Truck },
    Delivered: { color: 'text-[#0369A1]', Icon: PackageCheck },
    Distributed: { color: 'text-[#15803D]', Icon: CheckCircle2 },
    Rejected: { color: 'text-[#B91C1C]', Icon: XCircle },
    Expired: { color: 'text-[#64748B]', Icon: Ban },
  };

  const { color, Icon } = styles[status] || { color: 'text-[#475569]', Icon: Clock };

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
}

export function MatchStatusLabel({ status }: { status: MatchResultStatus }) {
  if (status === 'Potential Match') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Potential Match</span>
      </span>
    );
  }
  if (status === 'Verification Required') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>Verification Required</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] whitespace-nowrap">
      <XCircle className="w-3.5 h-3.5 shrink-0" />
      <span>Dietary Mismatch</span>
    </span>
  );
}

export function FeedbackBanner({
  type,
  message,
  onDismiss,
}: {
  type: 'success' | 'error' | 'info';
  message: string;
  onDismiss?: () => void;
}) {
  if (!message) return null;
  const styles =
    type === 'success'
      ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#14532D]'
      : type === 'error'
      ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
      : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]';

  return (
    <div
      role="alert"
      className={`flex items-start justify-between gap-3 px-4 py-3 text-sm rounded-lg border ${styles}`}
    >
      <div className="flex items-start gap-2.5">
        {type === 'success' ? (
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
        ) : type === 'error' ? (
          <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
        ) : (
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
        )}
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-medium underline underline-offset-2 shrink-0 hover:opacity-80"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}

export function ResilientImage({
  src,
  alt,
  fallbackTitle,
  className = '',
}: {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#ECF5EE] text-[#166534] p-6 text-center ${className}`}
      >
        <span className="font-display font-semibold text-base">{fallbackTitle}</span>
        <span className="text-xs text-[#4B5D51] mt-1">FoodBridge Redistribution Network</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
