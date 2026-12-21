import { useCallback, useEffect, useRef } from 'react';
import {
  getMessaging,
  onMessage,
  onNotificationOpenedApp,
  getInitialNotification,
} from '@react-native-firebase/messaging';
import { sendataToWebView } from '../utils/helper';
import CONSTANTS from '../constants';

const useNotificationHandler = (webViewRef: any) => {
  const lastNotificationRef = useRef<any>(null);

  const getLastNotification = useCallback(() => {
    return lastNotificationRef.current?.notification;
  }, []);

  useEffect(() => {
    const messaging = getMessaging();

    const forwardNotification = (
      remoteMessage: any,
      notificationType: string,
    ) => {
      if (!remoteMessage) return;

      const payload = {
        id: CONSTANTS.GET_USER_INTENT,
        notification: {
          context: notificationType,
          ...remoteMessage.notification,
          data: remoteMessage.data ?? {},
          timestamp: Math.floor(Date.now() / 1000),
        },
      };

      lastNotificationRef.current = payload;
      sendataToWebView(webViewRef, payload);
    };

    let unsubscribeForeground: (() => void) | undefined;
    let unsubscribeOpened: (() => void) | undefined;

    try {
      // 1. App is in foreground (fires immediately on delivery)
      unsubscribeForeground = onMessage(messaging, async remoteMessage => {
        forwardNotification(remoteMessage, CONSTANTS.FOREGROUND_NOTIFICATION);
      });

      // 2. App is in background and user taps notification
      unsubscribeOpened = onNotificationOpenedApp(messaging, remoteMessage => {
        forwardNotification(remoteMessage, CONSTANTS.BACKGROUND_NOTIFICATION);
      });

      // 3. App was killed and user taps notification
      getInitialNotification(messaging).then(remoteMessage => {
        if (remoteMessage) {
          forwardNotification(remoteMessage, CONSTANTS.INITIAL_NOTIFICATION);
        }
      });
    } catch (e) {
      console.log('LOG_handleNotificationHandler Error', e);
    }

    return () => {
      unsubscribeForeground?.();
      unsubscribeOpened?.();
    };
  }, [webViewRef]);

  return { getLastNotification };
};

export default useNotificationHandler;