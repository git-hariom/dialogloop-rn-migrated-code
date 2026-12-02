
import { useCallback } from 'react';

let lastDeepLink: string | null = null;

const useDeepLinkMemory = () => {
  const saveDeepLink = useCallback((url: string) => {
    lastDeepLink = url;
  }, []);

  const getDeepLink = useCallback(() => {
    return lastDeepLink;
  }, []);

  const clearDeepLink = useCallback(() => {
    lastDeepLink = null;
  }, []);

  return {
    saveDeepLink,
    getDeepLink,
    clearDeepLink,
  };
};

export default useDeepLinkMemory;
