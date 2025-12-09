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
import { Image } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCustomAlert, setShowCustomAlert] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);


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
          ['lab_name_stored', userData.lab_name || ''],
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
      <View style={styles.containerMain}>

        <Image source={require('../../assets/images/phed.png')} style={styles.logo} />
        
        <View style={styles.emailContainer}>
          <TextInput
            placeholder="Email"
            style={styles.emailInput}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Ionicons
            name="mail"
            size={20}
            color="#000080"
            style={{ marginRight: 8 }}
          />
        </View>



        <View style={styles.passwordContainer}>
          <TextInput
            placeholder="Password"
            style={styles.passwordInput}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
          />

          <TouchableOpacity
            onPress={() => setShowPassword(!showPassword)}
            style={styles.eyeIcon}
          >
            <Ionicons
              name={showPassword ? 'eye-off' : 'eye'}
              size={22}
              color="#000080"
            />
          </TouchableOpacity>
        </View>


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
    </View>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  centered: { 
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center' },
  container: { 
    flex: 1, 
    justifyContent: 'center', 
    paddingLeft: 20, 
    paddingRight: 20, 
    paddingTop: 50, 
    paddingBottom: 100, 
    backgroundColor: '#344955'},
  containerMain: { 
    flex: 1, 
    padding: 20, 
    backgroundColor: '#ffffff', 
    borderRadius: 12
},
  title: { 
    fontSize: 26, 
    textAlign: 'center', 
    marginBottom: 10, 
    color: '#ffffff', 
    paddingTop: 20, 
    textTransform: 'uppercase', 
    fontWeight: 'bold' },
  input: {
    borderWidth: 1,
    borderColor: '#000080',
    borderRadius: 6,
    padding: 10,
    marginBottom: 15,
    color: '#068025ff',
    fontSize: 14,
    fontWeight: 'bold',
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
  logo: { width: 110, height: 110, resizeMode: 'contain', alignSelf:'center', marginBottom:80, marginTop:10 },
  passwordContainer: {
  flexDirection: 'row',
  alignItems: 'center',
  borderWidth: 1,
  borderColor: '#000080',
  borderRadius: 6,
  marginBottom: 15,
  paddingRight: 10,
},

passwordInput: {
  flex: 1,
  padding: 10,
  color: '#007200ff',
  fontSize: 14,
},

eyeIcon: {
  padding: 4,
},
emailContainer: {
  flexDirection: 'row',
  alignItems: 'center',
  borderWidth: 1,
  borderColor: '#000080',
  borderRadius: 6,
  marginBottom: 15,
  paddingHorizontal: 5,
},

emailInput: {
  flex: 1,
  padding: 10,
  color: '#007200ff',
  fontSize: 14,
},


});
