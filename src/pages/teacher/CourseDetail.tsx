import { mediaUrl, seconds, isTextLesson } from "../../utils/media";
import VideoPlayer from "../../components/ui/VideoPlayer";
import { courseStatus, enrollmentCount } from '../../utils/courseStatus';
import { createModuleApi } from '../../api/moduleApi';
// src/pages/teacher/CourseDetail.tsx
import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, BookOpen, Users, Star,
  Play, FileText, Edit, Trash2, Eye, Plus,
  CheckCircle, Upload, Video,
  XCircle, UploadCloud, BarChart, Settings
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Loader from '../../components/common/Loader';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import { getCourseByIdApi, updateCourseApi } from '../../api/courseApi';
import { getEnrolledStudentsApi } from '../../api/teacherApi';
import { uploadVideoApi, uploadImageApi } from '../../api/uploadApi';
import { createVideoApi, updateVideoApi, deleteVideoApi } from '../../api/videoApi';

const CourseDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [course, setCourse] = useState<any>(null);
  const [videos, setVideos] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'content' | 'upload' | 'students' | 'analytics'>('overview');
  const [showEditModal, setShowEditModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [newModuleTitle,setNewModuleTitle]=useState('');

  // Course edit fields
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editLevel, setEditLevel] = useState('');
  const [editDuration, setEditDuration] = useState('');
  const [editThumbnail,setEditThumbnail]=useState<File|null>(null);
  const [editLessonFile,setEditLessonFile]=useState<File|null>(null);
  const [editLessonUrl,setEditLessonUrl]=useState('');
  const [previewVideo,setPreviewVideo]=useState<any>(null);

  // Lesson edit state
  const [editingLesson, setEditingLesson] = useState<{ moduleId: string; lesson: any } | null>(null);
  const [editLessonTitle, setEditLessonTitle] = useState('');
  const [editLessonDuration, setEditLessonDuration] = useState('');
  const [editLessonContent, setEditLessonContent] = useState('');

  // Delete lesson state
  const [deleteLesson, setDeleteLesson] = useState<{ moduleId: string; lessonId: string } | null>(null);

  // Upload states
  const [uploadType, setUploadType] = useState<'video' | 'text'>('video');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadUrl,setUploadUrl]=useState('');
  const [uploadModule,setUploadModule]=useState('');
  const [uploadDuration,setUploadDuration]=useState('0');
  const [uploadContentText, setUploadContentText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadCourse();
  }, [id]);

  // ─── REAL API ─────────────────────────────────────────────────────────────
  const loadCourse = async () => {
    if (!id) return;
    try {
      const res = await getCourseByIdApi(id);
      const { course, videos } = res.data;
      setCourse(course);
      setVideos(videos || []);
      setEditTitle(course.title);
      setEditDesc(course.description);
      setEditPrice(course.price?.toString() || '');
      setEditLevel(course.level || 'beginner');
      setEditDuration(course.duration || '');

      try {
        const studRes = await getEnrolledStudentsApi(id);
        setStudents(studRes.data?.students || []);
      } catch { }
    } catch (error) {
      showToast('Failed to load course', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editTitle.trim()) { showToast('Title cannot be empty', 'error'); return; }
    setIsSaving(true);
    try {
      let thumbnail=course.thumbnail || '';
      if(editThumbnail){const result=await uploadImageApi(editThumbnail);thumbnail=result.data?.url;if(!thumbnail)throw new Error('Thumbnail upload failed');}
      await updateCourseApi(id!, {
        thumbnail,
        title: editTitle,
        description: editDesc,
        price: parseFloat(editPrice) || 0,
        level: editLevel,
        duration: editDuration,
      });
      setEditThumbnail(null);await loadCourse();
      setShowEditModal(false);
      showToast('Course updated successfully!', 'success');
    } catch {
      showToast('Failed to update course', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTogglePublish = async () => {
    if (!course || isSaving) return;
    setIsSaving(true);
    try {
      const next = courseStatus(course) === 'pending' ? 'DRAFT' : 'PENDING';
      await updateCourseApi(id!, { status: next });
      await loadCourse();
      showToast(next === 'DRAFT' ? 'Submission withdrawn' : 'Course submitted for approval', 'success');
    } catch (error: any) { showToast(error?.response?.data?.message || 'Failed to update course', 'error'); }
    finally { setIsSaving(false); }
  };
  const addModuleToCourse = async () => {
    if (!newModuleTitle.trim() || isSaving) return;
    setIsSaving(true);
    try { await createModuleApi({courseId:id!,title:newModuleTitle.trim()});setNewModuleTitle('');await loadCourse();showToast('Module created','success'); }
    catch (error:any) { showToast(error?.response?.data?.message || 'Failed to create module','error'); }
    finally { setIsSaving(false); }
  };

  // ✅ FIX: Real upload API — video ya PDF file upload + video record create
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (uploadType === 'video' && !file.type.startsWith('video/')) {
      showToast('Please select a valid video file (MP4/WebM)', 'error');
      return;
    }
    if(file.size>500*1024*1024){showToast('Maximum video size is 500 MB','error');return;}
    setUploadUrl('');
    setSelectedFile(file);
  };

  const removeFile = () => {
    setSelectedFile(null);
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // ✅ FIX: Real upload — video file upload karo phir video record banao
  const handleUploadContent = async () => {
    if(isUploading)return;
    if(!uploadTitle.trim() || !uploadModule){showToast('Enter a title and select a module','error');return;}
    if(uploadType==='video'&&!selectedFile&&!uploadUrl.trim()){showToast('Select a video or enter a direct URL','error');return;}
    if(uploadType==='text'&&!uploadContentText.trim()){showToast('Enter notes','error');return;}
    setIsUploading(true);setUploadProgress(0);
    try{
      let url=uploadUrl.trim();
      if(uploadType==='video'&&selectedFile){const result=await uploadVideoApi(selectedFile,p=>setUploadProgress(Math.min(p,95)));url=result.data?.url;if(!url)throw new Error('Video upload failed');}
      await createVideoApi({title:uploadTitle,videoUrl:uploadType==='video'?url:'text',courseId:id!,moduleId:uploadModule,contentType:uploadType,description:uploadType==='text'?uploadContentText:'',duration:seconds(uploadDuration)});
      setUploadProgress(100);showToast('Lesson saved successfully','success');setUploadTitle('');setUploadContentText('');setSelectedFile(null);setUploadUrl('');setUploadDuration('0');setActiveTab('content');await loadCourse();
    }catch(error:any){showToast(error?.response?.data?.message || error?.message || 'Failed to save lesson','error');}
    finally{setIsUploading(false);}
  };

  // ✅ FIX: Real delete video API
  const handleDeleteLesson = async () => {
    if (!deleteLesson) return;
    try {
      await deleteVideoApi(deleteLesson.lessonId);
      showToast('Lesson deleted', 'info');
      setDeleteLesson(null);
      await loadCourse();
    } catch {
      showToast('Failed to delete lesson', 'error');
    }
  };

  const openEditLessonModal = (moduleId: string, lesson: any) => {
    setEditingLesson({ moduleId, lesson });
    setEditLessonTitle(lesson.title);
    setEditLessonDuration(lesson.duration || '');
    setEditLessonContent(lesson.content || '');setEditLessonFile(null);setEditLessonUrl('');
  };

  // ✅ FIX: Real update video API
  const handleSaveLessonEdit = async () => {
    if (!editLessonTitle.trim() || !editingLesson || isSaving) return;
    setIsSaving(true);
    try {
      let url=editLessonUrl.trim();if(editLessonFile){const result=await uploadVideoApi(editLessonFile);url=result.data?.url;if(!url)throw new Error('Video upload failed');}
      await updateVideoApi(editingLesson.lesson.id, {title:editLessonTitle,duration:seconds(editLessonDuration),description:editLessonContent,...(url?{videoUrl:url}:{})});
      showToast('Lesson updated successfully!', 'success');
      setEditingLesson(null);
      await loadCourse();
    } catch(e:any) {
      showToast(e?.response?.data?.message || e?.message || 'Failed to update lesson', 'error');
    } finally {setIsSaving(false);}
  };
  // ─────────────────────────────────────────────────────────────────────────

  if (isLoading) return <Loader text="Loading course..." />;

  if (!course) {
    return (
      <div className="text-center py-20">
        <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500 font-medium">Course not found</p>
        <Button variant="secondary" className="mt-4" onClick={() => navigate('/teacher/my-courses')}>
          <ArrowLeft className="w-4 h-4" /> Go Back
        </Button>
      </div>
    );
  }

  const avgRating = course.reviews?.length > 0
    ? (course.reviews.reduce((s: number, r: any) => s + r.rating, 0) / course.reviews.length).toFixed(1)
    : course.rating?.toString() || '0.0';

  const editable=['draft','rejected'].includes(courseStatus(course));
  const items=videos.map((v:any)=>({moduleName:course.modules?.find((m:any)=>m.id===v.moduleId)?.title || 'Unassigned',moduleId:v.moduleId||'',lesson:{id:v.id||v._id,title:v.title,type:isTextLesson(v)?'text':'video',duration:String(v.duration||0),content:v.description,src:v.videoUrl}}));
  const allVideos=items.filter(v=>v.lesson.type==='video');const allNotes=items.filter(v=>v.lesson.type==='text');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/teacher/my-courses')}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{course.title}</h1>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs font-medium px-2 py-1 rounded bg-gray-100 text-gray-700">{course.category}</span>
              <span className="text-xs font-medium px-2 py-1 rounded bg-gray-100 text-gray-700 capitalize">{course.level}</span>
              <span className={`text-xs font-medium px-2 py-1 rounded ${course.isPublished ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                {courseStatus(course)}
              </span>
            </div>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="secondary" onClick={() => navigate(`/student/course/${course._id || course.id}`)}>
            <Eye className="w-4 h-4" /> View as Student
          </Button>
          <Button variant="outline" onClick={() => setShowEditModal(true)}>
            <Edit className="w-4 h-4" /> Edit
          </Button>
          {['draft','rejected','pending'].includes(courseStatus(course)) && <Button variant="outline" disabled={isSaving} onClick={handleTogglePublish}>
            {courseStatus(course) === 'pending' ? 'Withdraw Submission' : 'Submit for Approval'}
          </Button>}
          <Button onClick={() => navigate('/teacher/create-quiz')}>
            <Plus className="w-4 h-4" /> Add Quiz
          </Button>
        </div>
      </div>

      {course.rejectionReason && <p className="text-red-600 text-sm">Rejection reason: {course.rejectionReason}</p>}
      <Card><h3 className="font-bold mb-2">Curriculum modules</h3>
        <p className="text-sm text-gray-500 mb-3">Lesson outlines are plans, not uploaded learning content. Use the Upload tab to add actual content before submission.</p>
        {(course.modules || []).map((m:any)=><div key={m.id} className="border-b py-2"><div className="font-medium">{m.title}</div>{(Array.isArray(m.lessonOutline)?m.lessonOutline:[]).map((l:any,i:number)=><div key={i} className="text-xs text-gray-500">{l.title} · {l.type} · {l.duration}</div>)}</div>)}
        {['draft','rejected'].includes(courseStatus(course)) && <div className="flex gap-2 mt-3"><Input label="Module title" value={newModuleTitle} onChange={e=>setNewModuleTitle(e.target.value)}/><Button disabled={isSaving || !newModuleTitle.trim()} onClick={addModuleToCourse}>Add Module</Button></div>}
      </Card>
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Students', value: course.enrollments?.length ?? enrollmentCount(course), icon: <Users className="w-5 h-5" />, color: 'text-blue-600 bg-blue-50' },
          { label: 'Videos', value: videos.length, icon: <BookOpen className="w-5 h-5" />, color: 'text-purple-600 bg-purple-50' },
          { label: 'Rating', value: avgRating, icon: <Star className="w-5 h-5" />, color: 'text-amber-600 bg-amber-50' },
          { label: 'Quizzes', value: course.totalQuizzes || 0, icon: <Play className="w-5 h-5" />, color: 'text-emerald-600 bg-emerald-50' },
        ].map((s, i) => (
          <Card key={i} className="p-5">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${s.color}`}>{s.icon}</div>
            <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            <p className="text-sm text-gray-500">{s.label}</p>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 overflow-x-auto">
        {(['overview', 'content', 'upload', 'students', 'analytics'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap capitalize ${activeTab === tab ? 'border-black text-black' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            {tab === 'upload' ? '⬆ Upload Content' : tab}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <h3 className="font-bold text-gray-900 mb-3">About This Course</h3>
              <p className="text-gray-600 leading-relaxed text-sm">{course.description}</p>
            </Card>
            <Card>
              <h3 className="font-bold text-gray-900 mb-4">Course Details</h3>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Category', value: course.category },
                  { label: 'Level', value: course.level },
                  { label: 'Price', value: course.price ? `₹${course.price}` : 'Free' },
                  { label: 'Total Videos', value: videos.length },
                ].map((d, i) => (
                  <div key={i} className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">{d.label}</p>
                    <p className="font-medium text-gray-900 capitalize">{d.value}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
          <div>
            <Card>
              <h3 className="font-bold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <Button variant="outline" fullWidth className="justify-start" onClick={() => setActiveTab('upload')}>
                  <Upload className="w-4 h-4" /> Upload New Content
                </Button>
                <Button variant="outline" fullWidth className="justify-start" onClick={() => setActiveTab('content')}>
                  <Eye className="w-4 h-4" /> Manage Content
                </Button>
                <Button variant="outline" fullWidth className="justify-start" onClick={() => navigate('/teacher/grade-assignments')}>
                  <CheckCircle className="w-4 h-4" /> Grade Assignments
                </Button>
                <Button variant="outline" fullWidth className="justify-start" onClick={() => setActiveTab('analytics')}>
                  <BarChart className="w-4 h-4" /> View Analytics
                </Button>
                <Button variant="outline" fullWidth className="justify-start" onClick={() => setShowEditModal(true)}>
                  <Settings className="w-4 h-4" /> Course Settings
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* CONTENT LIST TAB */}
      {activeTab === 'content' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border-t-4 border-t-blue-500">
              <div className="flex items-center gap-2 mb-4">
                <Video className="w-5 h-5 text-blue-500" />
                <h3 className="font-bold text-lg">Video Lectures</h3>
              </div>
              <div className="space-y-3">
                {allVideos.length > 0 ? allVideos.map((item: any, idx: number) => (
                  <div key={idx} className="p-3 bg-gray-50 rounded-lg flex items-center justify-between group">
                    <div>
                      <p className="font-medium text-sm text-gray-900">{item.lesson.title}</p>
                      <p className="text-xs text-gray-500">{item.moduleName} · {item.lesson.duration} sec</p>
                    </div>
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button title="Preview video" onClick={()=>setPreviewVideo(item.lesson)} className="p-1.5 border rounded"><Play className="w-4 h-4"/></button>
                      <button disabled={!editable} onClick={() => openEditLessonModal(item.moduleId, item.lesson)} className="p-1.5 text-gray-400 hover:text-blue-600 bg-white rounded shadow-sm border">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button disabled={!editable} onClick={() => setDeleteLesson({ moduleId: item.moduleId, lessonId: item.lesson.id })} className="p-1.5 text-gray-400 hover:text-red-600 bg-white rounded shadow-sm border">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-8">
                    <p className="text-sm text-gray-500 mb-3">No videos uploaded yet.</p>
                    <Button size="sm" variant="outline" onClick={() => setActiveTab('upload')}>
                      <Upload className="w-4 h-4" /> Upload Video
                    </Button>
                  </div>
                )}
              </div>
            </Card>

            <Card className="border-t-4 border-t-green-500">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-5 h-5 text-green-500" />
                <h3 className="font-bold text-lg">Class Notes</h3>
              </div>
              {allNotes.map(item=><div key={item.lesson.id} className="p-3 mb-2 border rounded"><p className="font-medium">{item.lesson.title}</p><p className="text-xs text-gray-500">{item.moduleName}</p><p className="text-sm whitespace-pre-wrap">{item.lesson.content}</p><div className="flex gap-2 mt-2"><Button size="sm" disabled={!editable} onClick={()=>openEditLessonModal(item.moduleId,item.lesson)}>Edit</Button><Button size="sm" disabled={!editable} onClick={()=>setDeleteLesson({moduleId:item.moduleId,lessonId:item.lesson.id})}>Delete</Button></div></div>)}
              <div className="text-center py-8">
                {!allNotes.length&&<p className="text-sm text-gray-500 mb-3">No notes uploaded yet.</p>}
                <Button size="sm" variant="outline" onClick={() => { setUploadType('text'); setActiveTab('upload'); }}>
                  <FileText className="w-4 h-4" /> Upload Notes
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* UPLOAD CONTENT TAB */}
      {activeTab === 'upload' && (
        <Card className="max-w-3xl mx-auto shadow-lg border border-gray-200">
          <div className="mb-6 border-b border-gray-100 pb-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <UploadCloud className="w-6 h-6 text-blue-600" /> Upload New Content
            </h2>
          </div>
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Content Type</label>
              <div className="flex gap-4">
                <label className={`flex-1 flex items-center justify-center gap-2 p-3 border-2 rounded-lg cursor-pointer transition-colors ${uploadType === 'video' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200'}`}>
                  <input type="radio" checked={uploadType === 'video'} onChange={() => { setUploadType('video'); setSelectedFile(null); }} className="hidden" />
                  <Video className="w-5 h-5" /> Video Lecture
                </label>
                <label className={`flex-1 flex items-center justify-center gap-2 p-3 border-2 rounded-lg cursor-pointer transition-colors ${uploadType === 'text' ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-200'}`}>
                  <input type="radio" checked={uploadType === 'text'} onChange={() => { setUploadType('text'); setSelectedFile(null); }} className="hidden" />
                  <FileText className="w-5 h-5" /> Class Notes
                </label>
              </div>
            </div>

            {!editable&&<p className="text-sm text-amber-700">Withdraw the course or restore it to Draft before editing content.</p>}
            <Input label="Content Title *" placeholder="e.g. React Hooks Explained" value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)} />
            <label className="block text-sm font-medium">Module<select className="block w-full border rounded p-2" value={uploadModule} onChange={e=>setUploadModule(e.target.value)}><option value="">Select module</option>{(course.modules||[]).map((m:any)=><option key={m.id} value={m.id}>{m.title}</option>)}</select></label>
            <Input label="Duration (seconds or MM:SS)" value={uploadDuration} onChange={e=>setUploadDuration(e.target.value)}/>

            {uploadType === 'video' ? (
              <div>
                <Input label="Or direct HTTPS MP4/WebM URL" value={uploadUrl} onChange={e=>{setUploadUrl(e.target.value);setSelectedFile(null);}}/>
                <input type="file" accept="video/mp4,video/webm" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                {!selectedFile ? (
                  <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-gray-300 hover:border-blue-500 rounded-lg p-10 text-center bg-gray-50 cursor-pointer transition-colors">
                    <UploadCloud className="w-10 h-10 text-blue-400 mx-auto mb-3" />
                    <p className="text-sm font-medium text-gray-700">Click to browse video files</p>
                    <p className="text-xs text-gray-500 mt-1">Supports MP4, WebM (Max 500MB)</p>
                  </div>
                ) : (
                  <div className="border border-gray-200 rounded-lg p-4 bg-white">
                    <div className="flex justify-between items-center mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                          <Video className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-semibold text-sm text-gray-900 truncate max-w-[200px]">{selectedFile.name}</p>
                          <p className="text-xs text-gray-500">{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                        </div>
                      </div>
                      <button onClick={removeFile} className="text-gray-400 hover:text-red-500">
                        <XCircle className="w-5 h-5" />
                      </button>
                    </div>
                    <p className="text-xs font-medium text-green-600 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" /> Ready to upload
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <textarea className="w-full px-4 py-3 border rounded-lg min-h-[150px]" placeholder="Type your notes here..." value={uploadContentText} onChange={e=>setUploadContentText(e.target.value)}/>
            )}

            {/* Upload Progress */}
            {isUploading && uploadProgress > 0 && (
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Uploading...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                </div>
              </div>
            )}

            <Button fullWidth onClick={handleUploadContent} isLoading={isUploading} disabled={isUploading||!editable}>Save Lesson</Button>
          </div>
        </Card>
      )}

      {/* STUDENTS TAB */}
      {activeTab === 'students' && (
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-900">Enrolled Students ({students.length})</h3>
          {students.length === 0 ? (
            <Card className="text-center py-12">
              <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">No students enrolled yet</p>
            </Card>
          ) : (
            <Card padding="none">
              <div className="divide-y divide-gray-100">
                {students.map((s: any) => (
                  <div key={s._id || s.id} className="px-6 py-4 flex items-center gap-3">
                    <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-white text-xs font-bold">
                      {(s.name || 'S').charAt(0)}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{s.name || 'Unknown'}</p>
                      <p className="text-xs text-gray-500">{s.email || ''}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ANALYTICS TAB */}
      {activeTab === 'analytics' && (
        <Card className="text-center py-12">
          <BarChart className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Analytics coming soon</p>
        </Card>
      )}

      {/* Edit Course Modal */}
      <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Edit Course" size="lg">
        <div className="space-y-4">
          <Input label="Course Title" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
            <textarea className="input-field min-h-[120px]" value={editDesc} onChange={(e) => setEditDesc(e.target.value)} />
          </div>
          <Input label="Price (₹)" type="number" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} />
          <Input label="Duration" placeholder="e.g., 24 hours" value={editDuration} onChange={(e) => setEditDuration(e.target.value)} />
          {course.thumbnail&&<img src={mediaUrl(course.thumbnail)} alt="Current thumbnail" className="h-24 rounded object-cover"/>}
          <label className="block text-sm">Replace thumbnail<input type="file" accept="image/jpeg,image/png,image/webp" className="block" onChange={e=>setEditThumbnail(e.target.files?.[0]||null)}/></label>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Level</label>
            <select className="input-field" value={editLevel} onChange={(e) => setEditLevel(e.target.value)}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <Button onClick={handleSaveEdit} disabled={!editable||isSaving} className="flex-1" isLoading={isSaving}>Save Changes</Button>
            <Button variant="secondary" onClick={() => setShowEditModal(false)}>Cancel</Button>
          </div>
        </div>
      </Modal>

      {/* Edit Lesson Modal */}
      <Modal isOpen={!!editingLesson} onClose={() => setEditingLesson(null)} title="Edit Content" size="md">
        <div className="space-y-4">
          <Input label="Title" value={editLessonTitle} onChange={(e) => setEditLessonTitle(e.target.value)} />
          <Input label="Duration (e.g. 15:00)" value={editLessonDuration} onChange={(e) => setEditLessonDuration(e.target.value)} />
          {editingLesson?.lesson.type === 'video' && <div className="space-y-2"><label className="block text-sm">Replace video<input type="file" accept="video/mp4,video/webm" className="block" onChange={e=>{setEditLessonFile(e.target.files?.[0]||null);setEditLessonUrl('');}}/></label><Input label="Or replacement HTTPS video URL" value={editLessonUrl} onChange={e=>{setEditLessonUrl(e.target.value);setEditLessonFile(null);}}/></div>}
          {editingLesson?.lesson.type === 'text' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Notes Content</label>
              <textarea className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm min-h-[150px]" value={editLessonContent} onChange={(e) => setEditLessonContent(e.target.value)} />
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <Button onClick={handleSaveLessonEdit} disabled={isSaving||!editable} className="flex-1">Save Changes</Button>
            <Button variant="secondary" onClick={() => setEditingLesson(null)}>Cancel</Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={!!previewVideo} onClose={()=>setPreviewVideo(null)} title="Video preview" size="lg">{previewVideo&&<VideoPlayer key={previewVideo.id} lessonId={previewVideo.id} title={previewVideo.title}/>}</Modal>
      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteLesson}
        onClose={() => setDeleteLesson(null)}
        onConfirm={handleDeleteLesson}
        title="Delete Content?"
        message="Are you sure you want to permanently delete this content? This action cannot be undone."
        confirmText="Yes, Delete"
        type="danger"
      />
    </div>
  );
};

export default CourseDetail;