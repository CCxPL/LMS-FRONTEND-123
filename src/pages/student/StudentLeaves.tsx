import React, { useEffect, useState } from 'react';
import { Umbrella, Calendar, Plus, Trash2, RefreshCw } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import Loader from '../../components/common/Loader';
import { applyLeaveApi, cancelLeaveApi, getMyLeavesApi } from '../../api/leaveApi';

const StudentLeaves: React.FC = () => {
  const { showToast } = useToast();
  const [leaves, setLeaves] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');

  const loadLeaves = async () => {
    try {
      const res = await getMyLeavesApi();
      setLeaves(res.data?.data?.leaves || res.data?.leaves || []);
    } catch {
      showToast('Failed to load leaves', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLeaves();
  }, []);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate || !reason.trim()) {
      showToast('Please fill all fields', 'error');
      return;
    }
    if (new Date(startDate) > new Date(endDate)) {
      showToast('End date must be after start date', 'error');
      return;
    }
    setIsSubmitting(true);
    try {
      await applyLeaveApi({ startDate, endDate, reason: reason.trim() });
      showToast('Leave applied successfully', 'success');
      setStartDate('');
      setEndDate('');
      setReason('');
      await loadLeaves();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to apply leave', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await cancelLeaveApi(id);
      showToast('Leave cancelled', 'success');
      await loadLeaves();
    } catch {
      showToast('Failed to cancel leave', 'error');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-700';
      case 'rejected': return 'bg-red-100 text-red-700';
      default: return 'bg-amber-100 text-amber-700';
    }
  };

  if (isLoading) return <Loader text="Loading your leaves..." />;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-orange-100 rounded-lg">
            <Umbrella className="w-6 h-6 text-orange-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Leaves</h1>
            <p className="text-sm text-gray-500">Apply for leave and track your requests</p>
          </div>
        </div>
        <button
          onClick={loadLeaves}
          className="p-2 hover:bg-gray-100 rounded-lg transition"
          title="Refresh"
        >
          <RefreshCw className="w-5 h-5 text-gray-500" />
        </button>
      </div>

      {/* Apply Leave Form */}
      <form onSubmit={handleApply} className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Plus className="w-5 h-5 text-orange-600" />
          Apply for Leave
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              required
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="Enter reason for leave..."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            required
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 bg-black text-white text-sm font-medium rounded-lg hover:bg-gray-800 disabled:opacity-50"
        >
          {isSubmitting ? 'Submitting...' : 'Submit Leave Request'}
        </button>
      </form>

      {/* My Leaves List */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Leave History ({leaves.length})</h2>
        </div>
        {leaves.length === 0 ? (
          <div className="p-8 text-center text-gray-500 text-sm">No leave requests yet.</div>
        ) : (
          <div className="divide-y divide-gray-200">
            {leaves.map((leave) => (
              <div key={leave.id} className="p-4 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-medium text-gray-900">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <span>
                      {new Date(leave.startDate).toLocaleDateString()} - {new Date(leave.endDate).toLocaleDateString()}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${getStatusBadge(leave.status)}`}>
                      {leave.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{leave.reason}</p>
                </div>
                {leave.status === 'pending' && (
                  <button
                    onClick={() => handleCancel(leave.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="Cancel Leave"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentLeaves;
