import axiosInstance from "./axiosInstance";

export const getSuperAdminUsersApi = async (params?: {
    role?: string;
    search?: string;
    page?: number;
    limit?: number;
}) => {
    const res = await axiosInstance.get("/superadmin/users", { params });
    return res.data;
};

export const changeUserRoleApi = async (id: string, role: string) => {
    const res = await axiosInstance.patch(`/superadmin/user/role/${id}`, { role });
    return res.data;
};

export const toggleUserStatusApi = async (id: string, isActive?: boolean) => {
    const res = await axiosInstance.patch(`/superadmin/user/toggle/${id}`, typeof isActive === "boolean" ? { isActive } : {});
    return res.data;
};

export const removeUserApi = async (id: string) => {
    const res = await axiosInstance.delete(`/superadmin/user/${id}`);
    return res.data;
};

export const createAdminApi = async (data: {
    name: string;
    email: string;
    password: string;
    permissions?: string[];
}) => {
    const res = await axiosInstance.post("/superadmin/create-admin", data);
    return res.data;
};

export const updateAdminApi = async (id: string, data: {
    name?: string;
    email?: string;
    password?: string;
    permissions?: string[];
}) => {
    const res = await axiosInstance.put(`/users/${id}`, data);
    return res.data;
};


export const getPlatformStatsApi = async () => {
    const res = await axiosInstance.get("/superadmin/platform-stats");
    return res.data;
};

export const getRevenueApi = async () => {
    const res = await axiosInstance.get("/superadmin/revenue");
    return res.data;
};
export const getAllAdminsApi = async () => (await axiosInstance.get("/superadmin/admins")).data;
