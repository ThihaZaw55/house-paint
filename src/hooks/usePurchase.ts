import { PurchaseService } from "@/services/purchase.service";
import type { CreatePurchase, Purchase, PurchaseItemTable, PurchaseSearch } from "@/types/purchase";
import type { AxiosError } from "axios";
import { useCallback, useEffect, useState } from "react";

export default function usePurchase() {
    const [purchases, setPurchases] = useState<Purchase[]>([]);
    const [searchResults, setSearchResults] = useState<PurchaseItemTable[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [message, setMessage] = useState<string | null>(null);

    const fetchPurchases = useCallback(async () => {
        setError(null);
        setIsLoading(true);
        try {
            const response = await PurchaseService.getAll();
            setPurchases(response.data || []);

        }catch (err) {
            console.log(err);
            const axiosError = err as AxiosError<{ message?: string }>;
            const errorMessage = axiosError.response?.data?.message || "Failed to fetch purchases";
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    },[])

    const fetchPurchaseById = useCallback(async (id: number) => {
        try {
            setError(null);
            const response = await PurchaseService.getById(id);
            return response.data;
        } catch (err) {
            const axiosError = err as AxiosError<{ message?: string }>;
            setError(axiosError.response?.data?.message || "Failed to fetch purchase details");
            return null;
        }
    }, []);

    useEffect(() => {
        fetchPurchases();
    }, [fetchPurchases]);

    const createPurchase = async (data: CreatePurchase) => {
        try{
            setError(null);
            setMessage(null);
            setIsLoading(true);
            const response = await PurchaseService.create(data);
            setMessage(response.message);
            await fetchPurchases();
            return true;
        }catch(err){
            const axiosError = err as AxiosError<{ message?: string }>;
            const errorMessage = axiosError.response?.data?.message || "Failed to create purchase";
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }

    const updatePurchase = async (id: number, data: CreatePurchase) => {
        try {
            setError(null);
            setMessage(null);
            setIsLoading(true);
            const response = await PurchaseService.update(id, data);
            setMessage(response.message);
            await fetchPurchases();
            return true;
        } catch (err) {
            const axiosError = err as AxiosError<{ message?: string }>;
            setError(axiosError.response?.data?.message || "Failed to update purchase");
            return false;
        } finally {
            setIsLoading(false);
        }
    }

    const deletePurchase = async (id: number) => {
        try {
            setError(null);
            setMessage(null);
            setIsLoading(true);
            const response = await PurchaseService.delete(id);
            setMessage(response.message);
            await fetchPurchases();
            return true;
        } catch (err) {
            const axiosError = err as AxiosError<{ message?: string }>;
            setError(axiosError.response?.data?.message || "Failed to delete purchase");
            return false;
        } finally {
            setIsLoading(false);
        }
    }

    const search = async (data: PurchaseSearch) => {
        try{
            setError(null);
            setMessage(null);
            setIsLoading(true);
            
            const response = await PurchaseService.search(data);
            const list = Array.isArray(response) ? response : (response?.data ?? []);
            console.log(list)
            setSearchResults(list);
            return list;
           
        }catch(err){
            const axiosError = err as AxiosError<{message?: string}>;
            const errorMessage = axiosError.response?.data?.message || "Failed to search purchase";
            setError(errorMessage);
        }finally{
            setIsLoading(false);
        }

    }
    return { purchases, fetchPurchases, fetchPurchaseById, createPurchase, updatePurchase, deletePurchase, search, searchResults, error, isLoading, message };
}