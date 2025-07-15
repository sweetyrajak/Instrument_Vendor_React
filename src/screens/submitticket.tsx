
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../AppNavigator';
// import { Instrument } from './createticket';
import { Picker } from '@react-native-picker/picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DeviceInfo from 'react-native-device-info';


type Props = NativeStackScreenProps<RootStackParamList, 'Submit'>;

const SubmitTicket: React.FC<Props> = ({ route }) => {
  const { instrument } = route.params;

  const [issueOptions, setIssueOptions] = useState<string[]>(['Select an issue']);
  const [selectedIssue, setSelectedIssue] = useState('');
  const [remarks, setRemarks] = useState('');
  const [ticketNo, setTicketNo] = useState('');
  const [loading, setLoading] = useState(false);
  const currentDate = new Date();
  const formattedDate = currentDate.toISOString().split('T')[0]; // YYYY-MM-DD
  const formattedTime = currentDate.toTimeString().split(' ')[0]; // HH:MM:SS


  useEffect(() => {
    const fetchIssues = async () => {
      try {
        setLoading(true);

        const instrumentcode = instrument.Instrument_code;
        const lab_code = await AsyncStorage.getItem('lab_code');
        const dist_code = await AsyncStorage.getItem('dist_code');

        if (!lab_code || !dist_code) {
          Alert.alert('Error', 'Missing lab_code or dist_code from storage.');
          return;
        }

        const response = await fetch('https://phed.sunandainternational.org/api/get-instrument-issues', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            instrumentcode,
            lab_code,
            dist_code,
          }).toString(),
        });

        const data = await response.json();
        if (data.status && Array.isArray(data.data)) {
          const issues = data.data.map((item: any) => item.issues);
          setIssueOptions(['Select an issue', ...issues, 'Other']);
        } else {
          Alert.alert('Error', data.message || 'Failed to fetch issues');
        }
      } catch (error) {
        Alert.alert('Network Error', 'Something went wrong while fetching issues.');
      } finally {
        setLoading(false);
      }
    };

    fetchIssues();
  }, []);

    const handleSubmit = async () => {
        if (selectedIssue === '' || selectedIssue === 'Select an issue') {
            Alert.alert('Please select an issue.');
            return;
        }

        if (remarks.trim().length < 20) {
            Alert.alert('Remarks must be at least 20 characters.');
            return;
        }

        try {
            setLoading(true);

            // Get required values from AsyncStorage
            const dist_code = await AsyncStorage.getItem('dist_code');
            const labcode = await AsyncStorage.getItem('lab_code');
            const user_id = await AsyncStorage.getItem('user_id');

            const now = new Date();
            const formattedDate = now.toISOString().split('T')[0]; // YYYY-MM-DD
            const formattedTime = now.toTimeString().split(' ')[0]; // HH:MM:SS

            const deviceName = await DeviceInfo.getDeviceName(); // e.g., "Redmi Note 9 Pro Max"
            const androidId = await DeviceInfo.getAndroidId();   // e.g., "a1b2c3d4e5f6..."

             if (!dist_code || !labcode || !user_id) {
            Alert.alert('Error', 'Missing user or lab details in storage.');
            return;
            }


            // Construct parameters
            const params = {
            dist_code,
            labcode,
            instrumentcode: instrument.Instrument_code,
            instrument_name: instrument.Instrument_name,
            instrument_make: instrument.Make,
            fault_description: selectedIssue,
            remarks,
            status: 'Submitted',
            // user_id,
            date: formattedDate,
            time: formattedTime,
            device_name: deviceName,
            android_id: androidId,
            };

            // 🔍 Log all parameters with values to terminal
            console.log('Submitting ticket with params:');
            Object.entries(params).forEach(([key, value]) => {
            console.log(`${key}: ${value}`);
            });

            // Convert to URL-encoded form
            const formBody = new URLSearchParams();
            Object.entries(params).forEach(([key, value]) => {
            formBody.append(key, value);
            });

            const response = await fetch('https://phed.sunandainternational.org/api/insert-fault-instrument-book', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formBody.toString(),
            });

            const data = await response.json();
                if (data.status && data.id) {
                const message =
                    typeof data.message === 'string'
                    ? data.message
                    : JSON.stringify(data.message);

                setTicketNo(`✅ Ticket Generated: ${data.id}`);
                Alert.alert('Success', message || 'Ticket submitted successfully');
                } else {
                const errorMessage =
                    typeof data.message === 'string'
                    ? data.message
                    : JSON.stringify(data.message);

                Alert.alert('Failed', errorMessage || 'Something went wrong.');
                }

        } finally {
            setLoading(false);
        }
    };



  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.innerWrapper}>
        <Text style={styles.instrumentName}>{instrument.Instrument_name}</Text>
        <Text style={styles.instrumentMake}>{instrument.Make}</Text>

        <Text style={styles.label}>Select Issue</Text>
        <View style={styles.pickerWrapper}>
          {loading ? (
            <ActivityIndicator size="large" color="#344955" />
          ) : (
            <Picker
              selectedValue={selectedIssue}
              onValueChange={(itemValue) => setSelectedIssue(itemValue)}
              style={styles.picker}>
              {issueOptions.map((issue, index) => (
                <Picker.Item label={issue} value={issue} key={index} />
              ))}
            </Picker>
          )}
        </View>

        <Text style={styles.label}>Remarks</Text>
        <Text style={styles.helperText}>Minimum 20 characters required.</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Describe the issue in detail."
          placeholderTextColor="#888"
          value={remarks}
          multiline
          onChangeText={setRemarks}
        />

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitText}>SUBMIT</Text>
        </TouchableOpacity>

        {ticketNo !== '' && <Text style={styles.ticketText}>{ticketNo}</Text>}
      </View>
    </ScrollView>
  );
};

export default SubmitTicket;

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f0f2f5',
    padding: 16,
  },
  innerWrapper: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    elevation: 4,
  },
  instrumentName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  instrumentMake: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#344955',
    marginTop: 16,
    marginBottom: 4,
  },
  helperText: {
    fontSize: 12,
    color: '#888',
    marginBottom: 6,
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#fff',
  },
  picker: {
    height: Platform.OS === 'android' ? 60 : undefined,
    width: '100%',
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    textAlignVertical: 'top',
    backgroundColor: '#fff',
    color: '#000',
    minHeight: 90,
  },
  submitButton: {
    backgroundColor: '#344955',
    paddingVertical: 14,
    marginTop: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitText: {
    color: '#fff',
    fontSize: 14,
  },
  ticketText: {
    marginTop: 24,
    fontSize: 16,
    color: '#2ecc71',
    textAlign: 'center',
    fontWeight: 'bold',
  },
});
