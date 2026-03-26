import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

interface GlassContainerProps {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  intensity?: number;
  tint?: 'light' | 'dark' | 'default';
  glowColor?: string;
  borderRadius?: number;
}

export const GlassContainer: React.FC<GlassContainerProps> = ({
  children,
  style,
  intensity = 38,
  tint = 'light',
  glowColor = 'rgba(107, 194, 192, 0.32)',
  borderRadius = 16,
}) => {
  return (
    <View style={[styles.wrapper, { borderRadius, shadowColor: glowColor }, style]}>
      <BlurView intensity={intensity} tint={tint} style={[styles.blurView, { borderRadius }]}>
        <LinearGradient
          colors={['rgba(255,255,255,0.32)', 'rgba(255,255,255,0.08)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.topShine}
        />
        <LinearGradient
          colors={['rgba(9, 43, 57, 0.08)', 'rgba(9, 43, 57, 0)']}
          start={{ x: 1, y: 1 }}
          end={{ x: 0, y: 0 }}
          style={styles.bottomShade}
        />
        <View style={[styles.innerBorder, { borderRadius, borderColor: glowColor }]}>
          {children}
        </View>
      </BlurView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 9,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  blurView: {
    flex: 1,
    overflow: 'hidden',
  },
  topShine: {
    ...StyleSheet.absoluteFillObject,
  },
  bottomShade: {
    ...StyleSheet.absoluteFillObject,
  },
  innerBorder: {
    flex: 1,
    borderWidth: 1,
    padding: 16,
  },
});
