import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../AppNavigator';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import NetInfo from '@react-native-community/netinfo';
import { SafeAreaView } from 'react-native-safe-area-context';

type Props = NativeStackScreenProps<RootStackParamList, 'Main'>;

type Instrument = {
  _id: string;
  instrument_name: string;
  instrument_make: string;
  fault_description: string;
  status: string;
  ticket_date: string;
  ticket_no: string;
};

const MainScreen: React.FC<Props> = ({ navigation }) => {
  const [user_name, setUserName] = useState('');
  const [lab_name, setLabName] = useState('');
  const [lab_code, setLabCode] = useState('');
  const [dist_code, setDistCode] = useState('');
  const [instruments, setInstruments] = useState<Instrument[]>([]);
  const [loading, setLoading] = useState(false);
  const [lab_name_stored, setLabNameStored] = useState('');

  useEffect(() => {
    const fetchUserData = async () => {
      const name = await AsyncStorage.getItem('user_name');
      const labname = await AsyncStorage.getItem('name');
      const labCode = await AsyncStorage.getItem('lab_code');
      const distCode = await AsyncStorage.getItem('dist_code');
      const labNameStored = await AsyncStorage.getItem('lab_name_stored');
      

      setLabName(labname || 'Name');
      setUserName(name || 'UserName');
      setLabCode(labCode || '');
      setDistCode(distCode || '');
      setLabNameStored(labNameStored || '');

      console.log('Lab Code:', labCode);
      console.log('District Code:', distCode);

      if (labCode && distCode) {
        fetchInstrumentList(labCode, distCode);
      }
    };

    fetchUserData();
  }, []);

  const fetchInstrumentList = async (lab: string, dist: string) => {
    setLoading(true);
    try {
      const netState = await NetInfo.fetch();
      if (!netState.isConnected) {
        Alert.alert('No Internet', 'Please turn on your internet connection and try again.');
        setLoading(false);
        return;
      }

      const response = await axios.post(
        'https://phed.sunandainternational.org/api/get-fault-instrument-list',
        {
          lab_code: lab,
          dist_code: dist,
        }
      );

      const { success, data } = response.data;

      if (success && Array.isArray(data)) {
        setInstruments(data);
      } else {
        setInstruments([]);
        Alert.alert('No Data', 'No instrument data found.');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Unable to fetch instrument list.');
    } finally {
      setLoading(false);
    }
  };

  const calculateDays = (startDateString: string): { days: number, color: string, label: string } => {
    try {
      const startDate = new Date(startDateString);
      const now = new Date();

      const timeDiff = now.getTime() - startDate.getTime();
      const days = Math.floor(timeDiff / (1000 * 3600 * 24)); // ms to days

      let color = '';
      if (days <= 3) color = 'green';
      else if (days <= 10) color = 'yellow';
      else color = 'red';

      return {
        days,
        color,
        label: days === 1 ? 'day' : 'days',
      };
    } catch (error) {
      console.error('Error parsing date:', error);
      return {
        days: 0,
        color: '',
        label: '',
      };
    }
  };

  const handleLogout = async () => {
    setTimeout(() => {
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
    }, 100);
  };

  const renderItem = ({ item }: { item: Instrument }) => {
    const { days, color, label } = calculateDays(item.ticket_date);

    return (
      <View style={styles.card}>
        
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Ticket No.-{item.ticket_no}</Text>
          <Text style={styles.cardDate}>{item.ticket_date}</Text>
        </View>

        <Text style={styles.labnametext}>{lab_name}</Text>


  
        <View style={styles.cardContent}>
          {/* <Text style={styles.cardLabel}>Instrument:</Text> */}
          <Text style={styles.cardValue}>{item.instrument_name}</Text>
          <Text style={styles.cardLabel}>Fault:</Text>
          <Text style={styles.FaultValue}>{item.fault_description}</Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          
          {/* Days Count + Label Section */}
          {item.status === 'Submitted' && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
              <Text
                style={[
                  styles.daysCount,
                  color === 'green'
                    ? styles.green
                    : color === 'yellow'
                      ? styles.yellow
                      : styles.red,
                ]}
              >
                {days}
              </Text>
              <Text style={styles.daysLabel}>{label}</Text>
            </View>
          )}

          {/* Status Section */}
          <View style={styles.cardFooter}>
            <Text
              style={[
                styles.cardStatus,
                item.status === 'Submitted' ? styles.green : styles.red,
              ]}
            >
              {item.status}
            </Text>
          </View>

        </View>

      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
      {/* Toolbar */}
      <View style={styles.toolbar}>
        {/* <Text style={styles.title}>{lab_name}</Text> */}
        <Text style={styles.title}>Instruments</Text>

        <View style={styles.toolbarRight}>
          <TouchableOpacity onPress={() => fetchInstrumentList(lab_code, dist_code)}>
            <Ionicons name="sync-circle" size={38} color="#f9AA33" style={styles.iconSpacing} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              console.log('Logout button pressed');
              handleLogout();
            }}
            style={styles.logoutButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>


        </View>
      </View>

      {/* Body */}
      <View style={styles.content}>

        <Text style={styles.labNameDisplay}>{lab_name_stored}</Text>

        <TouchableOpacity
          style={styles.RaiseTicketBtn}
          onPress={() => navigation.navigate('Create')}
        >
          <Text style={styles.RaiseTicketText}>Raise Ticket</Text>
           
        </TouchableOpacity>

        {/* <TouchableOpacity
          style={styles.RaiseTicketBtn}
          onPress={() => navigation.navigate('Location')}
        >
          <Text style={styles.RaiseTicketText}>Test</Text>
           
        </TouchableOpacity> */}

        {/* Instrument List */}
        {loading ? (
          <ActivityIndicator size="large" color="#344955" style={{ marginTop: 20 }} />
        ) : instruments.length > 0 ? (
          <FlatList
            data={instruments}
            keyExtractor={(item) => item._id}
            renderItem={renderItem}
            contentContainerStyle={{ paddingVertical: 10 }}
          />
        ) : (
          <Text style={{ marginTop: 20, textAlign: 'center' }}>No instrument data available.</Text>
        )}
      </View>
    </SafeAreaView>
  );
};

