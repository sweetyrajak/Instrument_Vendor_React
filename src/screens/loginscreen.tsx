import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true); // Block UI while checking login

  // ✅ On load: check if user is already logged in
  useEffect(() => {
    const checkLoginStatus = async () => {
      const loginFlag = await AsyncStorage.getItem('login_flag');
      if (loginFlag === 'true') {
        navigation.replace('Main');
      } else {
        setLoading(false);
      }
    };

    checkLoginStatus();
  }, []);

  // ✅ Handle login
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
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        }
      );

      const data = await response.json();
      console.log('API Response:', data);

      if (data?.resCode === 200 && data?.success === 'true') {
        const userData = data.data;

        // ✅ Store user data (similar to Java SharedPreferences)
        await AsyncStorage.multiSet([
          ['api_token', userData.api_token || ''],
          ['email', userData.email || ''],
          ['name', userData.name || ''],
          ['user_type', userData.user_type || ''],
          ['lab_code', userData.lab_code || ''],
          ['password_text', userData.password_text || ''],
          ['user_id', userData._id || ''],
          ['ID', String(userData.ID || '')],
          ['is_active', userData.is_active || ''],
          ['user_name', userData.user_name || ''],
          ['dist_code', String(userData.dist_code || '')],
          ['login_flag', 'true'],
        ]);

        console.log('✅ User data saved successfully');
        Alert.alert('Login Successful');
        navigation.replace('Main');
      } else {
        Alert.alert('Login Failed', data?.message || 'Unexpected error occurred.');
      }
    } catch (error: any) {
      console.error('Network error:', error);
      Alert.alert('Network Error', error?.message || 'Could not connect to server.');
    } finally {
      setLoading(false);
    }
  };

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
