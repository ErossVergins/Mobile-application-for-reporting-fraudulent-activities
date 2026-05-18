import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ScrollView, ActivityIndicator,
} from 'react-native';
import { signInWithEmailAndPassword, GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { Ionicons } from '@expo/vector-icons';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import Toast from '../components/Toast';

GoogleSignin.configure({
  webClientId: '785598252304-sj9r5sk6u0d97br08d4gm7mb53lc9m44.apps.googleusercontent.com',
});

export default function Login({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (type, message) => setToast({ type, message });

  const handleLogin = async () => {
    if (!email || !password) {
      showToast('error', 'Lūdzu aizpildiet visus laukus');
      return;
    }
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      let msg = 'Ielogošanās neizdevās';
      if (error.code === 'auth/user-not-found') msg = 'Lietotājs ar šo e-pastu nav atrasts';
      if (error.code === 'auth/wrong-password') msg = 'Nepareiza parole';
      if (error.code === 'auth/invalid-email') msg = 'Nepareizs e-pasta formāts';
      if (error.code === 'auth/too-many-requests') msg = 'Pārāk daudz mēģinājumu. Mēģiniet vēlāk';
      if (error.code === 'auth/invalid-credential') msg = 'Nepareizs e-pasts vai parole';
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
      
      // Atbalsta gan jauno gan veco API formātu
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
        // Lietotājs aizvēra logu — nekas
      } else if (error.code === statusCodes.IN_PROGRESS) {
        showToast('error', 'Ielogošanās jau notiek');
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        showToast('error', 'Google Play Services nav pieejams');
      } else {
        console.error('Google login error:', error);
        showToast('error', 'Google ielogošanās neizdevās');
      }
    } finally {
      setLoading(false);
    }
  };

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

        <Text style={styles.title}>Krāpnieku reģistrs</Text>
        <Text style={styles.subtitle}>Aizsargā sevi un citus no krāpniekiem</Text>

        <Text style={styles.label}>E-pasts</Text>
        <View style={styles.inputContainer}>
          <Ionicons name="mail-outline" size={20} color="#999" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="tavs@epasts.lv"
            placeholderTextColor="#999"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <Text style={styles.label}>Parole</Text>
        <View style={styles.inputContainer}>
          <Ionicons name="lock-closed-outline" size={20} color="#999" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor="#999"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
          />
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#999" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, loading && { opacity: 0.7 }]}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryButtonText}>Ienākt</Text>}
        </TouchableOpacity>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>vai</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity
          style={[styles.googleButton, loading && { opacity: 0.6 }]}
          onPress={handleGoogleLogin}
          disabled={loading}
        >
          <Ionicons name="logo-google" size={20} color="#EA4335" style={{ marginRight: 10 }} />
          <Text style={styles.googleButtonText}>Turpināt ar Google</Text>
        </TouchableOpacity>

        <View style={styles.bottomRow}>
          <Text style={styles.bottomText}>Nav konta? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={styles.linkText}>Reģistrēties</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scrollContent: { flexGrow: 1, paddingHorizontal: 28, paddingTop: 80, paddingBottom: 40 },
  logoContainer: { alignItems: 'center', marginBottom: 24 },
  logoCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#FFE5E5', justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 28, fontWeight: '800', color: '#1a1a2e', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 15, color: '#666', textAlign: 'center', marginBottom: 36 },
  label: { fontSize: 14, fontWeight: '600', color: '#1a1a2e', marginBottom: 8 },
  inputContainer: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: '#e0e0e0', borderRadius: 12, paddingHorizontal: 14, marginBottom: 18, backgroundColor: '#fafafa' },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, height: 52, fontSize: 15, color: '#1a1a2e' },
  eyeBtn: { padding: 4 },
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