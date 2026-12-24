import type { getReturnProduct, requestReturnProduct, searchReturnProduct } from "@/types/productReturn";
import type { ApiResponse } from "./apiResponse";
import api from "./api";

export const ReturnProductService = {
    search: async (data: searchReturnProduct): Promise<ApiResponse<getReturnProduct[]>> => {
        const response = await api.get<ApiResponse<getReturnProduct[]>>("/returnproduct/search",{params: data});
        return response.data;
    },

    getAll: async (): Promise<ApiResponse<getReturnProduct[]>> => {
        const response = await api.get<ApiResponse<getReturnProduct[]>>("/returnproduct");
        return response.data;
    },

    saveProductReturn: async (data: requestReturnProduct): Promise<ApiResponse<getReturnProduct[]>> => {
        const response = await api.post<ApiResponse<getReturnProduct[]>>("/returnproduct", {data});
        return response.data;
    }

}