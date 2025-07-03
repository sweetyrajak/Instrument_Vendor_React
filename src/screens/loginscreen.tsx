// src/screens/LoginScreen.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true); // true initially to block UI

  // ✅ Auto-redirect if already logged in
  useEffect(() => {
    const checkLoginStatus = async () => {
      const token = await AsyncStorage.getItem('api_token');
      if (token) {
        // ✅ Already logged in — go to MainScreen
        navigation.replace('Main');
      } else {
        // Not logged in — show login screen
        setLoading(false);
      }
    };

    checkLoginStatus();
  }, []);

const handleLogin = async () => {
  if (!email || !password) {
    Alert.alert('Validation Error', 'Please enter both email and password');
    return;
  }

  setLoading(true);

  try {
    const response = await fetch(
      'https://phed.sunandainternational.org/api/sajal-gram-login',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email,
          password: password,
        }),
      }
    );

    const data = await response.json();
    console.log('API Response:', data); // 👈 Debug in console

    if (data?.resCode === 200 && data?.success === 'true') {
      const userData = data.data;

      await AsyncStorage.setItem('api_token', userData.api_token);
      await AsyncStorage.setItem('email', userData.email);
      await AsyncStorage.setItem('name', userData.name);
      await AsyncStorage.setItem('user_type', userData.user_type);
      await AsyncStorage.setItem('lab_code', userData.lab_code);
      
      console.log('Saved api_token:', userData.api_token);
      console.log('Saved email:', userData.email);
      console.log('Saved name:', userData.name);
      console.log('Saved user_type:', userData.user_type);
      console.log('Saved lab_code:', userData.lab_code);

      navigation.replace('Main');
    } else {
      // ✅ Show the exact error message from API
      Alert.alert('Login Failed', data?.message || 'Unexpected error occurred.');
    }
  } catch (error: any) {
    console.error('Network error:', error);
    Alert.alert('Network Error', error?.message || 'Could not connect to the server.');
  } finally {
    setLoading(false);
  }
};


  // ✅ Show full-screen loader while checking token
  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007bff" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Login</Text>

      <TextInput
        placeholder="Email"
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <TextInput
        placeholder="Password"
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <Button title="Login" onPress={handleLogin} />
    </View>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, justifyContent: 'center', padding: 20 },
  title: { fontSize: 24, textAlign: 'center', marginBottom: 30 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    padding: 10,
    marginBottom: 15,
  },
});
