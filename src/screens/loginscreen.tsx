import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  ActivityIndicator,
  Modal,
  TouchableOpacity,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCustomAlert, setShowCustomAlert] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');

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

  const handleLogin = async () => {
    if (!email || !password) {
      setAlertTitle('Validation Error');
      setAlertMessage('Please enter both email and password.');
      setShowCustomAlert(true);
      return;
    }

    setLoading(true);

    const netState = await NetInfo.fetch();

    if (!netState.isConnected) {
      setAlertTitle('No Internet');
      setAlertMessage('Please turn on internet and try again.');
      setShowCustomAlert(true);
      setLoading(false);
      return;
    }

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
        navigation.replace('Main');
      } else {
        setAlertTitle('Login Failed');
        setAlertMessage(data?.message || 'Invalid email or password.');
        setShowCustomAlert(true);
      }
    } catch (error: any) {
      console.error('Network error:', error);
      setAlertTitle('Server Error');
      setAlertMessage('Could not connect to the server. Please try again later.');
      setShowCustomAlert(true);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#232F34" />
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

      <View style={styles.loginBtn}>
        <Button title="Login" onPress={handleLogin} color="#f9AA33" />
      </View>

      {/* ✅ Custom alert modal */}
      <Modal transparent visible={showCustomAlert} animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.alertBox}>
            <Text style={styles.alertTitle}>{alertTitle}</Text>
            <Text style={styles.alertMessage}>{alertMessage}</Text>
            <TouchableOpacity
              onPress={() => setShowCustomAlert(false)}
              style={styles.alertButton}
            >
              <Text style={styles.alertButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  loginBtn: {
    borderRadius: 8,
    width: 200,
    alignSelf: 'center',
    overflow: 'hidden',
    marginTop: 10,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertBox: {
    width: 300,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  alertTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#f9AA33',
    textAlign: 'center',
  },
  alertMessage: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  alertButton: {
    backgroundColor: '#232F34',
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 8,
  },
  alertButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
