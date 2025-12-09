import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity, ActivityIndicator, FlatList } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../AppNavigator';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import NetInfo from '@react-native-community/netinfo';
import { SafeAreaView } from 'react-native-safe-area-context';

type Props = NativeStackScreenProps<RootStackParamList, 'Create'>;

type Instrument = {
  _id: string;
  Instrument_name: string;
  Make: string;
};

const CreateTicket: React.FC<Props> = ({ navigation }) => {
  const [user_name, setUserName] = useState('');
  const [lab_code, setLabCode] = useState('');
  const [dist_code, setDistCode] = useState('');
  const [instruments, setInstruments] = useState<Instrument[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
      const labCode = await AsyncStorage.getItem('lab_code');
      const distCode = await AsyncStorage.getItem('dist_code');

      setLabCode(labCode || '');
      setDistCode(distCode || '');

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
      'https://phed.sunandainternational.org/api/get-instrument-list',
      {
        lab_code: lab,
        dist_code: dist,
      }
    );

    const { success, data } = response.data;
    const isSuccess = success === 'true' || success === true;

    console.log('API Response:', response.data);

    if (isSuccess && Array.isArray(data) && data.length > 0) {
      setInstruments(data);

      const firstInstrument = data[0];
        // Save required fields one by one (alag alag)
        await AsyncStorage.setItem('dist_code', dist);
        await AsyncStorage.setItem('lab_code', lab);
        await AsyncStorage.setItem('_id', firstInstrument._id || '');
        await AsyncStorage.setItem('Instrument_code', String(firstInstrument.Instrument_code || ''));
        await AsyncStorage.setItem('Instrument_name', firstInstrument.Instrument_name || '');
        await AsyncStorage.setItem('instrumentID', String(firstInstrument.instrumentID || ''));
        await AsyncStorage.setItem('Make', firstInstrument.Make || '');
        await AsyncStorage.setItem('ModelNo', firstInstrument.ModelNo || '');
        await AsyncStorage.setItem('Description', firstInstrument.Description || '');
        await AsyncStorage.setItem('Number', String(firstInstrument.Number || ''));
        await AsyncStorage.setItem('District', firstInstrument.District || '');
        await AsyncStorage.setItem('LabName', firstInstrument.LabName || '');
        await AsyncStorage.setItem('status', String(firstInstrument.status || ''));
        await AsyncStorage.setItem('kajalID', String(firstInstrument.kajalID || ''));
        await AsyncStorage.setItem('updated_at', firstInstrument.updated_at || '');
        await AsyncStorage.setItem('NameofAgenresponAMC', firstInstrument.NameofAgenresponAMC || '');
        console.log('Instrument info saved to AsyncStorage');
        await logSavedInstrumentFields();
    } else {
      setInstruments([]);
      Alert.alert('No Data', 'No instrument data found.');
    }
  } catch (error: any) {
    console.error('Error fetching instruments:', error.response?.data || error.message);
    Alert.alert('Error', 'Unable to fetch instrument list.');
  } finally {
    setLoading(false);
  }
};

const logSavedInstrumentFields = async () => {
  const keys = [
    'dist_code',
    'lab_code',
    '_id',
    'Instrument_code',
    'Instrument_name',
    'instrumentID',
    'Make',
    'ModelNo',
    'Description',
    'Number',
    'District',
    'LabName',
    'status',
    'kajalID',
    'updated_at',
    'NameofAgenresponAMC'
  ];

  for (const key of keys) {
    const value = await AsyncStorage.getItem(key);
    console.log(`${key}: ${value}`);
  }
};


const renderItem = ({ item }: { item: Instrument }) => {
  const goToSubmitTicket = () => {
    navigation.navigate('Submit', {
      instrument: item,
    });
  };

  return (
    <View style={styles.card}>
      <View style={styles.cardRow}>
        <View style={styles.cardContentWrapper}>
          <Text style={styles.labnametext}>
            {item.Instrument_name}
          </Text>

          <Text style={styles.cardLabel} numberOfLines={1} ellipsizeMode="tail">
            {item.Make}
          </Text>
        </View>

        <TouchableOpacity onPress={goToSubmitTicket} style={styles.iconButton}>
          <Ionicons name="arrow-forward-circle" size={28} color="#344955" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
      {/* Toolbar */}
      <View style={styles.toolbar}>
        <Text style={styles.title}>Select Instruments</Text>

        <View style={styles.toolbarRight}>
          <TouchableOpacity onPress={() => fetchInstrumentList(lab_code, dist_code)}>
            <Ionicons name="sync-circle" size={38} color="#f9AA33" style={styles.iconSpacing} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Body */}
      <View style={styles.content}>
        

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
          <Text style={{ marginTop: 20, textAlign: 'center' }}>No instrument available.</Text>
        )}
      </View>
    </SafeAreaView>
  );
};

export default CreateTicket;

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
  title: {
    fontSize: 18,
    color: '#ffffff',
  },
  content: {
    padding: 12,
    flex: 1,
  },
  toolbarRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconSpacing: {
    marginRight: 10,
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
    borderWidth: 0.5,
    borderColor: '#f9AA33',
  },
  cardContent: {
    marginBottom: 12,
  },
labnametext: {
  fontSize: 13,
  fontWeight: '500',
  color: '#000080',
  marginTop: 6,
  flexWrap: 'wrap', // ✅ Important for text to go to next line
},

  cardLabel: {
    fontSize: 13,
    fontWeight: '400',
    color: '#666',
    marginTop: 6,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardContentWrapper: {
    flex: 1, // ✅ This ensures text area takes remaining space
    paddingRight: 8, // ✅ Prevent text from touching the icon
  },
  iconButton: {
    paddingLeft: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
