import React, { useEffect, useState } from 'react';
import { Users, Award, Download, RefreshCw, IndianRupee } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import { getPlatformStatsApi, getRevenueApi } from '../../api/superadminApi';
import RegistrationChart from '../../components/ui/RegistrationChart';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const UserPlus: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <line x1="20" y1="8" x2="20" y2="14" />
    <line x1="23" y1="11" x2="17" y2="11" />
  </svg>
);

const PlatformStats: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [statsData, setStatsData] = useState<any>(null);
  const [revenueData, setRevenueData] = useState<any>(null);
  const { showToast } = useToast();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-IN').format(num);
  };

  const loadStats = async () => {
    setIsLoading(true);
    try {
      const [statsRes, revenueRes] = await Promise.all([
        getPlatformStatsApi(),
        getRevenueApi(),
      ]);
      if (!statsRes?.success || !revenueRes?.success) throw new Error("Stats unavailable");
      setStatsData(statsRes.data);
      setRevenueData(revenueRes.data);
      return true;
    } catch (error) {
      showToast('Failed to load platform stats', 'error');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      if (await loadStats()) showToast('Stats refreshed successfully', 'success');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleExport = (type: 'pdf' | 'csv') => {
    if (!statsData || !revenueData) return;
    try {
      const rows: (string|number)[][] = [
        ['Metric','Value'],['Total users',statsData.users.total],['Active accounts',statsData.users.active],['Admins',statsData.users.admins],['Super admins',statsData.users.superAdmins],['Total students',statsData.users.students],['Total courses',statsData.courses.total],['Published courses',statsData.courses.published],['Pending courses',statsData.courses.pending],['Total enrollments',statsData.courses.totalEnrollments],['Estimated enrollment value (INR, not payments)',revenueData.totalRevenue],['Monthly registrations (UTC)','Count'],...(statsData.monthlyGrowth||[]).map((m:any)=>[m.key,m.registrations])
      ];
      const filename=`coursehive-statistics-${new Date().toISOString().slice(0,10)}`;
      if (type==='pdf') {const doc=new jsPDF();doc.text('CourseHive platform statistics',14,16);autoTable(doc,{head:[rows[0]],body:rows.slice(1),startY:24});doc.save(filename+'.pdf');}
      else {const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=filename+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
      showToast('Report download requested', 'success');
    } catch {showToast('Report export failed','error');}
  };

  if (isLoading) return <Loader text="Loading platform stats..." />;
  if (!statsData || !revenueData) return <Card><p>Platform statistics unavailable.</p><Button onClick={handleRefresh}>Retry</Button></Card>;

  // ─── REAL API DATA ────────────────────────────────────────────────────────
  const stats = [
    { title: 'Total Enrollments', value: formatNumber(statsData?.courses?.totalEnrollments ?? 0), change: 'All time', icon: Users },
    { title: 'Total Students', value: formatNumber(statsData?.users?.students ?? 0), change: 'All time', icon: UserPlus },
    { title: 'Published Courses', value: formatNumber(statsData?.courses?.published ?? 0), change: 'All time', icon: Award },
    { title: 'Estimated enrollment value', value: formatCurrency(revenueData?.totalRevenue ?? 0), change: 'All time', icon: IndianRupee },
  ];

  const topCourses = (revenueData?.courseRevenue || []).slice(0, 4).map((c: any) => ({
    name: c.courseTitle,
    students: c.enrollments,
    rating: 'N/A',
    completion: 'N/A',
    revenue: c.revenue,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Platform Statistics</h1>
          <p className="page-subtitle">All-time totals and registration trends. Enrollment value is not collected revenue.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <span className="self-center text-sm text-gray-500">All-time totals · 12-month chart</span>
          <Button variant="outline" onClick={handleRefresh} disabled={isRefreshing}>
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => handleExport('pdf')}>
              <Download className="w-4 h-4" /> PDF
            </Button>
            <Button variant="outline" onClick={() => handleExport('csv')}>
              <Download className="w-4 h-4" /> CSV
            </Button>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, idx) => (
          <Card key={idx} className="hover:border-black transition-all duration-300 cursor-pointer group">
            <div className="flex items-start justify-between mb-4">
              <div className="p-2 bg-gray-100 rounded-lg text-gray-700 group-hover:bg-black group-hover:text-white transition-colors">
                <stat.icon className="w-5 h-5" />
              </div>
              <div className="text-xs font-medium px-2 py-1 rounded-full bg-gray-100 text-gray-600">
                {stat.change}
              </div>
            </div>
            <p className="text-2xl font-black text-gray-900">{stat.value}</p>
            <p className="text-sm text-gray-500 font-medium">{stat.title}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Growth Chart — real API data */}
        <Card className="flex flex-col h-full">
          <div className="mb-6"><h3 className="text-lg font-bold text-gray-900">User Registration Growth</h3><p className="text-sm text-gray-500">New accounts by month · last 12 months (UTC)</p></div>
          <RegistrationChart months={statsData.monthlyGrowth}/>
        </Card>

        {/* Top Courses — real API data */}
        <Card className="flex flex-col h-full">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Top Courses by Enrollment</h3>
              <p className="text-sm text-gray-500">Enrollment counts and current list-price estimates (not payments)</p>
            </div>
          </div>

          {topCourses.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
              No course data available
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-75 pr-2">
              {topCourses.map((course: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100 hover:border-gray-300 transition-all cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shadow-sm ${idx === 0 ? 'bg-yellow-100 text-yellow-700' :
                        idx === 1 ? 'bg-gray-200 text-gray-700' :
                          idx === 2 ? 'bg-orange-100 text-orange-700' :
                            'bg-white text-gray-500 border border-gray-200'
                      }`}>
                      {idx + 1}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900 group-hover:text-blue-600 transition-colors">{course.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{course.students} students</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-emerald-600">{formatCurrency(course.revenue)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Course Stats */}
      <Card>
        <h3 className="text-lg font-bold text-gray-900 mb-4">Course Statistics</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Total Courses', value: statsData?.courses?.total ?? 0, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Published Courses', value: statsData?.courses?.published ?? 0, color: 'text-green-600', bg: 'bg-green-50' },
            { label: 'Pending Approval', value: statsData?.courses?.pending ?? 0, color: 'text-orange-600', bg: 'bg-orange-50' },
            { label: 'Draft', value: statsData.courses.draft ?? 0, color: 'text-gray-600', bg: 'bg-gray-50' },
            { label: 'Rejected', value: statsData.courses.rejected ?? 0, color: 'text-red-600', bg: 'bg-red-50' },
            { label: 'Archived', value: statsData.courses.archived ?? 0, color: 'text-gray-600', bg: 'bg-gray-50' },
          ].map((item, i) => (
            <div key={i} className={`${item.bg} border border-gray-200 rounded-xl p-6 text-center`}>
              <p className={`text-3xl font-black ${item.color}`}>{formatNumber(item.value)}</p>
              <p className="text-sm text-gray-600 mt-1">{item.label}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default PlatformStats;