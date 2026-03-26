import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useAuth } from '../src/context/AuthContext';
import { GlassContainer } from '../src/components/ui/GlassContainer';
import { GlassButton } from '../src/components/ui/GlassButton';
import { LinearGradient } from 'expo-linear-gradient';
import { AlertTriangle } from 'lucide-react-native';

export default function SubscriptionScreen() {
  const { logout } = useAuth();

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#eef3f7', '#f7fafc']} style={StyleSheet.absoluteFillObject} />

      <GlassContainer intensity={50} tint="light" style={styles.card} glowColor="rgba(255, 0, 0, 0.1)">
        <View style={styles.iconWrap}>
          <AlertTriangle color="#d32f2f" size={48} />
        </View>
        <Text style={styles.title}>Subscription Required</Text>
        <Text style={styles.subtitle}>
          Your subscription is inactive. Please renew your subscription to continue using the application.
        </Text>
        <GlassButton
          title="Logout"
          onPress={logout}
          colors={['#fff', '#f0f0f0']}
          textStyle={{ color: '#54697f', fontSize: 16, fontWeight: '600' }}
        />
      </GlassContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    padding: 32,
    alignItems: 'center',
  },
  iconWrap: {
    backgroundColor: 'rgba(211, 47, 47, 0.1)',
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#132a3f',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#54697f',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
});
