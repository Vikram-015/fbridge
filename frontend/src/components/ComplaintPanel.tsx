import React, { useEffect, useState, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { apiRequest, formatDateTime } from '../api/client.ts';
import { FeedbackBanner } from './StatusText.tsx';
import type { Complaint } from '../types/index.ts';

interface ComplaintPanelProps {
  token: string;
}

export function ComplaintPanel({ token }: ComplaintPanelProps) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ complaints: Complaint[] }>('/api/complaints', { token });
      setComplaints(res.complaints);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load complaints.',
      });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/complaints', {
        method: 'POST',
        token,
        body: { subject, message },
      });
      setFeedback({ type: 'success', message: res.message });
      setSubject('');
      setMessage('');
      await loadComplaints();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to submit complaint.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE5DE] rounded-xl p-6">
        <h2 className="text-lg font-bold text-[#111C15]">Submit a Complaint or Feedback</h2>
        <p className="text-sm text-[#4B5D51] mt-1">
          Report handoff delays, listing discrepancies, or platform suggestions directly to the
          Administrator review queue.
        </p>

        {feedback && (
          <div className="mt-4">
            <FeedbackBanner
              type={feedback.type}
              message={feedback.message}
              onDismiss={() => setFeedback(null)}
            />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="comp-subject" className="block text-xs font-medium text-[#111C15] mb-1.5">
              Subject
            </label>
            <input
              id="comp-subject"
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Pickup delay or listing accuracy issue"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            />
          </div>
          <div>
            <label htmlFor="comp-message" className="block text-xs font-medium text-[#111C15] mb-1.5">
              Detailed Message
            </label>
            <textarea
              id="comp-message"
              rows={4}
              required
              minLength={8}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe what happened, including the food item or date if applicable..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{submitting ? 'Submitting...' : 'Submit Complaint'}</span>
          </button>
        </form>
      </div>

      <div className="bg-white border border-[#DCE5DE] rounded-xl p-6">
        <h3 className="text-base font-bold text-[#111C15] mb-4">Your Submitted Complaints</h3>
        {loading ? (
          <p className="text-sm text-[#4B5D51]">Loading complaint history...</p>
        ) : complaints.length === 0 ? (
          <p className="text-sm text-[#4B5D51]">You have not submitted any complaints yet.</p>
        ) : (
          <div className="divide-y divide-[#DCE5DE] border-t border-[#DCE5DE]">
            {complaints.map((c) => (
              <div key={c._id} className="py-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#111C15]">{c.subject}</p>
                  <span
                    className={`text-xs font-semibold ${
                      c.status === 'Resolved' ? 'text-[#15803D]' : 'text-[#B45309]'
                    }`}
                  >
                    {c.status}
                  </span>
                </div>
                <p className="text-sm text-[#4B5D51]">{c.message}</p>
                <p className="text-xs font-mono text-[#64756A]">
                  Submitted: {formatDateTime(c.createdAt)}
                </p>
                {c.status === 'Resolved' && c.resolution && (
                  <div className="mt-2 p-3 bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg text-xs text-[#14532D]">
                    <p className="font-semibold">Administrator Resolution:</p>
                    <p className="mt-0.5">{c.resolution}</p>
                    {c.resolvedAt && (
                      <p className="mt-1 font-mono text-[#166534]">
                        Resolved: {formatDateTime(c.resolvedAt)}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
