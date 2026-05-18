import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, SafeAreaView, StatusBar
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const TIPS = [
  {
    icon: 'lock-closed',
    iconBg: '#E8EAF6',
    iconColor: '#3F51B5',
    title: 'Paroles drošība',
    subtitle: 'Izmantojiet spēcīgas, unikālas paroles katram kontam',
    tips: [
      'Vismaz 12 rakstzīmes',
      'Lielos un mazos burtus, ciparus un simbolus',
      'Neizmantojiet vienu paroli vairākos kontos',
      'Izmantojiet paroļu pārvaldnieku',
    ],
  },
  {
    icon: 'call',
    iconBg: '#E8F5E9',
    iconColor: '#2E7D32',
    title: 'Telefona zvani',
    subtitle: 'Esiet piesardzīgi ar nezināmiem zvaniem',
    tips: [
      'Banka nekad neprasīs jūsu PIN kodu vai CVV',
      'Neuzticieties zvanu ID — to var viltot',
      'Pārbaudiet informāciju, zvanot uz oficiālo numuru',
      'Nekad nenorādiet sensitīvu informāciju pa telefonu',
    ],
  },
  {
    icon: 'mail',
    iconBg: '#F3E5F5',
    iconColor: '#7B1FA2',
    title: 'E-pasta drošība',
    subtitle: 'Atpazīstiet pikšķerēšanas e-pastus',
    tips: [
      'Pārbaudiet sūtītāja e-pasta adresi',
      'Neatveriet aizdomīgus pielikumus',
      'Neuzticieties steidzamības prasībām',
      'Neklikšķiniet uz aizdomīgām saitēm',
    ],
  },
  {
    icon: 'globe',
    iconBg: '#FFF3E0',
    iconColor: '#E65100',
    title: 'Drošas iepirkšanās',
    subtitle: 'Pārbaudiet interneta veikalus pirms pirkuma',
    tips: [
      'Pārbaudiet HTTPS savienojumu',
      'Meklējiet atsauksmes par veikalu',
      'Izmantojiet drošus maksājumu veidus',
      'Saglabājiet pasūtījumu apstiprinājumus',
    ],
  },
  {
    icon: 'trending-up',
    iconBg: '#E8F5E9',
    iconColor: '#1B5E20',
    title: 'Investīciju brīdinājumi',
    subtitle: 'Uzmanieties no investīciju krāpšanas',
    tips: [
      'Garantēta peļņa ir brīdinājuma zīme',
      'Pārbaudiet uzņēmuma licenci FKTK reģistrā',
      'Nekad neinvestējiet zem spiediena',
      'Konsultējieties ar neatkarīgu finanšu speciālistu',
    ],
  },
];

export default function SafetyTips({ navigation }) {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#2E7D32" />

      {/* Header */}
      <View style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Drošības padomi</Text>
              <Text style={styles.headerSubtitle}>Aizsargājiet sevi no krāpniekiem</Text>
            </View>
          </View>
        </SafeAreaView>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>

        {/* Main rule banner */}
        <View style={styles.mainRuleBanner}>
          <View style={styles.mainRuleHeader}>
            <Ionicons name="warning-outline" size={20} color="#CC0000" style={{ marginRight: 8 }} />
            <Text style={styles.mainRuleTitle}>Galvenais noteikums</Text>
          </View>
          <Text style={styles.mainRuleText}>
            Ja kaut kas šķiet aizdomīgi, tas visticamāk arī ir. Vienmēr uzticieties saviem instinktiem un pārbaudiet informāciju, pirms rīkojaties.
          </Text>
        </View>

        {/* Tips list */}
        {TIPS.map((tip, index) => (
          <View key={index} style={styles.tipCard}>
            <View style={styles.tipHeader}>
              <View style={[styles.tipIcon, { backgroundColor: tip.iconBg }]}>
                <Ionicons name={tip.icon} size={24} color={tip.iconColor} />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.tipTitle}>{tip.title}</Text>
                <Text style={styles.tipSubtitle}>{tip.subtitle}</Text>
              </View>
            </View>

            <View style={styles.tipsList}>
              {tip.tips.map((t, i) => (
                <View key={i} style={styles.tipItem}>
                  <Ionicons name="checkmark" size={16} color="#2E7D32" style={{ marginRight: 10, marginTop: 1 }} />
                  <Text style={styles.tipItemText}>{t}</Text>
                </View>
              ))}
            </View>
          </View>
        ))}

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
  header: {
    backgroundColor: '#2E7D32',
    paddingHorizontal: 16,
    paddingBottom: 20,
    paddingTop: 40,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
  },
  backBtn: {
    marginRight: 14,
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  mainRuleBanner: {
    backgroundColor: '#FFF',
    borderLeftWidth: 4,
    borderLeftColor: '#CC0000',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  mainRuleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  mainRuleTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#CC0000',
  },
  mainRuleText: {
    fontSize: 14,
    color: '#CC0000',
    lineHeight: 20,
  },
  tipCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  tipIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a2e',
    marginBottom: 2,
  },
  tipSubtitle: {
    fontSize: 13,
    color: '#666',
  },
  tipsList: {
    borderTopWidth: 1,
    borderTopColor: '#f5f5f5',
    paddingTop: 12,
    gap: 10,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  tipItemText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
});