import React, { useEffect, useRef, useState } from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import WebView from 'react-native-webview';
import type { WebView as WebViewType } from "react-native-webview";
import NetInfo from "@react-native-community/netinfo";
import { View, Text, Image } from 'react-native';

import { AppStackParamList } from '../navigation/AppNavigator';
import CONSTANTS from '../constants';
import { openExternal, sendataToWebView } from '../utils/helper';
import QRScanner from '../components/QRScanner';

import useGetAppState from '../hooks/useGetAppState';
import useGetFirstLaunchURL from '../hooks/useGetFirstLaunchURL';
import useDeviceInfo from '../hooks/useDeviceInfo';
import useGetNotificationPermission from '../hooks/useGetNotificationPermission';
import useNotificationHandler from '../hooks/useNotificationDataHandler';
import useDeepLinkMemory from '../hooks/useDeepLinkMemory';

type Props = NativeStackScreenProps<AppStackParamList, 'app'>;

const injectedJS = `
    (function() {
    // Override window.open
    window.open = function(url, target) {
        window.ReactNativeWebView.postMessage(
        JSON.stringify({
            type: "OPEN_EXTERNAL",
            url: url,
            target: target || '_blank'
        })
        );
        return null;
    };
    })();
    true;
`;

const WebViewWrapper: React.FC<Props> = ({ route, navigation }) => {
    const [showQRScanner, setShowQRScanner] = useState(false);
    const [langStrings, setLangStrings] = useState({});
    const [isInternet, setInternet] = useState(true);
    const [isWebviewloading, setIsWebViewLoading] = useState(true);

    const webViewRef = useRef<WebViewType>(null);
    const hasLoadedOnce = useRef(false);

    const appState = useGetAppState();
    const { deviceInfo, refreshDeviceInfo } = useDeviceInfo();
    const [firstLaunchURL, setFirstLaunchURL] = useState<string | null>(null);
    const { getNotificationPermission, openNotificationSettings } = useGetNotificationPermission();
    const { getLastNotification } = useNotificationHandler(webViewRef);
    const { getDeepLink } = useDeepLinkMemory();

    useEffect(() => {
        console.log("LOG_getDeepLink:", getDeepLink());
    }, [deviceInfo, firstLaunchURL]);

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
        handleAppStateChange(appState);
    }, [appState]);

    const handleAppStateChange = (state: string) => {
        const timeStamp = Math.floor(Date.now() / 1000);
        const script = `
            window.dispatchEvent(new CustomEvent('${CONSTANTS.NATIVEAPP_STATE_CHANGE
            }', {
            data: { state: '${state}' },
            timestamp: ${timeStamp}
            }));
            true;
        `;

        webViewRef.current?.injectJavaScript(script);
    };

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
            const latestNotificationState = await getNotificationPermission();

            // open settings if the permission is BLOCKED by User
            if (!latestNotificationState) {
                await openNotificationSettings();
                return;
            }

            console.log("LOG_REQUEST_NOTIFICATIONS_PERMISSION", latestNotificationState);

            const currentDeviceInfo = await refreshDeviceInfo();

            if (latestNotificationState && currentDeviceInfo?.fcmToken) {
                await sendataToWebView(webViewRef, { id: CONSTANTS.GET_DEVICE_INFO, currentDeviceInfo });
            }
        }

        if (response?.message?.id === CONSTANTS?.GET_LAST_NOTIFICATION) {
            const lastNotification = getLastNotification();
            const deepLink = getDeepLink();
            const timeStamp = Math.floor(Date.now() / 1000);
            await sendataToWebView(webViewRef, {
                id: CONSTANTS.GET_LAST_NOTIFICATION,
                ...(lastNotification && {
                    lastNotification: { data: lastNotification, ts: timeStamp },
                }),
                ...(deepLink && {
                    deepLink: { url: deepLink, ts: timeStamp },
                }),
            });
        }
    };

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
            )}
            {isWebviewloading && <View style={{ height: '100%', width: '100%', justifyContent: 'center', alignItems: 'center' }}>
                <Image
                    source={require('../../assets/images/app-logo.png')}
                    style={{ width: 200, height: 200 }}
                    resizeMode="contain"
                />
            </View>}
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