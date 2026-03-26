import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';

const getDefaultProtectedRoute = (authRole: string | null, subscriptionActive: boolean) => {
  if (!subscriptionActive) return '/subscription';
  if (authRole === 'admin') return '/modules';
  if (authRole === 'super_admin') return '/(panel)?module=super_admin';
  if (authRole === 'employee') return '/(panel)';
  return '/login';
};

export default function Index() {
  const { isAuthenticated, loading, authRole, subscriptionActive } = useAuth();

  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated) {
        router.replace('/login');
      } else {
        router.replace(getDefaultProtectedRoute(authRole, subscriptionActive));
      }
    }
  }, [isAuthenticated, loading, authRole, subscriptionActive]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#ffffff" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
