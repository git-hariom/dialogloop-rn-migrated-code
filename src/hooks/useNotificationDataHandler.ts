
import { useCallback, useEffect, useRef } from 'react';
import {
    getMessaging,
    onMessage,
} from '@react-native-firebase/messaging';
import { sendataToWebView } from '../utils/helper';
import CONSTANTS from '../constants';

const useNotificationHandler = (webViewRef) => {
    const lastNotificationRef = useRef<any>(null);

    const getLastNotification = useCallback(() => {
        return lastNotificationRef.current;
    }, []);

    useEffect(() => {
        console.log("LOG_useNotificationHandler");

        const forwardNotification = (
            remoteMessage: any,
            notificationType: string,
        ) => {
            if (!remoteMessage) return;

            const payload = {
                type: CONSTANTS?.NOTIFICATION_DATA,
                context: notificationType,
                notification: remoteMessage.notification ?? null,
                data: remoteMessage.data ?? {},
                timestamp: Math.floor(Date.now() / 1000),
            };

            lastNotificationRef.current = payload;

            console.log('LOG_Forwarding notification:', payload);

            sendataToWebView(webViewRef, payload);
        };

        try {
            // 1. App is in foreground
            const unsubscribeForeground = getMessaging().onMessage(
                async remoteMessage => {
                    console.log('LOG_Foreground notification received', remoteMessage);
                    forwardNotification(
                        remoteMessage,
                        CONSTANTS.FOREGROUND_NOTIFICATION,
                    );
                },
            );

            // 2. App is in background and user taps notification
            const unsubscribeOpened = getMessaging().onNotificationOpenedApp(
                remoteMessage => {
                    console.log('LOG_Background notification received', remoteMessage);
                    forwardNotification(
                        remoteMessage,
                        CONSTANTS.BACKGROUND_NOTIFICATION,
                    );
                },
            );

            // 3. App was killed and user taps notification
            getMessaging()
                .getInitialNotification()
                .then(remoteMessage => {
                    if (remoteMessage) {
                        console.log('LOG_Silent notification received', remoteMessage);
                        forwardNotification(
                        remoteMessage,
                        CONSTANTS.INITIAL_NOTIFICATION,
                    );
                    }
                });
        } catch (e) {
            console.log("LOG_handleNotificationHandler Error", e);
        }

        return () => {
            unsubscribeOpened();
            unsubscribeOpened();
        };
    }, [webViewRef]);

    return { getLastNotification };
};

export default useNotificationHandler;
