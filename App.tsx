
import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Linking, Text, View } from 'react-native';

import AppNavigator from './src/navigation/AppNavigator';
import useDeepLinkMemory from './src/hooks/useDeepLinkMemory';

/* 
We are supporting deep linking for the following URL patterns:

  screens: {
    app: '*',
  },

1. https://we.dialog.live/*
2. https://dialog.live/*
3. https://*.dialog.live/*

The deep link will be captured and stored in memory using the useDeepLinkMemory hook.
But, in prefix we are only allowing the first pattern (https://we.dialog.live/*) to be handled by the app. The other two patterns 
will just launch the App and takes to the default route.

This is because the requirement here is not to navigate to an specific screen based on the deep link, but to just capture the deep link and send it to the webview.
*/
const oLinking = {
  prefixes: [
    'https://we.dialog.live'
  ],
  config: {
    screens: {
      app: '*',
    },
  },
};

const App = () => {
  const { saveDeepLink } = useDeepLinkMemory();

  useEffect(() => {
    const handleInitialURL = async () => {
      try {
        const url = await Linking.getInitialURL();
        if (url) {
          saveDeepLink(url);
        }
      } catch (error) {
        console.log('Initial URL error:', error);
      }
    };

    handleInitialURL();

    const subscription = Linking.addEventListener(
      'url',
      ({ url }) => {
        saveDeepLink(url);
      }
    );

    return () => subscription.remove();
  }, [saveDeepLink]);

  return (
    <SafeAreaProvider>
      <SafeAreaView
        style={{ flex: 1, backgroundColor: '#000' }}
        edges={['top', 'bottom']}
      >
        <NavigationContainer
          linking={oLinking}
          fallback={<View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}><Text>Loading App</Text></View>}
        >
          <AppNavigator />
        </NavigationContainer>
      </SafeAreaView>
    </SafeAreaProvider>
  );
};

export default App;