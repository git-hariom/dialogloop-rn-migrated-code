
import { useCallback, useEffect, useRef, useState } from 'react';
import { useWindowDimensions } from 'react-native';

import DeviceInfo from 'react-native-device-info';
import { getLocales } from 'react-native-localize';
import useGetPermissionState from './useGetPermissionState';
import useGetFCMToken from './useGetFCMToken';

// Module level variables to store the last deep link and its timestamp
// these variables will persist across re-renders of the component using this hook
// do not use refs, since we want to persist the values even if the component unmounts and remounts, or if any new component re-uses this hook
let launchedAt: number | null = Math.floor(Date.now() / 1000);

function stripNulls<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .map((item) => stripNulls(item))
      .filter((item) => item !== null && item !== undefined) as unknown as T;
  }

  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .map(([key, val]) => [key, stripNulls(val)])
        .filter(([, val]) => val !== null && val !== undefined)
    ) as T;
  }

  return value;
}

function useDeviceInfo() {
  const [deviceInfo, setDeviceInfo] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const { refreshPermissionState } = useGetPermissionState();
  const { refreshTokens } = useGetFCMToken();
  const { width, height, scale, fontScale } = useWindowDimensions();

  // Prevent overlapping device-info refreshes.
  const refreshPromiseRef = useRef<Promise<any> | null>(null);

  const refreshDeviceInfo = useCallback(async () => {
    if (refreshPromiseRef.current) {
      return refreshPromiseRef.current;
    }

    const refreshPromise = (async () => {
      setLoading(true);

      try {
        const powerState = await DeviceInfo.getPowerState();
        const permissionStates = await refreshPermissionState();
        const token = await refreshTokens();
        
        const info = stripNulls({
          launchedAt: launchedAt,
          nativeId: await DeviceInfo.getUniqueId(),
          fcmToken: token?.fcmToken ?? null,
          locales: getLocales(),
          app: {
            bundleId: DeviceInfo.getBundleId(),
            version: await DeviceInfo.getVersion(),
            buildNumber: DeviceInfo.getBuildNumber(),
          },
          device: {
            hardwareId: DeviceInfo.getDeviceId(),
            model: DeviceInfo.getModel(),
            manufacturer: await DeviceInfo.getManufacturer(),
            type: DeviceInfo.getDeviceType(),
            isEmulator: await DeviceInfo.isEmulator(),
            batteryState: powerState.batteryState,
            batteryLevel: Math.round((powerState.batteryLevel ?? 0) * 100),
            batteryLowPowerMode: powerState.lowPowerMode,
            screen: {
              width, height, scale, fontScale,
              hasNotch: DeviceInfo.hasNotch(),
              isLandscape: await DeviceInfo.isLandscape(),
            },
          },
          os: {
            name: DeviceInfo.getSystemName(),
            version: DeviceInfo.getSystemVersion(),
          },
          capabilities: {
            isDeviceSecured: await DeviceInfo.isPinOrFingerprintSet(),
            isLocationEnabled: await DeviceInfo.isLocationEnabled(),
          },
          permissions: {
            camera: permissionStates?.camera ?? null,
            notification: permissionStates?.notification ?? null,
          },
        });

        setDeviceInfo(info);

        return info;
      } catch (error) {
        console.error('Failed to refresh device info:', error);
        return null;
      } finally {
        setLoading(false);
      }
    })();

    refreshPromiseRef.current = refreshPromise;

    try {
      return await refreshPromise;
    } finally {
      if (refreshPromiseRef.current === refreshPromise) {
        refreshPromiseRef.current = null;
      }
    }
  }, [refreshPermissionState, refreshTokens]);

  useEffect(() => {
    refreshDeviceInfo();
  }, [refreshDeviceInfo]);

  return {
    deviceInfo,
    refreshDeviceInfo,
    loading,
  };
}

export default useDeviceInfo;
