import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { WebView as WebViewType } from 'react-native-webview';

import WebViewWrapper from '../screens/WebViewWrapper';

export type AppStackParamList = {
  app: {};
};

type AppNavigatorProps = {
  webViewRef: React.RefObject<WebViewType | null>;
};

const Stack = createNativeStackNavigator<AppStackParamList>();

const AppNavigator = ({ webViewRef }: AppNavigatorProps) => {
  return (
    <Stack.Navigator initialRouteName="app" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="app">
        {(props) => <WebViewWrapper {...props} webViewRef={webViewRef} />}
      </Stack.Screen>
    </Stack.Navigator>
  );
};

export default AppNavigator;