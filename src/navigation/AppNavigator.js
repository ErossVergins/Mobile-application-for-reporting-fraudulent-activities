import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebase/config';

import Login from '../screens/Login';
import Register from '../screens/Register';
import Home from '../screens/Home';
import ReportFraud from '../screens/ReportFraud';
import AllReports from '../screens/AllReports';
import SingleReport from '../screens/SingleReport';
import MyReports from '../screens/MyReports';
import SafetyTips from '../screens/SafetyTips';

const Stack = createStackNavigator();

export default function AppNavigator() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) return null;

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <>
            <Stack.Screen name="Login" component={Login} />
            <Stack.Screen name="Register" component={Register} />
          </>
        ) : (
          <>
            <Stack.Screen name="Home" component={Home} />
            <Stack.Screen name="ReportFraud" component={ReportFraud} />
            <Stack.Screen name="AllReports" component={AllReports} />
            <Stack.Screen name="SingleReport" component={SingleReport} />
            <Stack.Screen name="MyReports" component={MyReports} />
            <Stack.Screen name="SafetyTips" component={SafetyTips} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}