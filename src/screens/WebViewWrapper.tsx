import React, { useEffect, useRef, useState } from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import WebView from 'react-native-webview';
import type { WebView as WebViewType } from "react-native-webview";
import NetInfo from "@react-native-community/netinfo";
import { View, Text, AppState } from 'react-native';

import { AppStackParamList } from '../navigation/AppNavigator';
import CONSTANTS from '../constants';
import { injectedJS, openExternal, sendataToWebView } from '../utils/helper';
import QRScanner from '../components/QRScanner';

import useGetFirstLaunchURL from '../hooks/useGetFirstLaunchURL';
import useDeviceInfo from '../hooks/useDeviceInfo';
import useGetNotificationPermission from '../hooks/useGetNotificationPermission';
import useNotificationHandler from '../hooks/useNotificationDataHandler';
import useDeepLinkMemory from '../hooks/useDeepLinkMemory';
import fallbackView from '../components/FallbackView';

type Props = NativeStackScreenProps<AppStackParamList, 'app'>;

type WebViewWrapperProps = {
  webViewRef: React.RefObject<WebViewType | null>;
};

const WebViewWrapper: React.FC<WebViewWrapperProps> = ({ webViewRef }) => {
    const [showQRScanner, setShowQRScanner] = useState(false);
    const [langStrings, setLangStrings] = useState({});
    const [isInternet, setInternet] = useState(true);
    const [isWebviewloading, setIsWebViewLoading] = useState(true);
    const [firstLaunchURL, setFirstLaunchURL] = useState<string | null>(null);

    const hasLoadedOnce = useRef(false);
    const pendingNotificationSettingsRef = useRef(false);
    const appState = useRef(AppState.currentState);

    const { deviceInfo, refreshDeviceInfo } = useDeviceInfo();
    const { getNotificationPermission, openNotificationSettings } = useGetNotificationPermission();
    const { getLastNotification } = useNotificationHandler(webViewRef);
    const { getDeepLink } = useDeepLinkMemory();

    useEffect(() => {
        if (deviceInfo && firstLaunchURL === null) {
            setFirstLaunchURL(useGetFirstLaunchURL(deviceInfo));
        }
    }, [deviceInfo, firstLaunchURL]);

    useEffect(() => {
        const unsubscribe = NetInfo.addEventListener((state) => {
            if (!state.isConnected) {
                setInternet(false);
            } else {
                setInternet(true);
            }
        });

        return () => {
            unsubscribe();
        };
    }, []);

    useEffect(() => {
        const subscription = AppState.addEventListener('change', async (nextAppState) => {
            const prevAppState = appState.current;
            appState.current = nextAppState;

            await sendataToWebView(webViewRef, {
                id: CONSTANTS.NATIVEAPP_STATE_CHANGE,
                timestamp: Math.floor(Date.now() / 1000),
                prevAppState,
                nextAppState,
            });

            const isReturningToForeground =
                prevAppState.match(/inactive|background/) && nextAppState === 'active';

            if (isReturningToForeground && pendingNotificationSettingsRef.current) {
                pendingNotificationSettingsRef.current = false;

                const hasNotificationPermission = await getNotificationPermission();

                if (hasNotificationPermission) {
                    const currentDeviceInfo = await refreshDeviceInfo();

                    if (currentDeviceInfo?.fcmToken) {
                        await sendataToWebView(webViewRef, {
                            id: CONSTANTS.GET_DEVICE_INFO,
                            currentDeviceInfo,
                        });
                    }
                }
            }
        });

        return () => subscription.remove();
    }, []);

    const onBarcodeScanned = (barcodes: any[]) => {
        if (!barcodes || barcodes.length === 0) {
            return;
        }

        const barcode = barcodes[0];

        if (!barcode?.rawValue) {
            return;
        }

        const value = barcode.rawValue;

        const response = {
            id: 'QRCodeRes',
            url: value,
        };

        const script = `
            (function() {
                window.postMessage(
                    ${JSON.stringify(response)},
                    "*"
                );
            })();
            true;
        `;

        setShowQRScanner(false);

        setTimeout(() => {
            sendataToWebView(webViewRef, response);
        }, 500);
    };

    const handlePostMessage = async (event: any) => {
        let response: any;
        try {
            response = JSON.parse(event.nativeEvent.data);
        } catch {
            return "INVALID_EVENT_DATA";
        }

        if (response?.message?.id === CONSTANTS.GET_DEVICE_INFO) {
            const currentDeviceInfo = await refreshDeviceInfo();
            await sendataToWebView(webViewRef, { id: CONSTANTS.GET_DEVICE_INFO, currentDeviceInfo });
        }

        if (response.type === "OPEN_EXTERNAL") {
            await openExternal(response.url);
        }

        if (response?.message?.id === CONSTANTS?.LAUNCH_QRCODE_READER) {
            setLangStrings(response?.message?.data?.strings || {});
            setShowQRScanner(true);
        }

        if (response?.message?.id === CONSTANTS?.REQUEST_NOTIFICATIONS_PERMISSION) {
            const hasNotificationPermission = await getNotificationPermission();

            if (!hasNotificationPermission) {
                pendingNotificationSettingsRef.current = true;
                await openNotificationSettings();
                return;
            }

            const currentDeviceInfo = await refreshDeviceInfo();

            if (currentDeviceInfo?.fcmToken) {
                await sendataToWebView(webViewRef, {
                    id: CONSTANTS.GET_DEVICE_INFO,
                    currentDeviceInfo,
                });
            }
        }

        if (response?.message?.id === CONSTANTS?.GET_USER_INTENT) {
            const notification = getLastNotification();
            const link = getDeepLink();

            const hasNotification = notification && Object.keys(notification).length > 0;
            const hasLink = link && Object.keys(link).length > 0;

            await sendataToWebView(webViewRef, {
                id: CONSTANTS.GET_USER_INTENT,
                ...(hasNotification && {
                    notification: { ...notification },
                }),
                ...(hasLink && {
                    link: { ...link },
                }),
            });
        }
    };

    if (!firstLaunchURL) {
        return fallbackView;
    }

    return (
        <View style={{ flex: 1 }}>
            {!isInternet && (
                <View
                    style={{
                        position: 'absolute',
                        top: 8,
                        alignSelf: 'center',
                        height: 36,
                        minWidth: 180,
                        paddingHorizontal: 16,
                        borderRadius: 20,
                        backgroundColor: '#c54e4e',
                        flexDirection: 'row',
                        justifyContent: 'center',
                        alignItems: 'center',
                        zIndex: 9999,
                        elevation: 10,
                    }}
                >
                    <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
                        <Text
                            style={{
                                color: 'white',
                                fontSize: 16,
                                fontWeight: '600',
                            }}
                        >
                            {'⊘  '}{CONSTANTS?.NO_INTERNET}
                        </Text>
                    </View>
                </View>
            )}
            {isWebviewloading && fallbackView}
            <WebView
                ref={webViewRef}
                source={{ uri: firstLaunchURL }}
                style={{ flex: 1 }}
                onMessage={handlePostMessage}
                javaScriptEnabled={true}
                allowsInlineMediaPlayback={true}
                mediaPlaybackRequiresUserAction={false}
                alignMediaPlayback={true}
                injectedJavaScript={injectedJS}
                onLoadStart={() => {
                    if (!hasLoadedOnce.current) {
                        setIsWebViewLoading(true);
                    }
                }}
                onLoadEnd={() => {
                    if (!hasLoadedOnce.current) {
                        setIsWebViewLoading(false);
                        hasLoadedOnce.current = true;
                    }
                }}
            />
            {showQRScanner && (
                <QRScanner
                    onBarcodeScanned={onBarcodeScanned}
                    onClose={() => setShowQRScanner(false)}
                    visible={true}
                    langStrings={langStrings}
                />
            )}

        </View>
    );
};

export default WebViewWrapper;