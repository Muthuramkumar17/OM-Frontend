/**
 * @file useApi.js
 * @description Loads data through an api.js function with loading, error, and reload.
 */
import { useCallback, useEffect, useRef, useState } from "react";

/** Runs an api function whenever dependencies change. */
export const useApi = (fetcher, deps = []) => {
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const requestId = useRef(0);
  const controllerRef = useRef(null);
  const hasLoadedRef = useRef(false);

  const reload = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    const currentRequestId = ++requestId.current;
    if (!hasLoadedRef.current) {
      setIsLoading(true);
    }
    setError(null);
    try {
      const result = await fetcher({ signal: controller.signal });
      if (currentRequestId === requestId.current) {
        hasLoadedRef.current = true;
        setData(result?.data ?? result ?? null);
        setMeta(result?.meta ?? null);
      }
    } catch (err) {
      if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
        return;
      }
      if (currentRequestId === requestId.current) setError(err);
    } finally {
      if (currentRequestId === requestId.current) setIsLoading(false);
    }
  }, deps);

  useEffect(() => {
    reload();
    return () => {
      requestId.current += 1;
      controllerRef.current?.abort();
    };
  }, [reload]);

  return { data, meta, isLoading, error, reload, setData };
};

export default useApi;
