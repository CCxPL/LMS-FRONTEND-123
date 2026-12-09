import axiosInstance from '../api/axiosInstance';
import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import PortalLayout from './PortalLayout';
import { LayoutDashboard, Users, BookOpen, GraduationCap, Activity, MessageSquare, ClipboardList, Bell, Calendar, FileText, Award } from 'lucide-react';

const sidebarItems = [
  { label: 'Dashboard', path: '/admin/dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
  { label: 'Teachers', path: '/admin/manage-teachers', icon: <Users className="w-5 h-5" /> },
  { label: 'Courses', path: '/admin/manage-courses', icon: <BookOpen className="w-5 h-5" /> },
  { label: 'Schedule', path: '/admin/schedule', icon: <Calendar className="w-5 h-5" /> },
  { label: 'Students', path: '/admin/manage-students', icon: <GraduationCap className="w-5 h-5" /> },
  { label: 'Attendance Report', path: '/admin/attendance-report', icon: <FileText className="w-5 h-5" /> },
  { label: 'Certificate Management', path: '/admin/certificate-management', icon: <Award className="w-5 h-5" /> }, // ✅ NEW
  { label: 'Messages', path: '/admin/messages', icon: <MessageSquare className="w-5 h-5" /> },
  { label: 'Tasks', path: '/admin/tasks', icon: <ClipboardList className="w-5 h-5" /> },
  { label: 'Notifications', path: '/admin/notifications', icon: <Bell className="w-5 h-5" /> },
  { label: 'Activity', path: '/admin/activity', icon: <Activity className="w-5 h-5" /> },
];

const requiredByPath: Record<string, string> = {
  '/admin/manage-teachers': 'manage-teachers', '/admin/manage-courses': 'manage-courses', '/admin/schedule': 'manage-courses',
  '/admin/manage-students': 'manage-students', '/admin/attendance-report': 'view-analytics',
  '/admin/activity': 'view-analytics', '/admin/certificate-management': 'manage-students',
};
const AdminLayout: React.FC = () => {
  const location = useLocation();
  const [permissions, setPermissions] = useState<string[] | null>(null);
  const [permissionError, setPermissionError] = useState(false);
  const [loadedPath, setLoadedPath] = useState('');
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await axiosInstance.get('/users/profile');
        const list = response.data?.data?.user?.permissions;
        if (!Array.isArray(list)) throw new Error('Permission list missing');
        if (active) { setPermissions(list); setPermissionError(false); setLoadedPath(location.pathname); }
      } catch { if (active) { setPermissions(null); setPermissionError(true); setLoadedPath(location.pathname); } }
    };
    void load();
    window.addEventListener('focus', load);
    return () => { active = false; window.removeEventListener('focus', load); };
  }, [location.pathname]);
  const allowed = (path: string) => !requiredByPath[path] || permissions?.includes(requiredByPath[path]);
  const ready = loadedPath === location.pathname && permissions !== null;

  return <PortalLayout items={sidebarItems.filter(item => allowed(item.path))}>
    {permissionError && loadedPath === location.pathname ? <div role="alert">Unable to load permissions. Refresh to retry.</div> : !ready ? <div>Loading permissions...</div> : !allowed(location.pathname) ? <div role="alert">You do not have permission to access this page.</div> : location.pathname === '/admin/dashboard' && !permissions?.includes('view-analytics') ? <div><h1 className="text-xl font-semibold">Admin Dashboard</h1><p>Use the sidebar to access your permitted modules. Analytics access is restricted.</p></div> : <Outlet />}
  </PortalLayout>;
};

export default AdminLayout;