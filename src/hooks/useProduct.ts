import { useCallback, useEffect, useState } from "react";
import { ProductService } from "../services/product.service";
import type { CreateProduct, GetProduct, Product } from "../types/product";
import type { AxiosError } from "axios";

export default function useProduct(){
    const [products, setProducts] = useState<Product[]>([]);
    const [product, setProduct] = useState<GetProduct | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [message, setMessage] = useState<string | null>(null);

    const handleError = useCallback((err: unknown, message: string) => {
        const axiosError = err as AxiosError<{ message?: string}>;
        setError(axiosError.response?.data?.message || message);
    }, []);

    const fetchProducts = useCallback(async () => {
        try{
            setError(null);
            setIsLoading(true);
            const response = await ProductService.getAll();
            setProducts(response.data || []);
        }catch(err){
            handleError(err, "Failed to fetch products");
        }finally {
            setIsLoading(false);
        }
    }, [handleError]);

    const fetchProductById = useCallback(async (productId: number) => {
        try{
            setError(null);
            setIsLoading(true);
            const response = await ProductService.getById(productId);
            // Some API endpoints return { data: product }, while others return
            // the product object directly.
            const productData = response?.data ?? response;
            setProduct(productData as GetProduct);
        }catch(err){
            handleError(err, "Failed to fetch product");
        }finally {
            setIsLoading(false);
        }
    }, [handleError]);

    const searchProductsByName = useCallback(async (productName: string ) => {
        try{
            setError(null);
            setIsLoading(true);
            const response = await ProductService.searchByProductName(productName);
            setProducts(response.data || []);
        }catch(err){
            handleError(err, "Failed to search products");
        }finally {
            setIsLoading(false);
        }
    }, [handleError]);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    const saveProduct = async (data: CreateProduct, imageFile?: File | null) => {
        try{
            setError(null);
            setMessage(null);
            setIsLoading(true);
            const response = await ProductService.create(data, imageFile);
            setMessage(response.message);
            await fetchProducts();
            return true;
        }catch(err){
            handleError(err, "Failed to save product");
            return false;
        }finally{
            setIsLoading(false);
        }
    }

    const updateProduct = async (productId: number, data: CreateProduct, imageFile?: File | null) => {
        try{
            const response = await ProductService.update(productId, data, imageFile)
            setMessage(response.message)
            await fetchProducts();
            return true;
        }catch(err){
            handleError(err, "Failed to update product");
            return false;
        }
    }

    const deleteProduct = async (productId: number) => {
        try{
            setError(null);
            setMessage(null);
            setIsLoading(true);
            const response = await ProductService.delete(productId);
            if(response && response.message){
                setMessage(response.message);
            }
            setMessage(response.message);
            await fetchProducts();
            return true;
        }catch(err){
            handleError(err, "Failed to delete product");
            return false;
        }finally{
            setIsLoading(false);
        }
    }

    return {
        products,
        product,
        isLoading,
        error,
        setError,
        message,
        setMessage,
        fetchProducts,
        fetchProductById,
        searchProductsByName,
        saveProduct,
        updateProduct,
        deleteProduct
    }
}