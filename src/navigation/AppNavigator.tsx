import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import WebViewWrapper from '../screens/WebViewWrapper';

export type AppStackParamList = {
  app: {};
};

const Stack = createNativeStackNavigator<AppStackParamList>();

const AppNavigator = () => {
  return (
    <Stack.Navigator initialRouteName="app" screenOptions={{headerShown: false}}>
      <Stack.Screen  name="app" component={WebViewWrapper} />
    </Stack.Navigator>
  );
};

export default AppNavigator;