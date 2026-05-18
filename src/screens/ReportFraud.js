import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, SafeAreaView,
  ActivityIndicator, StatusBar, Image,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, db } from '../firebase/config';
import * as ImagePicker from 'expo-image-picker';
import Toast from '../components/Toast';

const FRAUD_TYPES = [
  'Krāpšana internetā',
  'Telefona krāpšana',
  'SMS krāpšana',
  'E-pasta krāpšana',
  'Investīciju krāpšana',
  'Cits',
];

export default function ReportFraud({ navigation }) {
  const [fraudType, setFraudType] = useState('');
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [images, setImages] = useState([]); // lokālie URI pirms augšupielādes
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [toast, setToast] = useState(null);

  const showToast = (type, message) => setToast({ type, message });

  // Izvēlēties attēlus no galerijas
  const pickImages = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showToast('error', 'Nepieciešama atļauja piekļūt galerijām');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.7,
      selectionLimit: 5,
    });

    if (!result.canceled && result.assets.length > 0) {
      const newImages = result.assets.map(a => a.uri);
      setImages(prev => [...prev, ...newImages].slice(0, 5)); // max 5 attēli
    }
  };

  // Uzfotografēt
  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      showToast('error', 'Nepieciešama atļauja piekļūt kamerai');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.7,
    });

    if (!result.canceled && result.assets.length > 0) {
      setImages(prev => [...prev, result.assets[0].uri].slice(0, 5));
    }
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  // Augšupielādē attēlu Firebase Storage
  const uploadImage = async (uri) => {
    const storage = getStorage();
    const filename = `reports/${auth.currentUser.uid}/${Date.now()}_${Math.random().toString(36).substr(2, 9)}.jpg`;
    const storageRef = ref(storage, filename);

    const response = await fetch(uri);
    const blob = await response.blob();
    await uploadBytes(storageRef, blob);
    return await getDownloadURL(storageRef);
  };

  const handleSubmit = async () => {
    if (!fraudType || !description) {
      showToast('error', 'Lūdzu aizpildiet obligātos laukus — krāpšanas veids un apraksts');
      return;
    }
    if (!confirmed) {
      showToast('warning', 'Lūdzu apstipriniet, ka sniegtā informācija ir patiesa');
      return;
    }

    setLoading(true);
    try {
      let imageUrls = [];

      // Augšupielādē attēlus ja ir
      if (images.length > 0) {
        setUploadProgress(`Augšupielādē attēlus (0/${images.length})...`);
        for (let i = 0; i < images.length; i++) {
          setUploadProgress(`Augšupielādē attēlus (${i + 1}/${images.length})...`);
          const url = await uploadImage(images[i]);
          imageUrls.push(url);
        }
      }

      setUploadProgress('Saglabā ziņojumu...');

      await addDoc(collection(db, 'reports'), {
        fraudType,
        phone: phone || null,
        email: email || null,
        fraudsterName: name || null,
        amount: parseFloat(amount) || 0,
        description,
        imageUrls,
        status: 'pending',
        userId: auth.currentUser.uid,
        userEmail: auth.currentUser.email,
        createdAt: serverTimestamp(),
        views: 0,
      });

      showToast('success', 'Ziņojums iesniegts! Gaidiet admina verificēšanu.');
      setTimeout(() => navigation.goBack(), 2000);
    } catch (error) {
      console.log('Submit error:', error);
      showToast('error', 'Neizdevās iesniegt ziņojumu. Mēģiniet vēlreiz.');
    } finally {
      setLoading(false);
      setUploadProgress('');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#CC0000" />

      {toast && <Toast type={toast.type} message={toast.message} onHide={() => setToast(null)} />}

      {/* Header */}
      <View style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Ziņot par krāpšanu</Text>
          </View>
        </SafeAreaView>
      </View>

      <ScrollView style={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Info banner */}
        <View style={styles.infoBanner}>
          <Ionicons name="warning-outline" size={20} color="#F59E0B" style={{ marginRight: 10 }} />
          <Text style={styles.infoBannerText}>
            Sniedziet pēc iespējas detalizētāku informāciju. Ziņojums būs redzams pēc admina verificēšanas.
          </Text>
        </View>

        {/* Krāpšanas veids */}
        <Text style={styles.label}>Krāpšanas veids <Text style={styles.required}>*</Text></Text>
        <TouchableOpacity style={styles.dropdown} onPress={() => setShowTypeDropdown(!showTypeDropdown)}>
          <Text style={[styles.dropdownText, !fraudType && { color: '#999' }]}>
            {fraudType || 'Izvēlieties veidu'}
          </Text>
          <Ionicons name={showTypeDropdown ? 'chevron-up' : 'chevron-down'} size={20} color="#666" />
        </TouchableOpacity>
        {showTypeDropdown && (
          <View style={styles.dropdownList}>
            {FRAUD_TYPES.map((type) => (
              <TouchableOpacity key={type} style={styles.dropdownItem} onPress={() => { setFraudType(type); setShowTypeDropdown(false); }}>
                <Text style={[styles.dropdownItemText, fraudType === type && { color: '#CC0000', fontWeight: '700' }]}>{type}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Kontakti */}
        <Text style={styles.label}>Krāpnieka kontakti</Text>
        <View style={styles.inputContainer}>
          <Ionicons name="call-outline" size={20} color="#999" style={styles.inputIcon} />
          <TextInput style={styles.input} placeholder="Telefona numurs" placeholderTextColor="#999" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        </View>
        <View style={styles.inputContainer}>
          <Ionicons name="mail-outline" size={20} color="#999" style={styles.inputIcon} />
          <TextInput style={styles.input} placeholder="E-pasta adrese" placeholderTextColor="#999" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        </View>
        <View style={styles.inputContainer}>
          <Ionicons name="person-outline" size={20} color="#999" style={styles.inputIcon} />
          <TextInput style={styles.input} placeholder="Vārds vai uzņēmuma nosaukums" placeholderTextColor="#999" value={name} onChangeText={setName} />
        </View>

        {/* Summa */}
        <Text style={styles.label}>Zaudētā summa (€)</Text>
        <View style={styles.inputContainer}>
          <Ionicons name="cash-outline" size={20} color="#999" style={styles.inputIcon} />
          <TextInput style={styles.input} placeholder="0.00" placeholderTextColor="#999" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
        </View>

        {/* Apraksts */}
        <Text style={styles.label}>Apraksts <Text style={styles.required}>*</Text></Text>
        <View style={[styles.inputContainer, styles.textAreaContainer]}>
          <Ionicons name="document-text-outline" size={20} color="#999" style={[styles.inputIcon, { alignSelf: 'flex-start', marginTop: 14 }]} />
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Aprakstiet, kā notika krāpšana un kādas metodes tika izmantotas..."
            placeholderTextColor="#999"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
          />
        </View>

        {/* Attēli / Pierādījumi */}
        <Text style={styles.label}>Pierādījumi (attēli, ekrānuzņēmumi)</Text>
        <Text style={styles.labelHint}>Pievienojiet ekrānuzņēmumus vai fotogrāfijas kā pierādījumu (max 5)</Text>

        {/* Augšupielādes pogas */}
        <View style={styles.imageButtonsRow}>
          <TouchableOpacity style={styles.imagePickerBtn} onPress={pickImages} disabled={images.length >= 5}>
            <Ionicons name="images-outline" size={20} color={images.length >= 5 ? '#ccc' : '#CC0000'} style={{ marginRight: 8 }} />
            <Text style={[styles.imagePickerText, images.length >= 5 && { color: '#ccc' }]}>Galerija</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.imagePickerBtn} onPress={takePhoto} disabled={images.length >= 5}>
            <Ionicons name="camera-outline" size={20} color={images.length >= 5 ? '#ccc' : '#CC0000'} style={{ marginRight: 8 }} />
            <Text style={[styles.imagePickerText, images.length >= 5 && { color: '#ccc' }]}>Kamera</Text>
          </TouchableOpacity>
        </View>

        {/* Attēlu priekšskatījums */}
        {images.length > 0 && (
          <View style={styles.imagesPreviewRow}>
            {images.map((uri, index) => (
              <View key={index} style={styles.imageThumbContainer}>
                <Image source={{ uri }} style={styles.imageThumb} />
                <TouchableOpacity style={styles.removeImageBtn} onPress={() => removeImage(index)}>
                  <Ionicons name="close-circle" size={22} color="#CC0000" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Apstiprināšanas checkbox */}
        <TouchableOpacity style={styles.checkboxRow} onPress={() => setConfirmed(!confirmed)}>
          <View style={[styles.checkbox, confirmed && styles.checkboxChecked]}>
            {confirmed && <Ionicons name="checkmark" size={14} color="#fff" />}
          </View>
          <Text style={styles.checkboxLabel}>Apliecinu, ka sniegtā informācija ir patiesa</Text>
        </TouchableOpacity>

        {/* Progress teksts */}
        {uploadProgress !== '' && (
          <View style={styles.progressRow}>
            <ActivityIndicator size="small" color="#CC0000" style={{ marginRight: 10 }} />
            <Text style={styles.progressText}>{uploadProgress}</Text>
          </View>
        )}

        {/* Pogas */}
        <View style={styles.buttonsRow}>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()} disabled={loading}>
            <Text style={styles.cancelBtnText}>Atcelt</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.submitBtn, loading && { opacity: 0.7 }]} onPress={handleSubmit} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Iesniegt ziņojumu</Text>}
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingBottom: 26, backgroundColor: '#f5f5f5' },
  header: { backgroundColor: '#CC0000', paddingHorizontal: 20, paddingBottom: 16, paddingTop: 50 },
  headerRow: { flexDirection: 'row', alignItems: 'center', paddingTop: 8 },
  backBtn: { marginRight: 16, padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },
  content: { flex: 1, padding: 16 },
  infoBanner: { backgroundColor: '#FFFBEB', borderLeftWidth: 4, borderLeftColor: '#F59E0B', borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'flex-start', marginBottom: 20 },
  infoBannerText: { flex: 1, fontSize: 13, color: '#92400E', lineHeight: 19 },
  label: { fontSize: 14, fontWeight: '600', color: '#1a1a2e', marginBottom: 6, marginTop: 4 },
  labelHint: { fontSize: 12, color: '#999', marginBottom: 10, marginTop: -4 },
  required: { color: '#CC0000' },
  dropdown: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1.5, borderColor: '#e0e0e0', borderRadius: 12, paddingHorizontal: 14, height: 52, backgroundColor: '#fff', marginBottom: 4 },
  dropdownText: { fontSize: 15, color: '#1a1a2e' },
  dropdownList: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#e0e0e0', borderRadius: 12, marginBottom: 16, overflow: 'hidden' },
  dropdownItem: { paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  dropdownItemText: { fontSize: 15, color: '#333' },
  inputContainer: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: '#e0e0e0', borderRadius: 12, paddingHorizontal: 14, marginBottom: 12, backgroundColor: '#fff' },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, height: 52, fontSize: 15, color: '#1a1a2e' },
  textAreaContainer: { alignItems: 'flex-start', minHeight: 120 },
  textArea: { height: 'auto', minHeight: 100, paddingTop: 14, paddingBottom: 14 },

  imageButtonsRow: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  imagePickerBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: '#e0e0e0', borderRadius: 12,
    paddingVertical: 14, backgroundColor: '#fff',
  },
  imagePickerText: { fontSize: 14, fontWeight: '600', color: '#CC0000' },
  imagesPreviewRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  imageThumbContainer: { position: 'relative' },
  imageThumb: { width: 85, height: 85, borderRadius: 10, backgroundColor: '#eee' },
  removeImageBtn: { position: 'absolute', top: -8, right: -8, backgroundColor: '#fff', borderRadius: 11 },

  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 16 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#CC0000', marginRight: 12, justifyContent: 'center', alignItems: 'center' },
  checkboxChecked: { backgroundColor: '#CC0000' },
  checkboxLabel: { flex: 1, fontSize: 14, color: '#333' },
  progressRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, backgroundColor: '#FFF', borderRadius: 10, padding: 12 },
  progressText: { fontSize: 13, color: '#666' },
  buttonsRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelBtn: { flex: 1, height: 52, borderRadius: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: '#e8e8e8' },
  cancelBtnText: { fontSize: 15, fontWeight: '600', color: '#333' },
  submitBtn: { flex: 2, height: 52, borderRadius: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: '#CC0000' },
  submitBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
});