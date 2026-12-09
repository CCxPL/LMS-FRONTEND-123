export const courseStatus = (c: any): string => String(c.status || (c.isPublished && c.isApproved ? 'published' : c.rejectionReason ? 'rejected' : c.isApproved ? 'archived' : 'draft')).toLowerCase();
export const enrollmentCount = (c: any): number => c._count?.enrollments ?? c.enrollments?.length ?? c.enrolledStudents?.length ?? 0;
