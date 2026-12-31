import { ReturnProductService } from "@/services/productReturn.service";
import type { getReturnProduct, ReturnRecord } from "@/types/productReturn";
import type { AxiosError } from "axios";
import { useCallback, useState } from "react";

export default function useProductReturn(){
    const [returnProducts, setReturnProducts] = useState<getReturnProduct[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);

    const handleError = useCallback((err: unknown, message: string) =>{
        const axiosError = err as AxiosError<{message?: string}>;
        setError(axiosError.response?.data?.message || message);
    }, []);

    const getAllReturnProducts = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await ReturnProductService.getAll();
            setReturnProducts(response.data || []);
        }catch(err){
            handleError(err, "Failed to fetch return products");
        }finally{
            setIsLoading(false);
        }
    }, [handleError])

    const saveProductReturn = useCallback(async (data: ReturnRecord) => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await ReturnProductService.saveProductReturn(data);
            if (!response.success) {
                throw new Error(response.message || "Failed to return product");
            }
            return response.data;
        } catch (err) {
            handleError(err, "Failed to return product");
            throw err;
        } finally {
            setIsLoading(false);
        }
    }, [handleError])
    return {returnProducts,error, isLoading, saveProductReturn, getAllReturnProducts};
}