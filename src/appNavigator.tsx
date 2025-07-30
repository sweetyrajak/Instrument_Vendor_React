import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SplashScreen from './screens/splashscreen';
import LoginScreen from './screens/loginscreen';
import MainScreen from './screens/mainscreen';
import CreateTicket from './screens/createticket';
import SubmitTicket from './screens/submitticket';
import LocationScreen from './screens/LocationScreen';
import type { Instrument } from './screens/createticket'; // ✅ Import type

export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  Main: undefined;
  Create: undefined;
  Submit: { instrument: Instrument }; // ✅ Now this works
  Location: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Main" component={MainScreen} />
        <Stack.Screen name="Create" component={CreateTicket} />
        <Stack.Screen name="Submit" component={SubmitTicket} />
        <Stack.Screen name="Location" component={LocationScreen} />

      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
