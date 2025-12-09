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
    Linking
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../AppNavigator';
import { Picker } from '@react-native-picker/picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DeviceInfo from 'react-native-device-info';
import NetInfo from '@react-native-community/netinfo';
import Geolocation from 'react-native-geolocation-service';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';

type Props = NativeStackScreenProps<RootStackParamList, 'Submit'>;

const SubmitTicket: React.FC<Props> = ({ route }) => {
    const { instrument } = route.params;

    const [issueOptions, setIssueOptions] = useState<string[]>(['Select an issue']);
    const [selectedIssue, setSelectedIssue] = useState('Select an issue');
    const [remarks, setRemarks] = useState('');
    const [ticketNo, setTicketNo] = useState('');
    const [loading, setLoading] = useState(false);
    const [isConnected, setIsConnected] = useState<boolean | null>(null);
    const [issuesLoaded, setIssuesLoaded] = useState(false);
    const [currentLocation, setCurrentLocation] = useState<{
        latitude: number | null;
        longitude: number | null;
    }>({ latitude: null, longitude: null });
    const [locationStatus, setLocationStatus] = useState('Checking location...');

    // Location permission check
    const checkLocationPermission = async () => {
        const permission = Platform.OS === 'ios' 
            ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE 
            : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;

        try {
            const status = await check(permission);
            return status === RESULTS.GRANTED;
        } catch (error) {
            console.error('Permission check error:', error);
            return false;
        }
    };

    // Request location permission
    const requestLocationPermission = async () => {
        const permission = Platform.OS === 'ios' 
            ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE 
            : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;

        try {
            const status = await request(permission);
            return status === RESULTS.GRANTED;
        } catch (error) {
            console.error('Permission request error:', error);
            return false;
        }
    };

    // Get current location with auto-retry
    const getCurrentLocation = async (retryCount = 0): Promise<boolean> => {
        setLocationStatus('Fetching location...');
        
        try {
            const hasPermission = await checkLocationPermission();
            if (!hasPermission) {
                const granted = await requestLocationPermission();
                if (!granted) {
                    setLocationStatus('Permission denied');
                    return false;
                }
            }

            const position = await new Promise<Geolocation.GeoPosition>((resolve, reject) => {
                Geolocation.getCurrentPosition(
                    resolve,
                    reject,
                    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
                );
            });

            setCurrentLocation({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
            });
            setLocationStatus('Location acquired');
            return true;
        } catch (error) {
            console.error('Location error:', error);
            if (retryCount < 2) {
                return getCurrentLocation(retryCount + 1);
            }
            setLocationStatus('Failed to get location');
            return false;
        }
    };

    // Watch for location changes
    const startWatchingLocation = () => {
        return Geolocation.watchPosition(
            (position) => {
                setCurrentLocation({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                });
                setLocationStatus('Location updated');
            },
            (error) => {
                console.error('Location watch error:', error);
                setLocationStatus('Location unavailable');
            },
            { enableHighAccuracy: true, distanceFilter: 10, useSignificantChanges: true }
        );
    };

    // Existing fetchIssues function remains unchanged
    const fetchIssues = useCallback(async () => {
        if (issuesLoaded) return;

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
                setIssuesLoaded(true);
            } else {
                Alert.alert('Error', data.message || 'Failed to fetch issues');
            }
        } catch (error) {
            console.error('Failed to fetch issues:', error);
            Alert.alert('Network Error', 'Failed to fetch issues. Check your internet connection.');
        } finally {
            setLoading(false);
        }
    }, [instrument.Instrument_code, issuesLoaded]);

    useEffect(() => {
        // Initial network check
        NetInfo.fetch().then(state => {
            setIsConnected(state.isConnected);
            if (state.isConnected) {
                fetchIssues();
            } else {
                if (!issuesLoaded) {
                    Alert.alert(
                        'No Internet Connection',
                        'Please check your internet connection to load issues. Click OK to retry.',
                        [{ text: 'OK', onPress: fetchIssues }]
                    );
                }
            }
        });

        // Network state subscription
        const unsubscribe = NetInfo.addEventListener(state => {
            const wasConnected = isConnected;
            setIsConnected(state.isConnected);

            if (state.isConnected && !wasConnected && !issuesLoaded) {
                fetchIssues();
            }
        });

        // Initial location fetch
        getCurrentLocation();

        // Start watching location
        const watchId = startWatchingLocation();

        return () => {
            unsubscribe();
            Geolocation.clearWatch(watchId);
        };
    }, [fetchIssues, isConnected, issuesLoaded]);

    const handleSubmit = async () => {
        if (!isConnected) {
            Alert.alert(
                'No Internet Connection',
                'You are currently offline. Please connect to the internet to submit the ticket.',
                [{ text: 'OK' }]
            );
            return;
        }

        // Check if we have location
        if (!currentLocation.latitude) {
            const success = await getCurrentLocation();
            if (!success) {
                Alert.alert(
                    'Location Required',
                    'Please enable location services to submit a ticket',
                    [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Retry', onPress: handleSubmit },
                        { text: 'Open Settings', onPress: () => Linking.openSettings() }
                    ]
                );
                return;
            }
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

            const [dist_code, labcode, user_id] = await Promise.all([
                AsyncStorage.getItem('dist_code'),
                AsyncStorage.getItem('lab_code'),
                AsyncStorage.getItem('user_id')
            ]);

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
                user_id,
                date: new Date().toISOString().split('T')[0],
                time: new Date().toTimeString().split(' ')[0],
                device_name: await DeviceInfo.getDeviceName(),
                android_id: await DeviceInfo.getAndroidId(),
                latitude: currentLocation.latitude?.toString(),
                longitude: currentLocation.longitude?.toString()
            };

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
                setTicketNo(`✅ Ticket Generated: ${data.id}`);
                Alert.alert('Success', 'Ticket submitted successfully');
                setSelectedIssue('Select an issue');
                setRemarks('');
            } else {
                throw new Error(data.message || 'Failed to submit ticket');
            }
        } catch (error) {
            console.error('Submission error:', error);
            Alert.alert('Error', error.message || 'Failed to submit ticket. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        
    
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
            {/* Toolbar */}
            <View style={styles.toolbar}>
            <Text style={styles.title}>Instruments Details</Text>
            </View>
        <ScrollView contentContainerStyle={styles.container}>
            <View style={styles.innerWrapper}>
                <Text style={styles.instrumentName}>{instrument.Instrument_name}</Text>
                <Text style={styles.instrumentMake}>{instrument.Make}</Text>

                {/* Location status with refresh button */}
                <View style={styles.locationContainer}>
                    <Text style={[
                        styles.helperText,
                        currentLocation.latitude ? styles.locationSuccess : styles.locationError
                    ]}>
                        {locationStatus}
                        {currentLocation.latitude && ` (${currentLocation.latitude.toFixed(5)}, ${currentLocation.longitude?.toFixed(5)})`}
                    </Text>
                    <TouchableOpacity
                        onPress={() => getCurrentLocation()}
                        style={styles.refreshButton}
                    >
                        <Text style={styles.refreshIcon}>⟳</Text>
                    </TouchableOpacity>
                </View>

                {/* Rest of your existing UI remains exactly the same */}
                <Text style={styles.label}>Select Issue</Text>
                <View style={styles.pickerWrapper}>
                    {loading && !issuesLoaded ? (
                        <ActivityIndicator size="large" color="#344955" />
                    ) : (
                        <Picker
                            selectedValue={selectedIssue}
                            onValueChange={(itemValue) => setSelectedIssue(itemValue)}
                            style={styles.picker}
                            enabled={isConnected !== false && !loading}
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
                    editable={isConnected !== false && !loading}
                />

                <TouchableOpacity
                    style={[
                        styles.submitButton,
                        (loading || !isConnected || !issuesLoaded || !currentLocation.latitude) && styles.disabledButton
                    ]}
                    onPress={handleSubmit}
                    disabled={loading || !isConnected || !issuesLoaded || !currentLocation.latitude}
                >
                    {loading ? (
                        <ActivityIndicator size="small" color="#fff" />
                    ) : (
                        <Text style={styles.submitText}>SUBMIT</Text>
                    )}
                </TouchableOpacity>

                {ticketNo !== '' && <Text style={styles.ticketText}>{ticketNo}</Text>}

                {isConnected === false && (
                    <View style={styles.offlineBanner}>
                        <Text style={styles.offlineText}>No Internet Connection. Turn on Internet.</Text>
                    </View>
                )}
            </View>
        </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safeArea: {
    flex: 1,
  },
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
        marginBottom: 6,
    },
    locationContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    refreshButton: {
        marginLeft: 8,
        padding: 4,
    },
    refreshIcon: {
        fontSize: 16,
        color: '#3498db',
    },
    locationSuccess: {
        color: '#2ecc71',
    },
    locationError: {
        color: '#e74c3c',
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
        backgroundColor: '#f9AA33',
        paddingVertical: 14,
        marginTop: 24,
        borderRadius: 8,
        alignItems: 'center',
    },
    disabledButton: {
        opacity: 0.6,
    },
    submitText: {
        color: '#ffffffff',
        fontSize: 16,
        fontWeight: 'bold',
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
        padding: 10,
        borderRadius: 8,
        alignItems: 'center',
    },
    offlineText: {
        color: '#ff4400ff',
        fontWeight: 'bold',
        fontSize: 14,
    },
    title: {
    fontSize: 18,
    color: '#ffffff',
    },
    toolbar: {
    flexDirection: 'row',
    backgroundColor: '#344955',
    padding: 20,
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 4,
  },

});

export default SubmitTicket;