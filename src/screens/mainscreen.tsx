import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Button, Alert, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../AppNavigator';
import Ionicons from 'react-native-vector-icons/Ionicons'; // ✅ Correct

type Props = NativeStackScreenProps<RootStackParamList, 'Main'>;

const MainScreen: React.FC<Props> = ({ navigation }) => {
  const [user_name, setUserName] = useState('');

  useEffect(() => {
    const fetchUserData = async () => {
      const name = await AsyncStorage.getItem('user_name');
      setUserName(name || 'UserName');
    };

    fetchUserData();
  }, []);

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        onPress: async () => {
          await AsyncStorage.clear();
          navigation.replace('Login');
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Toolbar */}
      <View style={styles.toolbar}>
        {/* <Text style={styles.toolbarTitle}>Select Instruments</Text> */}
        <Text style={styles.title}>User : {user_name}</Text>

          <TouchableOpacity>
            <Ionicons name="sync-circle" size={32} color="black" />

          </TouchableOpacity>

        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Body */}
      <View style={styles.content}>
         <TouchableOpacity style={styles.RaiseTicketBtn}  onPress={() => navigation.navigate('Create')}>
          <Text style={styles.RaiseTicketText}>Raise Ticket</Text>
        </TouchableOpacity>
       
         
      </View>
      <View style={styles.content}>

        
       
      </View>
    </View>
  );
};

export default MainScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  toolbar: {
    flexDirection: 'row',
    backgroundColor: '#f2f2f2',
    padding: 14,
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 4, // for shadow on Android
  },
  toolbarTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  logoutButton: {
    backgroundColor: '#ff4444',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 5,
  },
  logoutText: {
    color: '#fff',
    fontWeight: '300',
  },
  content: {
    padding: 12,

  },
  title: {
    fontSize: 14,
  },
  RaiseTicketBtn: {
  backgroundColor: '#007bff',
  paddingVertical: 5,
  paddingHorizontal: 10,
  borderRadius: 5,
  alignSelf: 'flex-start', // this ensures it stays to the left
  marginTop: 10,
  },
  RaiseTicketText: {
  color: '#fff',
  fontWeight: 'bold', // Better visibility
  },

});
