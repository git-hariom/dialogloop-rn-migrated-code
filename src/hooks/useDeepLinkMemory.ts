
import { useCallback } from 'react';

// Module level variables to store the last deep link and its timestamp
// these variables will persist across re-renders of the component using this hook
// do not use refs, since we want to persist the values even if the component unmounts and remounts, or if any new component re-uses this hook
let lastDeepLink: string | null = null;
let timestamp: number | null = null;

const useDeepLinkMemory = () => {
  const saveDeepLink = useCallback((url: string) => {
    lastDeepLink = url;
    timestamp = Math.floor(Date.now() / 1000);
  }, []);

  const getDeepLink = useCallback(() => {
    return {
      ...(lastDeepLink && { url: lastDeepLink }),
      ...(timestamp && { timestamp }),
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
