import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ImageBackground,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Mail, Lock, Eye, EyeOff, Check } from 'lucide-react-native';

const webInputFocusReset =
  Platform.OS === 'web'
    ? ({
        outlineWidth: 0,
        outlineColor: 'transparent',
        boxShadow: 'none',
      } as const)
    : undefined;

const CustomTextField = ({
  label, hint, value, onChangeText, icon, isPassword, showPassword, setShowPassword,
}: {
  label: string;
  hint: string;
  value: string;
  onChangeText: (text: string) => void;
  icon: React.ReactNode;
  isPassword?: boolean;
  showPassword?: boolean;
  setShowPassword?: (val: boolean) => void;
}) => {
  return (
    <View style={styles.formGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={styles.inputShell}>
        <LinearGradient
          colors={[
            'rgba(255, 255, 255, 0.13)',
            'rgba(17, 46, 49, 0.55)',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.inputShellGradient}
        >
          <BlurView intensity={14} tint="light" style={styles.inputBlur}>
            <View style={styles.inputRow}>
              <View style={styles.inputIcon}>{icon}</View>
              <TextInput
                value={value}
                onChangeText={onChangeText}
                placeholder={hint}
                placeholderTextColor="rgba(223, 236, 236, 0.68)"
                secureTextEntry={isPassword && !showPassword}
                style={[styles.textInputRaw, webInputFocusReset]}
                autoCapitalize="none"
              />
              {isPassword && (
                <TouchableOpacity
                  onPress={() => setShowPassword?.(!showPassword)}
                  style={styles.inputSuffix}
                >
                  {showPassword ? (
                    <EyeOff color="#d2e9e6" size={20} />
                  ) : (
                    <Eye color="#d2e9e6" size={20} />
                  )}
                </TouchableOpacity>
              )}
            </View>
          </BlurView>
        </LinearGradient>
      </View>
    </View>
  );
};

export default function LoginScreen() {
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const router = useRouter();

  const handleLogin = async () => {
    setLoading(true);
    setError('');

    const result = await login(credentials, rememberMe);

    if (result.success) {
      if (!result.subscriptionActive) {
        router.replace('/subscription');
      } else if (result.role === 'admin') {
        router.replace('/modules');
      } else if (result.role === 'employee' || result.role === 'super_admin') {
        router.replace(result.role === 'super_admin' ? '/(panel)?module=super_admin' : '/(panel)');
      } else {
        router.replace('/login');
      }
    } else {
      setError(result?.message || 'Login failed');
    }
    setLoading(false);
  };

  return (
    <View style={styles.scaffold}>
      <ImageBackground
        source={require('../assets/images/login_baground.png')}
        style={StyleSheet.absoluteFillObject}
        resizeMode="cover"
      >
        <LinearGradient
          colors={['rgba(10, 24, 28, 0.58)', 'rgba(10, 24, 28, 0.66)']}
          style={StyleSheet.absoluteFillObject}
        />
      </ImageBackground>

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.cardWrapper}>
            <View style={styles.glassContainerShadow}>
              <LinearGradient
                colors={[
                  'rgba(8, 47, 52, 0.88)',
                  'rgba(28, 63, 66, 0.86)',
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.glassGradient}
              >
                <BlurView intensity={25} tint="light" style={styles.glassBlur}>
                  <View style={styles.formContent}>
                    {/* Header */}
                    <View style={styles.header}>
                      <Image
                        source={require('../assets/images/login_brand_logo.png')}
                        style={styles.logo}
                        resizeMode="contain"
                      />
                      <Text style={styles.subtitle}>
                        ENHANCE YOUR BUSINESS TO REACH NEW HEIGHTS
                      </Text>
                    </View>

                    {error ? (
                      <View style={styles.errorBox}>
                        <Text style={styles.errorText}>{error}</Text>
                      </View>
                    ) : null}

                    {/* Email */}
                    <CustomTextField
                      label="Enter Email"
                      hint="manager@restaurant.com"
                      value={credentials.email}
                      onChangeText={(t) => setCredentials({ ...credentials, email: t })}
                      icon={<Mail color="#d7e8e7" size={18} />}
                      isPassword={false}
                    />

                    {/* Password */}
                    <CustomTextField
                      label="Enter Password"
                      hint="Enter your password"
                      value={credentials.password}
                      onChangeText={(t) => setCredentials({ ...credentials, password: t })}
                      icon={<Lock color="#d7e8e7" size={18} />}
                      isPassword={true}
                      showPassword={showPassword}
                      setShowPassword={setShowPassword}
                    />

                    {/* Options Row */}
                    <View style={styles.optionsRow}>
                      <TouchableOpacity
                        style={styles.rememberRow}
                        onPress={() => setRememberMe(!rememberMe)}
                        activeOpacity={0.7}
                      >
                        <View
                          style={[
                            styles.checkboxBase,
                            rememberMe && styles.checkboxActive,
                          ]}
                        >
                          {!rememberMe && (
                            <LinearGradient
                              colors={['rgba(255, 255, 255, 0.1)', 'rgba(255, 255, 255, 0.05)']}
                              style={StyleSheet.absoluteFillObject}
                            />
                          )}
                          {rememberMe && <Check color="#fff" size={12} />}
                        </View>
                        <Text style={styles.rememberText}>Keep me signed in</Text>
                      </TouchableOpacity>

                      <TouchableOpacity>
                        <Text style={styles.resetText}>Reset password</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Login Button */}
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={handleLogin}
                      disabled={loading}
                      style={styles.loginBtnShadow}
                    >
                      <LinearGradient
                        colors={['#195c5b', '#0f3e3f']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.loginBtnGradient}
                      >
                        <Text style={styles.loginBtnText}>
                          {loading ? 'Logging in...' : 'Login'}
                        </Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                </BlurView>
              </LinearGradient>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  scaffold: {
    flex: 1,
    backgroundColor: '#163f42',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  cardWrapper: {
    width: '100%',
    maxWidth: 520,
  },
  glassContainerShadow: {
    borderRadius: 22,
    shadowColor: '#030e10',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.52,
    shadowRadius: 18,
    elevation: 12,
  },
  glassGradient: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(186, 220, 219, 0.44)',
    overflow: 'hidden',
  },
  glassBlur: {
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  formContent: {
    alignItems: 'stretch',
  },
  header: {
    alignItems: 'center',
    marginBottom: 18,
  },
  logo: {
    width: 150,
    height: 78,
    marginBottom: 10,
  },
  subtitle: {
    color: '#ecf3f3',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  errorBox: {
    backgroundColor: 'rgba(121, 36, 36, 0.44)',
    borderWidth: 1,
    borderColor: 'rgba(255, 170, 170, 0.55)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
    alignItems: 'center',
  },
  errorText: {
    color: '#ffd9d3',
    fontWeight: '600',
    textAlign: 'center',
    fontSize: 15,
  },
  formGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    color: '#f0f6f6',
    fontSize: 18,
    fontWeight: '500',
    marginBottom: 7,
  },
  inputShell: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(170, 208, 208, 0.5)',
    overflow: 'hidden',
    shadowColor: '#09181b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 3,
  },
  inputShellGradient: {
    borderRadius: 14,
  },
  inputBlur: {
    paddingHorizontal: 13,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 54,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInputRaw: {
    flex: 1,
    color: '#f2f8f8',
    fontSize: 17,
    paddingVertical: 14,
    paddingHorizontal: 2,
    margin: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  inputSuffix: {
    marginLeft: 10,
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 16,
    gap: 12,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxBase: {
    width: 16,
    height: 16,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginRight: 9,
  },
  checkboxActive: {
    borderColor: '#5ac2b5',
    backgroundColor: '#1c5353',
  },
  rememberText: {
    color: '#eaf5f3',
    fontSize: 16,
    fontWeight: '600',
  },
  resetText: {
    color: '#90e0d3',
    fontSize: 16,
    fontWeight: '700',
  },
  loginBtnShadow: {
    width: '100%',
    height: 56,
    borderRadius: 15,
    shadowColor: '#051012',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 14,
    elevation: 8,
  },
  loginBtnGradient: {
    flex: 1,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBtnText: {
    color: '#f2f8f8',
    fontSize: 34,
    fontWeight: '700',
    lineHeight: 36,
  },
});
