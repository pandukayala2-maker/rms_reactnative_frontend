import React from 'react';
import { View, TextInput, StyleSheet, TextInputProps, ViewStyle, Text } from 'react-native';
import { BlurView } from 'expo-blur';

interface GlassInputProps extends TextInputProps {
  containerStyle?: ViewStyle | ViewStyle[];
  icon?: React.ReactNode;
  label?: string;
}

export const GlassInput: React.FC<GlassInputProps> = ({
  containerStyle,
  icon,
  label,
  ...props
}) => {
  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.inputWrapper}>
        <BlurView intensity={36} tint="light" style={styles.blurBg} />
        <View style={styles.inner}>
          {icon && <View style={styles.iconContainer}>{icon}</View>}
          <TextInput
            placeholderTextColor="rgba(66, 105, 117, 0.66)"
            style={[styles.input, icon ? { paddingLeft: 40 } : {}]}
            {...props}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    width: '100%',
  },
  label: {
    color: '#355b66',
    marginBottom: 6,
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputWrapper: {
    height: 52,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  blurBg: {
    ...StyleSheet.absoluteFillObject,
  },
  inner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    position: 'absolute',
    left: 12,
    zIndex: 1,
  },
  input: {
    flex: 1,
    height: '100%',
    color: '#1f4452',
    paddingHorizontal: 16,
    fontSize: 14,
    fontWeight: '600',
  },
});
