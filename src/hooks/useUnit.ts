import { useCallback, useEffect, useState } from "react";
import type { Unit } from "../types/unit";
import { UnitService } from "../services/unit.service";
import type { AxiosError } from "axios";

export function useUnits() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchUnits = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await UnitService.getUnits();
      setUnits(response.data || []);
    } catch (err) {
      const axiosError = err as AxiosError<{ message?: string }>;
      setError(axiosError.response?.data?.message || "Failed to fetch units");
    } finally {
      setLoading(false);
    }
  },[]);

  useEffect(() => {
    fetchUnits();
  }, [fetchUnits]);

  const saveUnit = useCallback(async (id: number | null, data: { unitName: string }) => {
    try {
      setError(null);
      let res;
      if (id !== null) {
       res = await UnitService.updateUnit(id, data);
      } else {
        res =await UnitService.createUnit(data);
      }
      setMessage(res.message);
      await fetchUnits();
      return true;
    } catch (err) {
      const axiosError = err as AxiosError<{ message?: string }>;
      setError(axiosError.response?.data?.message || "Failed to save unit");
      return false;
    }
  },[]);

  const deleteUnit = async (id: number) => {
    try {
      let res = null;
      setError(null);
      res = await UnitService.deleteUnit(id);
      setMessage(res.message);
      await fetchUnits();
      return true;
    } catch (err) {
      const axiosError = err as AxiosError<{ message?: string }>;
      setError(axiosError.response?.data?.message || "Failed to delete unit");
      return false;
    }
  };

  return {
    units,
    loading,
    message,
    setMessage,
    error,
    setError,
    fetchUnits,
    saveUnit,
    deleteUnit,
  };
}