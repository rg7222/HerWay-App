import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, Alert,
} from 'react-native';
import { TextInput, Checkbox, ActivityIndicator } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../hooks/useAuth';
import { Colors, Typography, Spacing, BorderRadius } from '../constants/theme';

interface SignUpScreenProps {
  onNavigateToLogin: () => void;
}

export default function SignUpScreen({ onNavigateToLogin }: SignUpScreenProps) {
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isFemale, setIsFemale] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSignUp = async () => {
    if (!fullName || !email || !password) {
      Alert.alert('Missing Fields', 'Please fill in all required fields.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Password Mismatch', 'Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters.');
      return;
    }
    if (!isFemale) {
      Alert.alert(
        'Verification Required',
        'HerWay is a women-only community. Please confirm you identify as female to continue.'
      );
      return;
    }
    if (!agreedToTerms) {
      Alert.alert('Terms Required', 'Please agree to the terms of service.');
      return;
    }

    setLoading(true);
    const { error } = await signUp(email.trim(), password, fullName.trim());
    setLoading(false);

    if (error) {
      Alert.alert('Sign Up Failed', error);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scroll} bounces={false}>
        <LinearGradient
          colors={[Colors.secondary, Colors.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <TouchableOpacity style={styles.backButton} onPress={onNavigateToLogin}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Join HerWay</Text>
          <Text style={styles.headerSub}>A safe space for women travelers</Text>
        </LinearGradient>

        <View style={styles.form}>
          <TextInput
            label="Full Name *"
            value={fullName}
            onChangeText={setFullName}
            mode="outlined"
            style={styles.input}
            outlineColor={Colors.border}
            activeOutlineColor={Colors.primary}
            left={<TextInput.Icon icon="account-outline" color={Colors.textSecondary} />}
          />

          <TextInput
            label="Email *"
            value={email}
            onChangeText={setEmail}
            mode="outlined"
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
            outlineColor={Colors.border}
            activeOutlineColor={Colors.primary}
            left={<TextInput.Icon icon="email-outline" color={Colors.textSecondary} />}
          />

          <TextInput
            label="Password *"
            value={password}
            onChangeText={setPassword}
            mode="outlined"
            secureTextEntry={!showPassword}
            style={styles.input}
            outlineColor={Colors.border}
            activeOutlineColor={Colors.primary}
            left={<TextInput.Icon icon="lock-outline" color={Colors.textSecondary} />}
            right={
              <TextInput.Icon
                icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                onPress={() => setShowPassword(!showPassword)}
                color={Colors.textSecondary}
              />
            }
          />

          <TextInput
            label="Confirm Password *"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            mode="outlined"
            secureTextEntry={!showPassword}
            style={styles.input}
            outlineColor={Colors.border}
            activeOutlineColor={Colors.primary}
            left={<TextInput.Icon icon="lock-check-outline" color={Colors.textSecondary} />}
          />

          {/* Gender self-declaration */}
          <View style={styles.checkCard}>
            <View style={styles.checkRow}>
              <Checkbox.Android
                status={isFemale ? 'checked' : 'unchecked'}
                onPress={() => setIsFemale(!isFemale)}
                color={Colors.primary}
              />
              <View style={styles.checkTextContainer}>
                <Text style={styles.checkLabel}>I identify as female</Text>
                <Text style={styles.checkSub}>
                  HerWay is a women-only community for safety and trust
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.checkRow2}>
            <Checkbox.Android
              status={agreedToTerms ? 'checked' : 'unchecked'}
              onPress={() => setAgreedToTerms(!agreedToTerms)}
              color={Colors.primary}
            />
            <Text style={styles.termsText}>
              I agree to the{' '}
              <Text style={styles.termsLink}>Terms of Service</Text>
              {' '}and{' '}
              <Text style={styles.termsLink}>Privacy Policy</Text>
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSignUp}
            disabled={loading}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={[Colors.primary, Colors.secondary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.buttonGradient}
            >
              {loading ? (
                <ActivityIndicator color={Colors.white} />
              ) : (
                <Text style={styles.buttonText}>Create Account</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.loginRow}>
            <Text style={styles.loginText}>Already have an account? </Text>
            <TouchableOpacity onPress={onNavigateToLogin}>
              <Text style={styles.loginLink}>Sign in</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1 },
  header: {
    paddingTop: 60,
    paddingBottom: 40,
    paddingHorizontal: Spacing.lg,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  backButton: { marginBottom: Spacing.md },
  backText: { color: Colors.white, fontSize: 16, fontWeight: '500' },
  headerTitle: { ...Typography.h2, color: Colors.white, fontSize: 28 },
  headerSub: { ...Typography.body, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  form: { padding: Spacing.lg, paddingTop: Spacing.xl },
  input: { marginBottom: Spacing.md, backgroundColor: Colors.surface },
  checkCard: {
    backgroundColor: Colors.surfaceVariant,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
  },
  checkRow: { flexDirection: 'row', alignItems: 'center' },
  checkRow2: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.xl,
    flexWrap: 'wrap',
  },
  checkTextContainer: { flex: 1, marginLeft: 4 },
  checkLabel: { ...Typography.body, fontWeight: '600', color: Colors.text },
  checkSub: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  termsText: { ...Typography.bodySmall, color: Colors.textSecondary, flex: 1 },
  termsLink: { color: Colors.primary, fontWeight: '600' },
  button: { borderRadius: BorderRadius.full, overflow: 'hidden' },
  buttonGradient: { paddingVertical: 16, alignItems: 'center' },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { ...Typography.button, color: Colors.white, fontSize: 17 },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.lg,
  },
  loginText: { ...Typography.body, color: Colors.textSecondary },
  loginLink: { ...Typography.body, color: Colors.primary, fontWeight: '600' },
});
