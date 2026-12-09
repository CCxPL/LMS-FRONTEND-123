import React, { useEffect, useState } from 'react';
import { GraduationCap, TrendingUp, BarChart3, CheckCircle } from 'lucide-react';
import Card from '../../components/ui/Card';
import { getProgressSummaryApi } from '../../api/studentApi';

const Progress: React.FC = () => {
  const [overallStats,setOverallStats]=useState({totalCourses:0,completedCourses:0,inProgressCourses:0,totalAssignments:0,completedAssignments:0,averageScore:null as number|null});
  const [courseProgress,setCourseProgress]=useState<any[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const fetchAllData=async()=>{setLoading(true);setError('');try{const res=await getProgressSummaryApi();setOverallStats(res.data.totals);setCourseProgress(res.data.courses);}catch{setError('Unable to load progress. Please retry.');}finally{setLoading(false);}};
  useEffect(()=>{void fetchAllData();},[]);
  if(error)return <div role="alert" className="p-6 text-center"><p>{error}</p><button className="mt-3 border rounded px-4 py-2" onClick={fetchAllData}>Retry</button></div>;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-gray-900" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Progress</h1>
        <p className="text-gray-500 text-sm mt-1">Track your learning journey</p>
      </div>

      {/* Overall Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          {
            label: 'Courses Completed',
            value: `${overallStats.completedCourses}/${overallStats.totalCourses}`,
            icon: <CheckCircle className="w-6 h-6" />,
          },
          {
            label: 'Assignments Done',
            value: `${overallStats.completedAssignments}/${overallStats.totalAssignments}`,
            icon: <BarChart3 className="w-6 h-6" />,
          },
          {
            label: 'Average Score',
            value: overallStats.averageScore===null?'N/A':`${overallStats.averageScore}%`,
            icon: <TrendingUp className="w-6 h-6" />,
          },
        ].map((stat, idx) => (
          <Card key={idx} hover>
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-gray-100 text-gray-700">
                {stat.icon}
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                <p className="text-xs text-gray-500 uppercase">{stat.label}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Course-wise Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-gray-500" /> Course Progress
            </h3>
            {courseProgress.length === 0 ? (
              <p className="text-gray-400 text-center py-8">No courses enrolled yet.</p>
            ) : (
              <div className="space-y-8">
                {courseProgress.map((course) => (
                  <div key={course.id}>
                    <div className="flex justify-between items-end mb-2">
                      <h4 className="font-bold text-gray-900">{course.name}</h4>
                      <span className="text-xl font-bold text-gray-900">{course.progress}%</span>
                    </div>

                    <div className="w-full bg-gray-100 rounded-full h-3 mb-4 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-black transition-all duration-1000"
                        style={{ width: `${course.progress}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-gray-50 rounded-lg p-3 text-center">
                        <p className="text-xs text-gray-500">Lessons</p>
                        <p className="font-bold text-gray-900">
                          {course.lessonsCompleted}/{course.totalLessons}
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3 text-center">
                        <p className="text-xs text-gray-500">Quiz Avg</p>
                        <p className="font-bold text-gray-900">
                          {course.quizScore !== null ? `${course.quizScore}%` : 'N/A'}
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3 text-center">
                        <p className="text-xs text-gray-500">Status</p>
                        <p className="font-bold text-gray-900">
                          {course.progress === 100 ? 'Done' : 'Active'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Progress;