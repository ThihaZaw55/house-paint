import type { getReturnProduct, searchReturnProduct } from "@/types/returnProduct";
import type { ApiResponse } from "./apiResponse";
import api from "./api";

export const ReturnProductService = {
    search: async (data: searchReturnProduct): Promise<ApiResponse<getReturnProduct[]>> => {
        const response = await api.get<ApiResponse<getReturnProduct[]>>("/returnproduct/search",{params: data});
        return response.data;
    }

}