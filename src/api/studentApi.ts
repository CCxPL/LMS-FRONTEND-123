import axiosInstance from "./axiosInstance";

export const getBrowseCoursesApi = async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
}) => {
    const res = await axiosInstance.get("/student/courses", { params });
    return res.data;
};

export const enrollInCourseApi = async (courseId: string) => {
    const res = await axiosInstance.post(`/student/enroll/${courseId}`);
    return res.data;
};

export const getMyEnrolledCoursesApi = async (params?: {
    page?: number;
    limit?: number;
}) => {
    const res = await axiosInstance.get("/student/my-courses", { params });
    return res.data;
};

// ✅ FIX: student route se progress — studentController.getCourseProgress
export const getCourseProgressApi = async (courseId: string) => {
    const res = await axiosInstance.get(`/student/progress/${courseId}`);
    return res.data;
};

export const markLectureCompleteApi = async (data: {
    videoId: string;
    courseId: string;
}) => {
    const res = await axiosInstance.post("/student/mark-complete", data);
    return res.data;
};

export const submitQuizAttemptApi = async (data: {
    quizId: string;
    answers: object[];
}) => {
    const res = await axiosInstance.post("/student/quiz/attempt", data);
    return res.data;
};

// ✅ correct URL — courseController.addReview
export const addCourseReviewApi = async (data: {
    courseId: string;
    rating: number;
    comment?: string;
}) => {
    const res = await axiosInstance.post("/courses/review", data);
    return res.data;
};

export const getStudentProfileApi = async () => {
    const res = await axiosInstance.get("/student/profile");
    return res.data;
};

export const getMyReviewsApi = async () => {
    const res = await axiosInstance.get("/student/my-reviews");
    return res.data;
};
export const getProgressSummaryApi = async () => (await axiosInstance.get('/student/progress-summary')).data;
export const saveLessonPositionApi = async (courseId:string,videoId:string,positionSeconds:number) => (await axiosInstance.patch('/student/lesson-position',{courseId,videoId,positionSeconds})).data;
export const getAllMyCoursesApi = async () => {
  const courses:any[]=[];let page=1;
  while(true){const result=await getMyEnrolledCoursesApi({page,limit:100});const data=result.data;courses.push(...(data.courses||[]));if(page>=data.pagination.pages)break;page++;}
  return courses;
};
