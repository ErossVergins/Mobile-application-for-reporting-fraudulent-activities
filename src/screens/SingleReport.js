import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, SafeAreaView, StatusBar,
  Share, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { doc, getDoc, updateDoc, increment } from 'firebase/firestore';
import { db } from '../firebase/config';

const TYPE_ICONS = {
  'Krāpšana internetā': { icon: 'globe-outline', color: '#CC0000' },
  'Telefona krāpšana': { icon: 'call-outline', color: '#CC0000' },
  'SMS krāpšana': { icon: 'call-outline', color: '#CC0000' },
  'E-pasta krāpšana': { icon: 'mail-outline', color: '#CC0000' },
  'Investīciju krāpšana': { icon: 'trending-up-outline', color: '#CC0000' },
};

export default function SingleReport({ route, navigation }) {
  const { reportId } = route.params;
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const docRef = doc(db, 'reports', reportId);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          setReport({ id: snap.id, ...snap.data() });
          // Palielina skatījumu skaitu
          await updateDoc(docRef, { views: increment(1) });
        }
      } catch (e) {
        console.log('Error fetching report:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [reportId]);

  const handleShare = async () => {
    if (!report) return;
    try {
      await Share.share({
        message: `Krāpnieku reģistrs - ${report.fraudType}\n${report.description}\n\nDalies ar šo brīdinājumu!`,
        title: 'Krāpnieku reģistrs',
      });
    } catch (e) {}
  };

  const formatDate = (ts) => {
    if (!ts) return '';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return `${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1).toString().padStart(2, '0')}.${d.getFullYear()}`;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#CC0000" />
      </View>
    );
  }

  if (!report) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Ziņojums nav atrasts</Text>
      </View>
    );
  }

  const typeInfo = TYPE_ICONS[report.fraudType] || { icon: 'alert-circle-outline', color: '#CC0000' };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#CC0000" />

      {/* Header */}
      <View style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Ziņojuma detaļas</Text>
            <TouchableOpacity onPress={handleShare} style={styles.shareBtn}>
              <Ionicons name="share-social-outline" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>

        {/* Main card */}
        <View style={styles.mainCard}>
          {/* Type + status */}
          <View style={styles.typeRow}>
            <View style={styles.iconCircle}>
              <Ionicons name={typeInfo.icon} size={24} color={typeInfo.color} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <View style={styles.typeStatusRow}>
                <Text style={styles.fraudType}>{report.fraudType}</Text>
                {report.status === 'verified' && (
                  <View style={styles.verifiedBadge}>
                    <Text style={styles.verifiedText}>Verificēts</Text>
                  </View>
                )}
                {report.status === 'pending' && (
                  <View style={styles.pendingBadge}>
                    <Text style={styles.pendingText}>Gaida pārbaudi</Text>
                  </View>
                )}
                {report.status === 'rejected' && (
                  <View style={styles.rejectedBadge}>
                    <Text style={styles.rejectedText}>Noraidīts</Text>
                  </View>
                )}
              </View>
              <Text style={styles.reportTitle}>{report.description}</Text>
            </View>
          </View>

          {/* Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="cash-outline" size={18} color="#666" />
              <Text style={styles.statLabel}>Zaudētā summa:</Text>
              <Text style={styles.statValue}>
                {report.amount > 0 ? `€${report.amount.toLocaleString()}` : '—'}
              </Text>
            </View>
            <View style={styles.dividerLine} />
            <View style={styles.statItem}>
              <Ionicons name="calendar-outline" size={18} color="#666" />
              <Text style={styles.statLabel}>Datums:</Text>
              <Text style={styles.statValueDark}>{formatDate(report.createdAt)}</Text>
            </View>
            <View style={styles.dividerLine} />
            <View style={styles.statItem}>
              <Ionicons name="flag-outline" size={18} color="#666" />
              <Text style={styles.statLabel}>Līdzīgi ziņojumi:</Text>
              <Text style={styles.statValueDark}>{report.reportCount || 1}</Text>
            </View>
          </View>

          {/* Full description */}
          <Text style={styles.sectionTitle}>Pilns apraksts</Text>
          <Text style={styles.descriptionText}>{report.description}</Text>
        </View>

        {/* Contacts card */}
        {(report.phone || report.email || report.fraudsterName) && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionCardTitle}>Krāpnieka kontakti</Text>

            {report.fraudsterName && (
              <View style={styles.contactItem}>
                <Ionicons name="person-outline" size={18} color="#666" />
                <View style={styles.contactContent}>
                  <Text style={styles.contactLabel}>Vārds/Uzņēmums</Text>
                  <Text style={styles.contactValue}>{report.fraudsterName}</Text>
                </View>
              </View>
            )}

            {report.phone && (
              <View style={styles.contactItem}>
                <Ionicons name="call-outline" size={18} color="#666" />
                <View style={styles.contactContent}>
                  <Text style={styles.contactLabel}>Telefons</Text>
                  <Text style={styles.contactValue}>{report.phone}</Text>
                </View>
              </View>
            )}

            {report.email && (
              <View style={styles.contactItem}>
                <Ionicons name="mail-outline" size={18} color="#666" />
                <View style={styles.contactContent}>
                  <Text style={styles.contactLabel}>E-pasts</Text>
                  <Text style={styles.contactValue}>{report.email}</Text>
                </View>
              </View>
            )}
          </View>
        )}

        {/* Views */}
        <View style={styles.viewsRow}>
          <Ionicons name="eye-outline" size={16} color="#999" />
          <Text style={styles.viewsText}> {(report.views || 0) + 1} skatījumi</Text>
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: '#CC0000',
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 40,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
  },
  backBtn: {
    marginRight: 12,
    padding: 4,
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  shareBtn: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  mainCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFE5E5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  typeStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  fraudType: {
    fontSize: 13,
    fontWeight: '700',
    color: '#CC0000',
  },
  verifiedBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  verifiedText: {
    fontSize: 11,
    color: '#2E7D32',
    fontWeight: '600',
  },
  pendingBadge: {
    backgroundColor: '#FFF9C4',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  pendingText: {
    fontSize: 11,
    color: '#F59E0B',
    fontWeight: '600',
  },
  rejectedBadge: {
    backgroundColor: '#FFEBEE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  rejectedText: {
    fontSize: 11,
    color: '#CC0000',
    fontWeight: '600',
  },
  reportTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a2e',
    lineHeight: 24,
  },
  statsRow: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 14,
    marginBottom: 16,
    gap: 10,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#CC0000',
    marginLeft: 'auto',
  },
  statValueDark: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a2e',
    marginLeft: 'auto',
  },
  dividerLine: {
    height: 1,
    backgroundColor: '#f5f5f5',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#666',
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: 15,
    color: '#333',
    lineHeight: 22,
  },
  sectionCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a2e',
    marginBottom: 14,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
    gap: 12,
  },
  contactContent: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  contactValue: {
    fontSize: 15,
    color: '#1a1a2e',
    fontWeight: '500',
  },
  viewsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  viewsText: {
    fontSize: 13,
    color: '#999',
  },
});