import React, { useState, useEffect } from 'react';
import { View, Text, Button, Alert, Platform, Linking, StyleSheet } from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';

const LocationScreen = () => {
  const [currentLocation, setCurrentLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState('Checking location...');
  const [isLoading, setIsLoading] = useState(false);

  // Permission types by platform
  const locationPermission = Platform.select({
    ios: PERMISSIONS.IOS.LOCATION_WHEN_IN_USE,
    android: PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
  });

  useEffect(() => {
    checkAndRequestLocationPermission();
  }, []);

  const checkAndRequestLocationPermission = async () => {
    setIsLoading(true);
    try {
      const permissionStatus = await check(locationPermission);
      handlePermissionStatus(permissionStatus);
    } catch (error) {
      console.error('Permission check error:', error);
      setLocationStatus('Error checking permissions');
      Alert.alert('Error', 'Failed to check location permissions');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePermissionStatus = async (status) => {
    switch (status) {
      case RESULTS.UNAVAILABLE:
        setLocationStatus('Location services unavailable');
        showAlert(
          'Location Unavailable',
          'Your device does not support location services'
        );
        break;
      case RESULTS.DENIED:
        setLocationStatus('Permission denied. Requesting...');
        await requestLocationPermission();
        break;
      case RESULTS.LIMITED:
        setLocationStatus('Limited access');
        fetchLocation();
        break;
      case RESULTS.GRANTED:
        setLocationStatus('Permission granted');
        fetchLocation();
        break;
      case RESULTS.BLOCKED:
        setLocationStatus('Permission blocked');
        showSettingsAlert();
        break;
      default:
        setLocationStatus('Unknown permission status');
    }
  };

  const requestLocationPermission = async () => {
    try {
      const result = await request(locationPermission);
      if (result === RESULTS.GRANTED) {
        fetchLocation();
      } else {
        setLocationStatus('Permission denied');
        showAlert(
          'Permission Required',
          'Location access is needed for this feature'
        );
      }
    } catch (error) {
      console.error('Permission request error:', error);
      setLocationStatus('Error requesting permission');
    }
  };

  const fetchLocation = () => {
    setIsLoading(true);
    setLocationStatus('Fetching location...');
    
    Geolocation.getCurrentPosition(
      (position) => {
        setCurrentLocation(position.coords);
        setLocationStatus('Location updated');
        console.log('Location:', position.coords);
        setIsLoading(false);
      },
      (error) => {
        console.error('Location error:', error);
        handleLocationError(error);
        setIsLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
        distanceFilter: 10,
      }
    );
  };

  const handleLocationError = (error) => {
    let errorMessage = 'Failed to get location';
    
    switch (error.code) {
      case error.PERMISSION_DENIED:
        errorMessage = 'Location permission denied';
        break;
      case error.POSITION_UNAVAILABLE:
        errorMessage = 'Location services unavailable';
        break;
      case error.TIMEOUT:
        errorMessage = 'Location request timed out';
        break;
    }

    setLocationStatus(errorMessage);
    showAlert('Location Error', errorMessage);
  };

  const showAlert = (title, message) => {
    Alert.alert(title, message, [{ text: 'OK' }]);
  };

  const showSettingsAlert = () => {
    Alert.alert(
      'Permission Required',
      'Please enable location permissions in settings',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: openAppSettings },
      ]
    );
  };

  const openAppSettings = () => {
    Linking.openSettings().catch(() => {
      Linking.openURL(Platform.OS === 'ios' ? 'app-settings:' : 'android.settings.LOCATION_SOURCE_SETTINGS');
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Current Location</Text>
      
      {currentLocation ? (
        <>
          <Text style={styles.coordinate}>
            Latitude: {currentLocation.latitude.toFixed(6)}
          </Text>
          <Text style={styles.coordinate}>
            Longitude: {currentLocation.longitude.toFixed(6)}
          </Text>
        </>
      ) : (
        <Text style={styles.coordinate}>No location data</Text>
      )}
      
      <Text style={styles.status}>Status: {locationStatus}</Text>
      
      <Button
        title={isLoading ? "Loading..." : "Refresh Location"}
        onPress={checkAndRequestLocationPermission}
        disabled={isLoading}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  coordinate: {
    fontSize: 16,
    marginBottom: 10,
  },
  status: {
    fontSize: 14,
    marginVertical: 20,
    color: '#666',
    textAlign: 'center',
  },
});

export default LocationScreen;