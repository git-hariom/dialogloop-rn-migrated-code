import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import AppNavigator from './src/navigation/AppNavigator';
import { Text } from 'react-native';

const oLinking = {
  prefixes: [
    'https://dialogloop.com',
    'go.dialogloop.com://', // Optional: keep if you also use custom scheme links
  ],
  config: {
    screens: {
      host: {
        path: 'WebViewWrapper/:route?', // Supports /WebViewWrapper and /WebViewWrapper/anything
      },
    },
  },
};


const App = () => {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f9f5f5' }}
    edges={['top']} >
        <NavigationContainer linking={oLinking} fallback={<Text>Loading...</Text>}>
          <AppNavigator />
        </NavigationContainer>
      </SafeAreaView>
    </SafeAreaProvider>
  );
};

export default App;