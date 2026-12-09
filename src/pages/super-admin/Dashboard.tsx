import React, { useEffect, useState } from 'react';
import {
  Users, ShieldCheck, BookOpen, TrendingUp, Server,
  Globe, ArrowUpRight, Megaphone, Eye,
  GraduationCap, UserCheck, UserX, RefreshCw
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';
import Loader from '../../components/common/Loader';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { getSuperAdminDashboardApi } from '../../api/dashboardApi';
import { createNotificationApi } from '../../api/notificationApi';
import RegistrationChart, {safePercent} from '../../components/ui/RegistrationChart';
import { toggleUserStatusApi } from '../../api/superadminApi';

const SuperAdminDashboard: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dashData, setDashData] = useState<any>(null);
  const [isBroadcastOpen, setIsBroadcastOpen] = useState(false);
  const [isServerLogsOpen, setIsServerLogsOpen] = useState(false);
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementBody, setAnnouncementBody] = useState('');
  const [targetRoles, setTargetRoles] = useState<string[]>(['student', 'teacher', 'admin']);
  const [recentUsers, setRecentUsers] = useState<any[]>([]);
  const [serverLogs, setServerLogs] = useState<any[]>([]);

  const navigate = useNavigate();
  const { showToast } = useToast();

  // ─── TERA API LOGIC ───────────────────────────────────────────────────────
  const fetchDashboard = async () => {
    try {
      const dashRes = await getSuperAdminDashboardApi();
      if (!dashRes?.success || !dashRes.data) throw new Error("Dashboard data unavailable");

      setDashData(dashRes.data);

      const logs = (dashRes.data?.recentActivity ?? []).slice(0, 8).map((u: any) => ({
        time: new Date(u.createdAt).toLocaleTimeString(),
        level: 'INFO',
        message: `${u.name} (${u.role}) joined the platform`,
      }));
      setServerLogs(logs);

      const users = (dashRes.data?.recentActivity || []).slice(0, 4).map((u: any) => ({
        id: u.id || u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        date: new Date(u.createdAt).toLocaleDateString(),
        status: u.isActive ? 'Active' : 'Suspended',
      }));
      setRecentUsers(users);
      return true;
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
      showToast('Failed to load dashboard data', 'error');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementTitle.trim() || !announcementBody.trim() || !targetRoles.length) {
      showToast('Please fill all fields', 'error');
      return;
    }
    try {
      await createNotificationApi({
        title: announcementTitle,
        message: announcementBody,
        role: targetRoles.join(','),
        type: 'info',
      });
      showToast('Announcement broadcasted successfully!', 'success');
      setIsBroadcastOpen(false);
      setAnnouncementTitle('');
      setAnnouncementBody('');
    } catch (error) {
      showToast('Failed to broadcast announcement', 'error');
    }
  };

  const handleToggleUserStatus = async (userId: string) => {
    const u = recentUsers.find(u => u.id === userId);
    if (!u) return;
    try {
      await toggleUserStatusApi(userId, u.status !== 'Active');
      const newStatus = u.status === 'Active' ? 'Suspended' : 'Active';
      setRecentUsers(prev => prev.map(item =>
        item.id === userId ? { ...item, status: newStatus } : item
      ));
      showToast(`User ${u.name} ${newStatus === 'Active' ? 'activated' : 'suspended'}`, 'success');
      await fetchDashboard();
    } catch (error) {
      showToast('Failed to update user status', 'error');
    }
  };

  const handleApproveUser = async (userId: string) => {
    const u = recentUsers.find(item => item.id === userId);
    try {
      await toggleUserStatusApi(userId, true);
      setRecentUsers(prev => prev.map(item =>
        item.id === userId ? { ...item, status: 'Active' } : item
      ));
      if (u) {
        showToast(`User ${u.name} approved successfully`, 'success');
        await fetchDashboard();
      }
    } catch (error) {
      showToast('Failed to approve user', 'error');
    }
  };

  const handleRefreshStats = async () => {
    setIsRefreshing(true);
    try {
      if (await fetchDashboard()) showToast('Stats refreshed successfully', 'success');
    } finally {
      setIsRefreshing(false);
    }
  };
  // ─────────────────────────────────────────────────────────────────────────

  if (isLoading) return <Loader />;

  const stats = [
    { title: 'Total Students', value: dashData?.systemStats?.users?.students ?? '0', change: 'View all', icon: <GraduationCap className="w-5 h-5" />, path: '/super-admin/manage-users' },
    { title: 'Total Admins', value: dashData?.systemStats?.users?.admins ?? '0', change: 'Manage', icon: <ShieldCheck className="w-5 h-5" />, path: '/super-admin/manage-admins' },
    { title: 'Total Courses', value: dashData?.systemStats?.courses?.total ?? '0', change: 'View stats', icon: <BookOpen className="w-5 h-5" />, path: '/super-admin/platform-stats' },
    { title: 'Total Teachers', value: dashData?.systemStats?.users?.teachers ?? '0', change: 'View all', icon: <Users className="w-5 h-5" />, path: '/super-admin/all-teachers' },
  ];

  if (!dashData) return <Card><p>Dashboard data unavailable.</p><Button onClick={handleRefreshStats}>Retry</Button></Card>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Platform Overview</h1>
          <p className="page-subtitle">Real-time insights and system control.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={handleRefreshStats} disabled={isRefreshing}>
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </Button>
          <Button onClick={() => setIsBroadcastOpen(true)}>
            <Megaphone className="w-4 h-4" /> Announcement
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <Card key={i} hover onClick={() => navigate(s.path)} className="cursor-pointer group">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center text-gray-700 group-hover:bg-black group-hover:text-white transition-colors">
                {s.icon}
              </div>
              <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> {s.change}
              </span>
            </div>
            <p className="text-sm text-gray-500">{s.title}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{s.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Growth Analytics — friend ka hover tooltip UI + tera real data */}
        <div className="lg:col-span-2">
          <Card>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-bold text-gray-900">User Growth</h3>
                <p className="text-xs text-gray-400">New registrations · last 12 months (UTC)</p>
              </div>
            </div>
            <RegistrationChart months={dashData.monthlyGrowth} />
          </Card>
        </div>

        {/* System Health — friend ka UI + tera real data */}
        <div className="flex flex-col h-full">
          <Card className="flex-1 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-gray-900">Platform Snapshot</h3>
              <div className="flex items-center gap-2 px-3 py-1 bg-emerald-50 rounded-full border border-emerald-100">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-xs text-emerald-700 font-bold">Data loaded</span>
              </div>
            </div>

            <div className="space-y-6 flex-1">
              {[
                {
                  label: 'Active accounts',
                  val: safePercent(dashData?.systemStats?.users?.active,dashData?.systemStats?.users?.total),
                  icon: Server,
                },
                {
                  label: 'Published Courses',
                  val: safePercent(dashData?.systemStats?.courses?.published,dashData?.systemStats?.courses?.total),
                  icon: Globe,
                },
                {
                  label: 'Active admin accounts',
                  val: safePercent(dashData?.systemStats?.users?.activeAdmins,dashData?.systemStats?.users?.admins),
                  icon: BookOpen,
                },
              ].map((metric, i) => (
                <div key={i}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="flex items-center gap-2 text-gray-600">
                      <metric.icon className="w-4 h-4 text-gray-400" /> {metric.label}
                    </span>
                    <span className="font-bold text-gray-900">{metric.val}%</span>
                  </div>
                  <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-1000 bg-black`}
                      style={{ width: `${metric.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100">
              <Button variant="outline" className="w-full" onClick={() => setIsServerLogsOpen(true)}>
                View Recent Registrations <ArrowUpRight className="w-3 h-3" />
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Recent Registrations */}
      <Card padding="none">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-bold text-gray-900">Recent Registrations</h3>
          <Button variant="ghost" size="sm" onClick={() => navigate('/super-admin/manage-users')}>
            View All Users
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-6 py-3 font-semibold">User</th>
                <th className="px-6 py-3 font-semibold">Role</th>
                <th className="px-6 py-3 font-semibold">Date</th>
                <th className="px-6 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {recentUsers.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-400">No recent registrations</td>
                </tr>
              )}
              {recentUsers.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-3 font-medium text-gray-900">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center font-bold text-xs text-gray-600">
                        {u.name.charAt(0)}
                      </div>
                      <div>
                        <p>{u.name}</p>
                        <p className="text-xs text-gray-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-3 text-gray-500">{u.role}</td>
                  <td className="px-6 py-3 text-gray-400 text-xs">{u.date}</td>
                  <td className="px-6 py-3">
                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${u.status === 'Active' || u.status === 'Verified'
                      ? 'bg-emerald-100 text-emerald-700'
                      : u.status === 'Suspended'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-700'
                      }`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
                        title="View Details"
                        onClick={() => navigate('/super-admin/manage-users')}
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {u.status === 'Pending' && (
                        <button
                          onClick={() => handleApproveUser(u.id)}
                          className="p-1.5 rounded-lg hover:bg-emerald-100 text-emerald-600"
                          title="Approve User"
                        >
                          <UserCheck className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleToggleUserStatus(u.id)}
                        className={`p-1.5 rounded-lg ${u.status === 'Active' || u.status === 'Verified'
                          ? 'hover:bg-red-100 text-red-500'
                          : 'hover:bg-emerald-100 text-emerald-600'
                          }`}
                        title="Toggle Status"
                      >
                        {u.status === 'Active' || u.status === 'Verified' ? (
                          <UserX className="w-4 h-4" />
                        ) : (
                          <UserCheck className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Broadcast Modal */}
      <Modal isOpen={isBroadcastOpen} onClose={() => setIsBroadcastOpen(false)} title="Broadcast Announcement" size="md">
        <form onSubmit={handleBroadcast} className="space-y-4">
          <Input
            label="Title"
            placeholder="e.g., System Maintenance Notice"
            value={announcementTitle}
            onChange={(e) => setAnnouncementTitle(e.target.value)}
            required
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Message Body</label>
            <textarea
              className="input-field min-h-30"
              placeholder="Type your announcement here..."
              value={announcementBody}
              onChange={(e) => setAnnouncementBody(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Target Audience</label>
            <div className="flex flex-wrap gap-2">
              {['student', 'teacher', 'admin'].map((role) => (
                <label key={role} className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 border border-gray-200">
                  <input
                    type="checkbox"
                    checked={targetRoles.includes(role)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setTargetRoles([...targetRoles, role]);
                      } else {
                        setTargetRoles(targetRoles.filter(r => r !== role));
                      }
                    }}
                    className="rounded text-black focus:ring-black"
                  />
                  <span className="text-sm capitalize text-gray-700">{role}s</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="submit" className="flex-1" disabled={targetRoles.length === 0}>
              <Megaphone className="w-4 h-4" /> Send Broadcast
            </Button>
            <Button type="button" variant="secondary" onClick={() => setIsBroadcastOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      {/* Server Logs Modal */}
      <Modal isOpen={isServerLogsOpen} onClose={() => setIsServerLogsOpen(false)} title="Recent Registrations" size="lg">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Recently created accounts (not server logs)</p>
            <Button variant="outline" size="sm" onClick={handleRefreshStats}>
              <RefreshCw className="w-4 h-4" /> Refresh
            </Button>
          </div>
          <div className="bg-gray-900 rounded-lg p-4 max-h-96 overflow-y-auto border border-gray-800">
            <div className="space-y-2 font-mono text-sm">
              {serverLogs.length === 0 && (
                <p className="text-gray-500 text-center py-4">No recent registrations</p>
              )}
              {serverLogs.map((log, i) => (
                <div key={i} className="flex gap-3">
                  <span className="text-gray-500">[{log.time}]</span>
                  <span className={`font-bold ${log.level === 'ERROR' ? 'text-red-400' :
                    log.level === 'WARNING' ? 'text-yellow-400' :
                      'text-emerald-400'
                    }`}>
                    [{log.level}]
                  </span>
                  <span className="text-gray-300">{log.message}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setIsServerLogsOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default SuperAdminDashboard;