export default MainScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },

  container: {
    flex: 1,
  },
  toolbar: {
    flexDirection: 'row',
    backgroundColor: '#344955',
    padding: 14,
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 4,
  },
  logoutButton: {
    backgroundColor: '#f9AA33',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 5,
    zIndex: 2, // ✅ ensure visibility and clickability
  },

  logoutText: {
    color: '#232F34',
  },
  title: {
    fontSize: 20,
    color: '#ffffff',
  },
  labNameDisplay: {
    fontSize: 18,
    color: '#000000',
    backgroundColor: '#d6edffff',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
    borderRadius: 6,
    marginBottom: 10,
    fontWeight: '500',
  },
  content: {
    padding: 12,
    flex: 1,
  },
  RaiseTicketBtn: {
    backgroundColor: '#349b2aff',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 5,
    alignSelf: 'flex-end',
    marginTop: 10,
  },
  RaiseTicketText: {
    color: '#ffffff',
  },
  toolbarRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconSpacing: {
    marginRight: 10,
  },
  item: {
    backgroundColor: '#f1f1f1',
    marginBottom: 10,
    padding: 12,
    borderRadius: 6,
  },
  itemTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 4,
  },
  status: {
    marginTop: 4,
    fontWeight: 'bold',
  },

  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#f9AA33',
  },

  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },

  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#344955',
  },

  cardDate: {
    fontSize: 12,
    color: '#888',
  },

  cardContent: {
    marginBottom: 12,
  },

  cardLabel: {
    fontSize: 15,
    color: '#666',
    fontWeight: '500',
    marginTop: 6,
  },

  cardValue: {
    fontSize: 18,
    color: '#000000',
  },

  FaultValue: {
    fontSize: 16,
    color: '#141b65ff',
  },

  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
  },

  cardStatus: {
    fontSize: 13,
    fontWeight: 'bold',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 15,
    overflow: 'hidden',
  },

  green: {
    backgroundColor: '#e0f7e9',
    color: '#2e7d32',
  },

  red: {
    backgroundColor: '#d7210dff',
    color: '#ffffffff',
  },

  labnametext: {
    fontSize: 13,
    fontWeight: '500',
    color: '#000080',
    marginTop: 6,
  },
  daysCount: {
    fontSize: 14,
    fontWeight: 'bold',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 15,
    marginRight: 6,
    overflow: 'hidden',
    color: '#fff',
  },

  yellow: {
    backgroundColor: '#FFC107',
  },

  daysLabel: {
    fontSize: 14,
    color: '#232F34',
  },


});
