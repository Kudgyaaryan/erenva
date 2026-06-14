/**
 * hooks/useFetch.js
 * Generic data-fetching hook with loading/error states.
 * Components stay clean — no try/catch everywhere.
 */

import { useState, useEffect, useRef } from "react";

/**
 * @param {Function} fetchFn - Async function that returns data
 * @param {Array}    deps    - Dependencies that trigger a refetch
 */
export function useFetch(fetchFn, deps = []) {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    setLoading(true);
    setError(null);

    fetchFn()
      .then((result) => {
        if (isMounted.current) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted.current) {
          setError(err.message || "Something went wrong");
          setLoading(false);
        }
      });

    return () => {
      isMounted.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error };
}
