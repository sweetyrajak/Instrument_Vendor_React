import React, { useState, useEffect, useCallback } from 'react';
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
}
 from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../AppNavigator';
import { Picker } from '@react-native-picker/picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DeviceInfo from 'react-native-device-info';
import NetInfo from '@react-native-community/netinfo';

type Props = NativeStackScreenProps<RootStackParamList, 'Submit'>;

const SubmitTicket: React.FC<Props> = ({ route }) => {
    const { instrument } = route.params;

    const [issueOptions, setIssueOptions] = useState<string[]>(['Select an issue']);
    const [selectedIssue, setSelectedIssue] = useState('Select an issue');
    const [remarks, setRemarks] = useState('');
    const [ticketNo, setTicketNo] = useState('');
    const [loading, setLoading] = useState(false);
    const [isConnected, setIsConnected] = useState<boolean | null>(null); // Start as null to indicate unknown state
    const [issuesLoaded, setIssuesLoaded] = useState(false); // New state to track if issues are loaded

    const fetchIssues = useCallback(async () => {
        if (issuesLoaded) { // Prevent re-fetching if already loaded
            setLoading(false); // Ensure loading is off if we skip
            return;
        }

        setLoading(true);
        try {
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
                setSelectedIssue('Select an issue');
                setIssuesLoaded(true); // Mark issues as loaded
            } else {
                Alert.alert('Error', data.message || 'Failed to fetch issues');
                setIssuesLoaded(false); // Keep false if fetch failed
            }
        } catch (error) {
            console.error('Failed to fetch issues:', error);
            Alert.alert('Network Error', 'Something went wrong while fetching issues. Check your internet connection.');
            setIssuesLoaded(false); // Keep false if network error occurred
        } finally {
            setLoading(false);
        }
    }, [instrument.Instrument_code, issuesLoaded]); // Added issuesLoaded to dependencies

    useEffect(() => {
        // Initial network check
        NetInfo.fetch().then(state => {
            setIsConnected(state.isConnected);
            if (state.isConnected) {
                fetchIssues();
            } else {
                if (!issuesLoaded) { // Only show alert if issues haven't been loaded yet
                    Alert.alert(
                        'No Internet Connection',
                        'Please check your internet connection to load issues. Click OK to retry.',
                        [{ text: 'OK', onPress: fetchIssues }]
                    );
                }
            }
        });

        // Subscribe to network state changes
        const unsubscribe = NetInfo.addEventListener(state => {
            const wasConnected = isConnected; // Capture previous state
            setIsConnected(state.isConnected);

            // If we just came online AND issues haven't been loaded yet
            if (state.isConnected && !wasConnected && !issuesLoaded) {
                fetchIssues();
            }
        });

        return () => unsubscribe();
    }, [fetchIssues, isConnected, issuesLoaded]); // Added isConnected, issuesLoaded to dependencies


    const handleSubmit = async () => {
        if (!isConnected) {
            Alert.alert(
                'No Internet Connection',
                'You are currently offline. Please connect to the internet to submit the ticket.',
                [{ text: 'OK' }]
            );
            return;
        }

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

            const dist_code = await AsyncStorage.getItem('dist_code');
            const labcode = await AsyncStorage.getItem('lab_code');
            const user_id = await AsyncStorage.getItem('user_id');

            const now = new Date();
            const formattedDate = now.toISOString().split('T')[0];
            const formattedTime = now.toTimeString().split(' ')[0];

            const deviceName = await DeviceInfo.getDeviceName();
            const androidId = await DeviceInfo.getAndroidId();

            if (!dist_code || !labcode || !user_id) {
                Alert.alert('Error', 'Missing user or lab details in storage.');
                return;
            }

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

            console.log('Submitting ticket with params:');
            Object.entries(params).forEach(([key, value]) => {
                console.log(`${key}: ${value}`);
            });

            const formBody = new URLSearchParams();
            Object.entries(params).forEach(([key, value]) => {
                formBody.append(key, value as string);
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

                setSelectedIssue('Select an issue');
                setRemarks('');
                // setTicketNo(''); // You can uncomment this if you want the ticket number to disappear

            } else {
                const errorMessage =
                    typeof data.message === 'string'
                        ? data.message
                        : JSON.stringify(data.message);

                Alert.alert('Failed', errorMessage || 'Something went wrong.');
            }

        } catch (error) {
            console.error('Submission error:', error);
            Alert.alert('Network Error', 'Something went wrong while submitting the ticket. Check internet connection.');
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
                    {loading && !issuesLoaded ? ( // Show loader only if issues are not loaded yet
                        <ActivityIndicator size="large" color="#344955" />
                    ) : (
                        <Picker
                            selectedValue={selectedIssue}
                            onValueChange={(itemValue) => setSelectedIssue(itemValue)}
                            style={styles.picker}
                            enabled={isConnected !== false && !loading} // Disable picker if offline or currently loading
                        >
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
                    editable={isConnected !== false && !loading} // Disable input if offline or loading
                />

                <TouchableOpacity
                    style={styles.submitButton}
                    onPress={handleSubmit}
                    disabled={loading || !isConnected || !issuesLoaded} // Disable if loading, offline, or issues not loaded
                >
                    {loading ? (
                        <ActivityIndicator size="small" color="#fff" />
                    ) : (
                        <Text style={styles.submitText}>SUBMIT</Text>
                    )}
                </TouchableOpacity>

                {ticketNo !== '' && <Text style={styles.ticketText}>{ticketNo}</Text>}

                {/* Display offline message */}
                {isConnected === false && (
                    <View style={styles.offlineBanner}>
                        <Text style={styles.offlineText}>No Internet Connection. Turn on Internet.</Text>
                    </View>
                )}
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
    offlineBanner: {
        marginTop: 20,
        // backgroundColor: '#e74c3c',
        padding: 10,
        borderRadius: 8,
        alignItems: 'center',
    },
    offlineText: {
        color: '#ff4400ff',
        fontWeight: 'bold',
        fontSize: 14,
    },
});