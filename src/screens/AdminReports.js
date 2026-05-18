import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  FlatList, SafeAreaView, StatusBar,
  ActivityIndicator, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, where } from 'firebase/firestore';
import { db, auth } from '../firebase/config';
import Toast from '../components/Toast';

const TABS = ['Gaida', 'Verificēti', 'Noraidīti'];

export default function AdminReports({ navigation }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Gaida');
  const [toast, setToast] = useState(null);

  const statusMap = { 'Gaida': 'pending', 'Verificēti': 'verified', 'Noraidīti': 'rejected' };

  useEffect(() => {
    const q = query(
      collection(db, 'reports'),
      where('status', '==', statusMap[activeTab]),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setReports(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, [activeTab]);

  const formatDate = (ts) => {
    if (!ts) return '';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return `${d.getDate().toString().padStart(2,'0')}.${(d.getMonth()+1).toString().padStart(2,'0')}.${d.getFullYear()}`;
  };

  const handleVerify = (reportId) => {
    Alert.alert('Verificēt ziņojumu', 'Vai apstiprināt šo ziņojumu? Tas kļūs redzams visiem lietotājiem.', [
      { text: 'Atcelt', style: 'cancel' },
      {
        text: 'Verificēt', style: 'default',
        onPress: async () => {
          try {
            await updateDoc(doc(db, 'reports', reportId), { status: 'verified' });
            setToast({ type: 'success', message: 'Ziņojums verificēts!' });
          } catch {
            setToast({ type: 'error', message: 'Kļūda — mēģiniet vēlreiz' });
          }
        },
      },
    ]);
  };

  const handleReject = (reportId) => {
    Alert.alert('Noraidīt ziņojumu', 'Vai noraidīt šo ziņojumu? Tas nebūs redzams citiem, tikai iesniedzējam.', [
      { text: 'Atcelt', style: 'cancel' },
      {
        text: 'Noraidīt', style: 'destructive',
        onPress: async () => {
          try {
            await updateDoc(doc(db, 'reports', reportId), { status: 'rejected' });
            setToast({ type: 'info', message: 'Ziņojums noraidīts' });
          } catch {
            setToast({ type: 'error', message: 'Kļūda — mēģiniet vēlreiz' });
          }
        },
      },
    ]);
  };

  const handleRevertToPending = (reportId) => {
    Alert.alert('Atgriezt gaidīšanā', 'Atgriezt šo ziņojumu pārskatīšanai?', [
      { text: 'Atcelt', style: 'cancel' },
      {
        text: 'Atgriezt', onPress: async () => {
          await updateDoc(doc(db, 'reports', reportId), { status: 'pending' });
          setToast({ type: 'info', message: 'Ziņojums atgriezts gaidīšanā' });
        },
      },
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={styles.reportCard}>
      {/* Top */}
      <View style={styles.cardTopRow}>
        <Text style={styles.fraudType}>{item.fraudType}</Text>
        {item.amount > 0 && <Text style={styles.amountText}>€{item.amount.toLocaleString()}</Text>}
      </View>
      <Text style={styles.cardTitle} numberOfLines={3}>{item.description}</Text>

      {/* Meta */}
      <View style={styles.metaRow}>
        <Ionicons name="calendar-outline" size={13} color="#999" />
        <Text style={styles.metaText}>{formatDate(item.createdAt)}</Text>
        <Ionicons name="mail-outline" size={13} color="#999" style={{ marginLeft: 10 }} />
        <Text style={styles.metaText} numberOfLines={1}>{item.userEmail || '—'}</Text>
      </View>

      {/* Kontakti */}
      {(item.phone || item.email) && (
        <View style={styles.contactRow}>
          {item.phone && <Text style={styles.contactChip}>📞 {item.phone}</Text>}
          {item.email && <Text style={styles.contactChip}>✉️ {item.email}</Text>}
        </View>
      )}

      {/* Darbību pogas */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.detailBtn}
          onPress={() => navigation.navigate('SingleReport', { reportId: item.id })}
        >
          <Ionicons name="eye-outline" size={16} color="#666" />
          <Text style={styles.detailBtnText}>Skatīt</Text>
        </TouchableOpacity>

        {activeTab === 'Gaida' && (
          <>
            <TouchableOpacity style={styles.verifyBtn} onPress={() => handleVerify(item.id)}>
              <Ionicons name="checkmark-circle-outline" size={16} color="#fff" />
              <Text style={styles.verifyBtnText}>Verificēt</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.rejectBtn} onPress={() => handleReject(item.id)}>
              <Ionicons name="close-circle-outline" size={16} color="#fff" />
              <Text style={styles.rejectBtnText}>Noraidīt</Text>
            </TouchableOpacity>
          </>
        )}

        {activeTab === 'Verificēti' && (
          <TouchableOpacity style={styles.rejectBtn} onPress={() => handleReject(item.id)}>
            <Ionicons name="close-circle-outline" size={16} color="#fff" />
            <Text style={styles.rejectBtnText}>Noraidīt</Text>
          </TouchableOpacity>
        )}

        {activeTab === 'Noraidīti' && (
          <TouchableOpacity style={styles.verifyBtn} onPress={() => handleVerify(item.id)}>
            <Ionicons name="checkmark-circle-outline" size={16} color="#fff" />
            <Text style={styles.verifyBtnText}>Verificēt</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a2e" />
      {toast && <Toast type={toast.type} message={toast.message} onHide={() => setToast(null)} />}

      {/* Header */}
      <View style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Admin panelis</Text>
              <Text style={styles.headerSubtitle}>Ziņojumu verificēšana</Text>
            </View>
            <View style={styles.adminBadge}>
              <Ionicons name="shield-checkmark" size={14} color="#F59E0B" />
              <Text style={styles.adminBadgeText}>Admin</Text>
            </View>
          </View>

          {/* Tabs */}
          <View style={styles.tabsRow}>
            {TABS.map(tab => (
              <TouchableOpacity
                key={tab}
                style={[styles.tab, activeTab === tab && styles.tabActive]}
                onPress={() => { setActiveTab(tab); setLoading(true); }}
              >
                <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </SafeAreaView>
      </View>

      {/* Skaits */}
      <View style={styles.countRow}>
        <Text style={styles.countText}>{activeTab} ziņojumi: <Text style={styles.countNum}>{reports.length}</Text></Text>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1a1a2e" />
        </View>
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={reports.length === 0 ? styles.emptyListContent : { padding: 12 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="checkmark-done-outline" size={52} color="#ccc" />
              <Text style={styles.emptyText}>Nav {activeTab.toLowerCase()} ziņojumu</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { backgroundColor: '#1a1a2e', paddingHorizontal: 16, paddingBottom: 16, paddingTop: 8 },
  headerRow: { flexDirection: 'row', alignItems: 'center', paddingTop: 8, marginBottom: 18 },
  backBtn: { marginRight: 14, padding: 4 },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '700', color: '#fff' },
  headerSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.6)' },
  adminBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(245,158,11,0.2)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, gap: 4 },
  adminBadgeText: { fontSize: 12, color: '#F59E0B', fontWeight: '700' },
  tabsRow: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: 4, gap: 2 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  tabActive: { backgroundColor: '#fff' },
  tabText: { fontSize: 13, color: 'rgba(255,255,255,0.7)', fontWeight: '600' },
  tabTextActive: { color: '#1a1a2e' },
  countRow: { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', marginBottom: 4 },
  countText: { fontSize: 13, color: '#666' },
  countNum: { fontWeight: '700', color: '#1a1a2e' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyListContent: { flexGrow: 1, justifyContent: 'center' },
  emptyContainer: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 16, color: '#999' },
  reportCard: { backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.07, shadowRadius: 4, elevation: 2 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  fraudType: { fontSize: 12, fontWeight: '700', color: '#CC0000' },
  amountText: { fontSize: 14, fontWeight: '800', color: '#CC0000' },
  cardTitle: { fontSize: 14, color: '#333', lineHeight: 20, marginBottom: 10 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  metaText: { fontSize: 12, color: '#999', marginLeft: 4 },
  contactRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  contactChip: { fontSize: 12, color: '#444', backgroundColor: '#f5f5f5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  actionsRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  detailBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: '#f5f5f5' },
  detailBtnText: { fontSize: 13, color: '#555', fontWeight: '600' },
  verifyBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: '#22C55E' },
  verifyBtnText: { fontSize: 13, color: '#fff', fontWeight: '700' },
  rejectBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: '#EF4444' },
  rejectBtnText: { fontSize: 13, color: '#fff', fontWeight: '700' },
});