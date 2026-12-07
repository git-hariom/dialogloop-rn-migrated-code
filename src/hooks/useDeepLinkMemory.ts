
import { useCallback, useEffect } from 'react';

let lastDeepLink: string | null = null;
let timestamp: number | null = null;

const useDeepLinkMemory = () => {
  const saveDeepLink = useCallback((url: string) => {
    lastDeepLink = url;
    timestamp = Math.floor(Date.now() / 1000);
  }, []);

  const getDeepLink = useCallback(() => {
    return {
      url: lastDeepLink,
      timestamp: timestamp,
    };
  }, []);

  const clearDeepLink = useCallback(() => {
    lastDeepLink = null;
    timestamp = null;
  }, []);

  return {
    saveDeepLink,
    getDeepLink,
    clearDeepLink,
  };
};

export default useDeepLinkMemory;
