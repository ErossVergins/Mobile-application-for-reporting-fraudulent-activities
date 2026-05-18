import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ScrollView, ActivityIndicator,
} from 'react-native';
import { createUserWithEmailAndPassword, updateProfile, GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { Ionicons } from '@expo/vector-icons';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import Toast from '../components/Toast';

const PASSWORD_RULES = [
  { id: 'length',  label: 'Vismaz 8 rakstzīmes',              test: (p) => p.length >= 8 },
  { id: 'upper',   label: 'Vismaz 1 lielais burts (A–Z)',      test: (p) => /[A-Z]/.test(p) },
  { id: 'lower',   label: 'Vismaz 1 mazais burts (a–z)',       test: (p) => /[a-z]/.test(p) },
  { id: 'digit',   label: 'Vismaz 1 cipars (0–9)',             test: (p) => /[0-9]/.test(p) },
  { id: 'special', label: 'Vismaz 1 speciālais simbols (!@#$)', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

function getStrength(password) {
  return PASSWORD_RULES.filter(r => r.test(password)).length;
}

export default function Register({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (type, message) => setToast({ type, message });

  const handleRegister = async () => {
    if (!name || !email || !password || !confirmPassword) {
      showToast('error', 'Lūdzu aizpildiet visus laukus');
      return;
    }
    if (password !== confirmPassword) {
      showToast('error', 'Paroles nesakrīt');
      return;
    }
    if (getStrength(password) < 5) {
      showToast('warning', 'Parole neatbilst drošības prasībām — pārbaudiet prasību sarakstu');
      return;
    }
    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCredential.user, { displayName: name });
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        name, email, role: 'user', createdAt: new Date(),
      });
      showToast('success', 'Konts izveidots veiksmīgi!');
    } catch (error) {
      let msg = 'Reģistrācija neizdevās';
      if (error.code === 'auth/email-already-in-use') msg = 'Šis e-pasts jau ir reģistrēts';
      if (error.code === 'auth/invalid-email') msg = 'Nepareizs e-pasta formāts';
      if (error.code === 'auth/weak-password') msg = 'Parole ir pārāk vāja';
      showToast('error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const userInfo = await GoogleSignin.signIn();

      const idToken = userInfo?.data?.idToken ?? userInfo?.idToken;

      if (!idToken) {
        showToast('error', 'Google autorizācijas kļūda');
        return;
      }

      const credential = GoogleAuthProvider.credential(idToken);
      const userCred = await signInWithCredential(auth, credential);

      await setDoc(doc(db, 'users', userCred.user.uid), {
        name: userCred.user.displayName || 'Lietotājs',
        email: userCred.user.email,
        role: 'user',
        createdAt: new Date(),
      }, { merge: true });

    } catch (error) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        // Lietotājs aizvēra logu
      } else if (error.code === statusCodes.IN_PROGRESS) {
        showToast('error', 'Ielogošanās jau notiek');
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        showToast('error', 'Google Play Services nav pieejams');
      } else {
        console.error('Google login error:', error);
        showToast('error', 'Google reģistrācija neizdevās');
      }
    } finally {
      setLoading(false);
    }
  };

  const strength = getStrength(password);
  const strengthColor = strength <= 1 ? '#EF4444' : strength <= 3 ? '#F59E0B' : '#22C55E';
  const strengthLabel = strength <= 1 ? 'Vāja' : strength <= 3 ? 'Vidēja' : strength === 5 ? 'Spēcīga' : 'Laba';

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      {toast && (
        <Toast type={toast.type} message={toast.message} onHide={() => setToast(null)} />
      )}
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.logoContainer}>
          <View style={styles.logoCircle}>
            <Ionicons name="shield" size={40} color="#CC0000" />
          </View>
        </View>

        <Text style={styles.title}>Izveidot kontu</Text>
        <Text style={styles.subtitle}>Pievienojies kopienai pret krāpniecību</Text>

        <Text style={styles.label}>Vārds</Text>
        <View style={styles.inputContainer}>
          <Ionicons name="person-outline" size={20} color="#999" style={styles.inputIcon} />
          <TextInput style={styles.input} placeholder="Tavs vārds" placeholderTextColor="#999" value={name} onChangeText={setName} />
        </View>

        <Text style={styles.label}>E-pasts</Text>
        <View style={styles.inputContainer}>
          <Ionicons name="mail-outline" size={20} color="#999" style={styles.inputIcon} />
          <TextInput style={styles.input} placeholder="tavs@epasts.lv" placeholderTextColor="#999" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        </View>

        <Text style={styles.label}>Parole</Text>
        <View style={[styles.inputContainer, passwordFocused && { borderColor: '#CC0000' }]}>
          <Ionicons name="lock-closed-outline" size={20} color="#999" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor="#999"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            onFocus={() => setPasswordFocused(true)}
            onBlur={() => setPasswordFocused(false)}
          />
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#999" />
          </TouchableOpacity>
        </View>

        {(password.length > 0 || passwordFocused) && (
          <View style={styles.strengthBox}>
            <View style={styles.strengthBarRow}>
              {[1,2,3,4,5].map(i => (
                <View key={i} style={[styles.strengthSegment, { backgroundColor: i <= strength ? strengthColor : '#e8e8e8' }]} />
              ))}
              {password.length > 0 && (
                <Text style={[styles.strengthLabelText, { color: strengthColor }]}>{strengthLabel}</Text>
              )}
            </View>
            <View style={styles.rulesList}>
              {PASSWORD_RULES.map(rule => {
                const passed = rule.test(password);
                return (
                  <View key={rule.id} style={styles.ruleRow}>
                    <Ionicons name={passed ? 'checkmark-circle' : 'ellipse-outline'} size={14} color={passed ? '#22C55E' : '#ccc'} style={{ marginRight: 6 }} />
                    <Text style={[styles.ruleText, passed && { color: '#444' }]}>{rule.label}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        <Text style={styles.label}>Apstiprināt paroli</Text>
        <View style={styles.inputContainer}>
          <Ionicons name="lock-closed-outline" size={20} color="#999" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor="#999"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showConfirm}
          />
          <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)} style={styles.eyeBtn}>
            <Ionicons name={showConfirm ? 'eye-off-outline' : 'eye-outline'} size={20} color="#999" />
          </TouchableOpacity>
        </View>
        {confirmPassword.length > 0 && (
          <Text style={{ color: password === confirmPassword ? '#22C55E' : '#EF4444', fontSize: 12, fontWeight: '600', marginTop: -8, marginBottom: 12, marginLeft: 4 }}>
            {password === confirmPassword ? '✓ Paroles sakrīt' : '✗ Paroles nesakrīt'}
          </Text>
        )}

        <TouchableOpacity style={[styles.primaryButton, loading && { opacity: 0.7 }]} onPress={handleRegister} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryButtonText}>Reģistrēties</Text>}
        </TouchableOpacity>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>vai</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity style={[styles.googleButton, loading && { opacity: 0.6 }]} onPress={handleGoogleLogin} disabled={loading}>
          <Ionicons name="logo-google" size={20} color="#EA4335" style={{ marginRight: 10 }} />
          <Text style={styles.googleButtonText}>Turpināt ar Google</Text>
        </TouchableOpacity>

        <View style={styles.bottomRow}>
          <Text style={styles.bottomText}>Jau ir konts? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.linkText}>Ienākt</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scrollContent: { flexGrow: 1, paddingHorizontal: 28, paddingTop: 60, paddingBottom: 40 },
  logoContainer: { alignItems: 'center', marginBottom: 20 },
  logoCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#FFE5E5', justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 28, fontWeight: '800', color: '#1a1a2e', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 15, color: '#666', textAlign: 'center', marginBottom: 30 },
  label: { fontSize: 14, fontWeight: '600', color: '#1a1a2e', marginBottom: 8 },
  inputContainer: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: '#e0e0e0', borderRadius: 12, paddingHorizontal: 14, marginBottom: 14, backgroundColor: '#fafafa' },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, height: 52, fontSize: 15, color: '#1a1a2e' },
  eyeBtn: { padding: 4 },
  strengthBox: { backgroundColor: '#fafafa', borderRadius: 12, borderWidth: 1, borderColor: '#ececec', padding: 14, marginBottom: 14, marginTop: -4 },
  strengthBarRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 10 },
  strengthSegment: { flex: 1, height: 5, borderRadius: 3 },
  strengthLabelText: { fontSize: 12, fontWeight: '700', marginLeft: 6, minWidth: 52 },
  rulesList: { gap: 6 },
  ruleRow: { flexDirection: 'row', alignItems: 'center' },
  ruleText: { fontSize: 12, color: '#bbb' },
  primaryButton: { backgroundColor: '#CC0000', borderRadius: 12, height: 54, justifyContent: 'center', alignItems: 'center', marginTop: 8, marginBottom: 24 },
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  divider: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#e0e0e0' },
  dividerText: { marginHorizontal: 12, color: '#999', fontSize: 14 },
  googleButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#e0e0e0', borderRadius: 12, height: 54, marginBottom: 28, backgroundColor: '#fff' },
  googleButtonText: { fontSize: 15, fontWeight: '600', color: '#333' },
  bottomRow: { flexDirection: 'row', justifyContent: 'center' },
  bottomText: { color: '#666', fontSize: 14 },
  linkText: { color: '#CC0000', fontSize: 14, fontWeight: '600' },
});