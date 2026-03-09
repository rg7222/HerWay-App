import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, Animated, Vibration, Modal,
  TextInput as RNTextInput,
} from 'react-native';
import { FAB, Chip, ActivityIndicator } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import sosService, { EmergencyContact } from '../services/sosService';
import locationService, { LocationData } from '../services/locationService';
import { useAuth } from '../hooks/useAuth';
import { Colors, Typography, Spacing, BorderRadius, Shadow } from '../constants/theme';

export default function SOSScreen() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [shakeEnabled, setShakeEnabled] = useState(false);
  const [showAddContact, setShowAddContact] = useState(false);
  const [newContact, setNewContact] = useState({ name: '', phone: '', relationship: '' });
  const [sosTriggered, setSOSTriggered] = useState(false);
  const [clickCount, setClickCount] = useState(0);

  // Pulse animation for SOS button
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const clickTimeout = useRef<any>(null);

  useEffect(() => {
    loadContacts();
    loadLocation();
    startPulse();

    return () => {
      sosService.stopShakeDetection();
      stopPulse();
    };
  }, [user]);

  const startPulse = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  };

  const stopPulse = () => pulseAnim.stopAnimation();

  const loadContacts = async () => {
    if (!user) return;
    const data = await sosService.getEmergencyContacts(user.id);
    setContacts(data);
  };

  const loadLocation = async () => {
    const loc = await locationService.getCurrentLocation();
    setLocation(loc);
  };

  const handleSOSPress = () => {
    const newCount = clickCount + 1;
    setClickCount(newCount);

    if (clickTimeout.current) clearTimeout(clickTimeout.current);

    if (newCount >= 3) {
      setClickCount(0);
      triggerSOS();
    } else {
      clickTimeout.current = setTimeout(() => setClickCount(0), 2000);
    }
  };

  const triggerSOS = useCallback(async () => {
    if (isSending || !user) return;

    if (contacts.length === 0) {
      Alert.alert(
        'No Emergency Contacts',
        'Please add at least one emergency contact before using SOS.',
        [{ text: 'Add Contact', onPress: () => setShowAddContact(true) }, { text: 'Cancel' }]
      );
      return;
    }

    Alert.alert(
      '🚨 Send SOS?',
      `Your location will be sent to ${contacts.length} emergency contact${contacts.length > 1 ? 's' : ''}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'SEND NOW',
          style: 'destructive',
          onPress: async () => {
            setIsSending(true);
            Vibration.vibrate([0, 100, 50, 100, 50, 100]);

            const success = await sosService.sendSOS(user.id);
            setIsSending(false);

            if (success) {
              setSOSTriggered(true);
              setTimeout(() => setSOSTriggered(false), 5000);
              Alert.alert('✅ SOS Sent', 'Your location has been sent to your emergency contacts.');
            } else {
              Alert.alert('Failed', 'Could not send SOS. Please try again or call emergency services directly.');
            }
          },
        },
      ]
    );
  }, [contacts, isSending, user]);

  const toggleShakeDetection = () => {
    if (shakeEnabled) {
      sosService.stopShakeDetection();
      setShakeEnabled(false);
    } else {
      sosService.startShakeDetection(triggerSOS);
      setShakeEnabled(true);
      Alert.alert(
        'Shake Detection On',
        'Shake your phone 3 times quickly to trigger SOS automatically.',
        [{ text: 'Got it' }]
      );
    }
  };

  const handleAddContact = async () => {
    if (!user || !newContact.name || !newContact.phone) {
      Alert.alert('Required', 'Please enter name and phone number.');
      return;
    }

    const added = await sosService.addEmergencyContact(user.id, newContact);
    if (added) {
      setContacts([...contacts, added]);
      setNewContact({ name: '', phone: '', relationship: '' });
      setShowAddContact(false);
    }
  };

  const handleRemoveContact = (contactId: string, name: string) => {
    Alert.alert(
      'Remove Contact',
      `Remove ${name} from emergency contacts?`,
      [
        { text: 'Cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            const success = await sosService.removeEmergencyContact(contactId);
            if (success) setContacts(contacts.filter((c) => c.id !== contactId));
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <LinearGradient
        colors={sosTriggered ? ['#EF4444', '#B91C1C'] : [Colors.primary, Colors.secondary]}
        style={styles.heroSection}
      >
        <Text style={styles.heroTitle}>Safety First</Text>
        <Text style={styles.heroSub}>
          {sosTriggered
            ? '🚨 SOS Sent! Help is on the way.'
            : 'Triple-tap the button to send SOS'}
        </Text>

        {/* SOS Button */}
        <View style={styles.sosContainer}>
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <TouchableOpacity
              style={[styles.sosButton, sosTriggered && styles.sosButtonActive, isSending && styles.sosButtonSending]}
              onPress={handleSOSPress}
              activeOpacity={0.85}
              disabled={isSending}
            >
              {isSending ? (
                <ActivityIndicator color={Colors.white} size="large" />
              ) : (
                <>
                  <Text style={styles.sosButtonIcon}>🆘</Text>
                  <Text style={styles.sosButtonText}>SOS</Text>
                  {clickCount > 0 && (
                    <View style={styles.clickBadge}>
                      <Text style={styles.clickBadgeText}>{clickCount}/3</Text>
                    </View>
                  )}
                </>
              )}
            </TouchableOpacity>
          </Animated.View>
          <Text style={styles.sosHint}>
            {isSending ? 'Sending...' : 'Triple tap to activate'}
          </Text>
        </View>

        {/* Location status */}
        <View style={styles.locationBadge}>
          <MaterialCommunityIcons name="map-marker" size={14} color={Colors.white} />
          <Text style={styles.locationText}>
            {location
              ? `📍 ${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`
              : '📍 Acquiring location...'}
          </Text>
          <TouchableOpacity onPress={loadLocation}>
            <MaterialCommunityIcons name="refresh" size={14} color={Colors.white} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Shake Detection Toggle */}
      <View style={styles.section}>
        <TouchableOpacity
          style={[styles.shakeCard, shakeEnabled && styles.shakeCardActive]}
          onPress={toggleShakeDetection}
          activeOpacity={0.8}
        >
          <View style={styles.shakeLeft}>
            <Text style={styles.shakeIcon}>{shakeEnabled ? '📳' : '📵'}</Text>
            <View>
              <Text style={[styles.shakeTitle, shakeEnabled && styles.shakeTitleActive]}>
                Shake Detection
              </Text>
              <Text style={styles.shakeSub}>
                {shakeEnabled ? 'Active — shake 3× to trigger SOS' : 'Tap to enable shake-to-SOS'}
              </Text>
            </View>
          </View>
          <View style={[styles.toggle, shakeEnabled && styles.toggleOn]}>
            <View style={[styles.toggleDot, shakeEnabled && styles.toggleDotOn]} />
          </View>
        </TouchableOpacity>
      </View>

      {/* Emergency Contacts */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Emergency Contacts</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowAddContact(true)}
          >
            <LinearGradient
              colors={[Colors.primary, Colors.secondary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.addButtonGradient}
            >
              <Text style={styles.addButtonText}>+ Add</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {contacts.length === 0 ? (
          <View style={styles.emptyContacts}>
            <Text style={styles.emptyEmoji}>👥</Text>
            <Text style={styles.emptyTitle}>No contacts yet</Text>
            <Text style={styles.emptyText}>Add trusted people who will receive your SOS messages</Text>
          </View>
        ) : (
          contacts.map((contact) => (
            <View key={contact.id} style={styles.contactCard}>
              <View style={styles.contactAvatar}>
                <Text style={styles.contactAvatarText}>
                  {contact.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactName}>{contact.name}</Text>
                <Text style={styles.contactPhone}>{contact.phone}</Text>
                {contact.relationship && (
                  <Chip
                    compact
                    mode="flat"
                    style={styles.relationshipChip}
                    textStyle={styles.chipText}
                  >
                    {contact.relationship}
                  </Chip>
                )}
              </View>
              <TouchableOpacity
                onPress={() => handleRemoveContact(contact.id, contact.name)}
                style={styles.removeBtn}
              >
                <MaterialCommunityIcons name="trash-can-outline" size={20} color={Colors.error} />
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>

      {/* Safety Tips */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Safety Tips</Text>
        {[
          { icon: '📍', tip: 'Keep location services enabled for accurate SOS delivery' },
          { icon: '🔋', tip: 'Ensure your phone is charged before heading out alone' },
          { icon: '📱', tip: 'Test SOS with a trusted contact before your trip' },
          { icon: '🌐', tip: 'Save local emergency numbers in your contacts (911, 112)' },
        ].map((item, i) => (
          <View key={i} style={styles.tipRow}>
            <Text style={styles.tipIcon}>{item.icon}</Text>
            <Text style={styles.tipText}>{item.tip}</Text>
          </View>
        ))}
      </View>

      {/* Add Contact Modal */}
      <Modal visible={showAddContact} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Emergency Contact</Text>
            <TouchableOpacity onPress={() => setShowAddContact(false)}>
              <MaterialCommunityIcons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.modalContent}>
            <RNTextInput
              placeholder="Full Name *"
              value={newContact.name}
              onChangeText={(t) => setNewContact({ ...newContact, name: t })}
              style={styles.modalInput}
              placeholderTextColor={Colors.textLight}
            />
            <RNTextInput
              placeholder="Phone Number *"
              value={newContact.phone}
              onChangeText={(t) => setNewContact({ ...newContact, phone: t })}
              keyboardType="phone-pad"
              style={styles.modalInput}
              placeholderTextColor={Colors.textLight}
            />
            <RNTextInput
              placeholder="Relationship (e.g. Mom, Friend)"
              value={newContact.relationship}
              onChangeText={(t) => setNewContact({ ...newContact, relationship: t })}
              style={styles.modalInput}
              placeholderTextColor={Colors.textLight}
            />

            <TouchableOpacity style={styles.modalAddButton} onPress={handleAddContact}>
              <LinearGradient
                colors={[Colors.primary, Colors.secondary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.modalAddGradient}
              >
                <Text style={styles.modalAddText}>Save Contact</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingBottom: 100 },
  heroSection: {
    paddingTop: 60,
    paddingBottom: 40,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  heroTitle: { ...Typography.h2, color: Colors.white, marginBottom: 4 },
  heroSub: { ...Typography.body, color: 'rgba(255,255,255,0.9)', textAlign: 'center' },
  sosContainer: { alignItems: 'center', marginVertical: Spacing.xl },
  sosButton: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 4,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.soft,
  },
  sosButtonActive: { backgroundColor: 'rgba(239,68,68,0.5)', borderColor: '#FCA5A5' },
  sosButtonSending: { backgroundColor: 'rgba(255,255,255,0.3)' },
  sosButtonIcon: { fontSize: 40 },
  sosButtonText: {
    ...Typography.h3,
    color: Colors.white,
    fontWeight: '800',
    letterSpacing: 2,
    fontSize: 22,
  },
  clickBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: Colors.warning,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  clickBadgeText: { ...Typography.caption, color: Colors.white, fontWeight: '700' },
  sosHint: {
    ...Typography.bodySmall,
    color: 'rgba(255,255,255,0.8)',
    marginTop: Spacing.sm,
    letterSpacing: 0.5,
  },
  locationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: BorderRadius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  locationText: { ...Typography.caption, color: Colors.white, flex: 1 },
  section: { padding: Spacing.lg, paddingBottom: 0 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: { ...Typography.h4, color: Colors.text },
  addButton: { borderRadius: BorderRadius.full, overflow: 'hidden' },
  addButtonGradient: { paddingHorizontal: 16, paddingVertical: 8 },
  addButtonText: { ...Typography.bodySmall, color: Colors.white, fontWeight: '600' },
  shakeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 2,
    borderColor: Colors.border,
    ...Shadow.medium,
  },
  shakeCardActive: { borderColor: Colors.primary, backgroundColor: Colors.surfaceVariant },
  shakeLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  shakeIcon: { fontSize: 28 },
  shakeTitle: { ...Typography.body, fontWeight: '600', color: Colors.text },
  shakeTitleActive: { color: Colors.primary },
  shakeSub: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  toggle: {
    width: 48,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.border,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleOn: { backgroundColor: Colors.primary },
  toggleDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.white,
  },
  toggleDotOn: { alignSelf: 'flex-end' },
  emptyContacts: {
    alignItems: 'center',
    padding: Spacing.xl,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderStyle: 'dashed',
    borderWidth: 2,
    borderColor: Colors.border,
  },
  emptyEmoji: { fontSize: 40, marginBottom: 8 },
  emptyTitle: { ...Typography.h4, color: Colors.text, marginBottom: 4 },
  emptyText: { ...Typography.bodySmall, color: Colors.textSecondary, textAlign: 'center' },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    ...Shadow.medium,
  },
  contactAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  contactAvatarText: { ...Typography.h4, color: Colors.primary, fontWeight: '700' },
  contactInfo: { flex: 1 },
  contactName: { ...Typography.body, fontWeight: '600', color: Colors.text },
  contactPhone: { ...Typography.bodySmall, color: Colors.textSecondary, marginTop: 2 },
  relationshipChip: {
    marginTop: 4,
    backgroundColor: Colors.surfaceVariant,
    alignSelf: 'flex-start',
    height: 22,
  },
  chipText: { fontSize: 10, color: Colors.primary },
  removeBtn: { padding: 8 },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
    gap: 10,
  },
  tipIcon: { fontSize: 18 },
  tipText: { ...Typography.bodySmall, color: Colors.textSecondary, flex: 1, lineHeight: 20 },
  modal: { flex: 1, backgroundColor: Colors.background },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: { ...Typography.h3, color: Colors.text },
  modalContent: { padding: Spacing.lg },
  modalInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    fontSize: 16,
    color: Colors.text,
    backgroundColor: Colors.surface,
  },
  modalAddButton: { borderRadius: BorderRadius.full, overflow: 'hidden', marginTop: Spacing.md },
  modalAddGradient: { paddingVertical: 16, alignItems: 'center' },
  modalAddText: { ...Typography.button, color: Colors.white },
});
