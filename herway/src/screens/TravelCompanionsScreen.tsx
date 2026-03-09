import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  FlatList, Alert, Modal, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Chip, ActivityIndicator } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import travelCompanionService, {
  TravelProfile,
  Connection,
  TRAVEL_STYLES,
  LOOKING_FOR,
} from '../services/travelCompanionService';
import { useAuth } from '../hooks/useAuth';
import { Colors, Typography, Spacing, BorderRadius, Shadow } from '../constants/theme';

type TabType = 'discover' | 'connections' | 'my-profile';

export default function TravelCompanionsScreen({ onOpenChat }: { onOpenChat?: (connection: Connection) => void }) {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('discover');
  const [travelers, setTravelers] = useState<TravelProfile[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [myProfile, setMyProfile] = useState<TravelProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchDestination, setSearchDestination] = useState('');
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [showCreateProfile, setShowCreateProfile] = useState(false);
  const [newProfile, setNewProfile] = useState({
    destination: '',
    destination_country: '',
    travel_start: '',
    travel_end: '',
    travel_style: [] as string[],
    looking_for: [] as string[],
    budget_range: 'mid-range' as TravelProfile['budget_range'],
    about_trip: '',
    full_name: profile?.full_name || '',
    home_city: '',
    languages: ['English'],
    accommodation: [],
    is_active: true,
  });

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, activeTab]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);

    if (activeTab === 'discover') {
      const data = await travelCompanionService.findCompatibleTravelers(user.id, searchDestination || undefined);
      setTravelers(data);
    } else if (activeTab === 'connections') {
      const data = await travelCompanionService.getConnections(user.id);
      setConnections(data);
    } else if (activeTab === 'my-profile') {
      const p = await travelCompanionService.getMyTravelProfile(user.id);
      setMyProfile(p);
    }

    setLoading(false);
  };

  const handleConnect = async (travelProfile: TravelProfile) => {
    if (!user) return;

    Alert.alert(
      'Connect with ' + travelProfile.full_name,
      `Send a connection request to travel together to ${travelProfile.destination}?`,
      [
        { text: 'Cancel' },
        {
          text: 'Send Request',
          onPress: async () => {
            const success = await travelCompanionService.sendConnectionRequest(user.id, travelProfile.user_id);
            if (success) {
              Alert.alert('✅ Request Sent!', `${travelProfile.full_name} will be notified.`);
            } else {
              Alert.alert('Already connected', 'You already have a connection with this person.');
            }
          },
        },
      ]
    );
  };

  const handleCreateProfile = async () => {
    if (!user) return;
    if (!newProfile.destination || !newProfile.travel_start) {
      Alert.alert('Required Fields', 'Please fill in destination and start date.');
      return;
    }

    const created = await travelCompanionService.createTravelProfile(user.id, {
      ...newProfile,
      full_name: profile?.full_name || newProfile.full_name,
    });

    if (created) {
      setMyProfile(created);
      setShowCreateProfile(false);
      Alert.alert('✅ Profile Created!', 'Other women can now find you!');
    }
  };

  const renderTravelerCard = ({ item }: { item: TravelProfile }) => (
    <View style={styles.travelerCard}>
      <View style={styles.cardHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.full_name?.charAt(0)?.toUpperCase() || '?'}</Text>
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.travelerName}>{item.full_name || 'Anonymous'}</Text>
          {item.home_city && (
            <Text style={styles.homeCity}>📍 {item.home_city}</Text>
          )}
        </View>
        <View style={styles.budgetBadge}>
          <Text style={styles.budgetText}>
            {item.budget_range === 'budget' ? '💰' : item.budget_range === 'luxury' ? '💎' : '💳'}
          </Text>
        </View>
      </View>

      {/* Destination */}
      <View style={styles.destinationRow}>
        <LinearGradient
          colors={[Colors.primaryLight, Colors.secondaryLight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.destinationBadge}
        >
          <Text style={styles.destinationIcon}>✈️</Text>
          <Text style={styles.destinationText}>{item.destination}</Text>
          {item.destination_country && (
            <Text style={styles.countryText}>, {item.destination_country}</Text>
          )}
        </LinearGradient>
      </View>

      {/* Dates */}
      {(item.travel_start || item.travel_end) && (
        <Text style={styles.dateText}>
          📅 {item.travel_start} {item.travel_end ? `→ ${item.travel_end}` : ''}
        </Text>
      )}

      {/* About */}
      {item.about_trip && (
        <Text style={styles.aboutText} numberOfLines={2}>{item.about_trip}</Text>
      )}

      {/* Travel styles */}
      <View style={styles.tagsRow}>
        {(item.travel_style || []).slice(0, 3).map((style) => (
          <View key={style} style={styles.styleTag}>
            <Text style={styles.styleTagText}>{style}</Text>
          </View>
        ))}
        {(item.travel_style || []).length > 3 && (
          <Text style={styles.moreText}>+{(item.travel_style || []).length - 3}</Text>
        )}
      </View>

      {/* Languages */}
      {item.languages?.length > 0 && (
        <Text style={styles.languagesText}>
          🗣️ {item.languages.join(', ')}
        </Text>
      )}

      <TouchableOpacity style={styles.connectButton} onPress={() => handleConnect(item)}>
        <LinearGradient
          colors={[Colors.primary, Colors.secondary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.connectGradient}
        >
          <Text style={styles.connectText}>✨ Connect</Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  const renderConnectionCard = ({ item }: { item: Connection }) => {
    const isRequester = item.requester_id === user?.id;
    const otherUser = isRequester ? (item as any).recipient : (item as any).requester;
    const name = otherUser?.full_name || 'Unknown';

    return (
      <View style={styles.connectionCard}>
        <View style={styles.connectionAvatar}>
          <Text style={styles.connectionAvatarText}>{name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.connectionInfo}>
          <Text style={styles.connectionName}>{name}</Text>
          <View style={[
            styles.statusBadge,
            item.status === 'accepted' && styles.statusAccepted,
            item.status === 'pending' && styles.statusPending,
            item.status === 'declined' && styles.statusDeclined,
          ]}>
            <Text style={styles.statusText}>
              {item.status === 'accepted' ? '✓ Connected' : item.status === 'pending' ? '⏳ Pending' : '✗ Declined'}
            </Text>
          </View>
        </View>
        {item.status === 'accepted' && (
          <TouchableOpacity
            style={styles.chatButton}
            onPress={() => onOpenChat?.(item)}
          >
            <MaterialCommunityIcons name="chat-outline" size={22} color={Colors.primary} />
          </TouchableOpacity>
        )}
        {item.status === 'pending' && !isRequester && (
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.acceptBtn}
              onPress={async () => {
                await travelCompanionService.respondToConnection(item.id, 'accepted');
                loadData();
              }}
            >
              <Text style={styles.acceptText}>Accept</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={[Colors.secondary, Colors.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Travel Companions</Text>
        <Text style={styles.headerSub}>Find women traveling to the same destination</Text>
      </LinearGradient>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['discover', 'connections', 'my-profile'] as TabType[]).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'discover' ? '🔍 Discover' : tab === 'connections' ? '💬 Chats' : '👤 My Trip'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Discover Tab */}
      {activeTab === 'discover' && (
        <View style={{ flex: 1 }}>
          {/* Search */}
          <View style={styles.searchContainer}>
            <MaterialCommunityIcons name="magnify" size={20} color={Colors.textSecondary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by destination..."
              value={searchDestination}
              onChangeText={setSearchDestination}
              onSubmitEditing={loadData}
              placeholderTextColor={Colors.textLight}
            />
            {searchDestination !== '' && (
              <TouchableOpacity onPress={() => { setSearchDestination(''); loadData(); }}>
                <MaterialCommunityIcons name="close" size={18} color={Colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : travelers.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>✈️</Text>
              <Text style={styles.emptyTitle}>No travelers found</Text>
              <Text style={styles.emptyText}>
                Be the first to create a travel profile!
              </Text>
              <TouchableOpacity
                style={styles.createProfileBtn}
                onPress={() => setActiveTab('my-profile')}
              >
                <Text style={styles.createProfileText}>Create My Travel Profile</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={travelers}
              renderItem={renderTravelerCard}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      )}

      {/* Connections Tab */}
      {activeTab === 'connections' && (
        <View style={{ flex: 1 }}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : connections.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>💌</Text>
              <Text style={styles.emptyTitle}>No connections yet</Text>
              <Text style={styles.emptyText}>
                Connect with travelers from the Discover tab
              </Text>
            </View>
          ) : (
            <FlatList
              data={connections}
              renderItem={renderConnectionCard}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
            />
          )}
        </View>
      )}

      {/* My Profile Tab */}
      {activeTab === 'my-profile' && (
        <ScrollView contentContainerStyle={styles.profileContent}>
          {myProfile ? (
            <View>
              <View style={styles.myProfileCard}>
                <LinearGradient
                  colors={[Colors.secondary, Colors.primary]}
                  style={styles.myProfileHeader}
                >
                  <Text style={styles.myProfileName}>{myProfile.full_name}</Text>
                  <Text style={styles.myProfileDestination}>✈️ {myProfile.destination}</Text>
                  {myProfile.travel_start && (
                    <Text style={styles.myProfileDate}>
                      📅 {myProfile.travel_start} → {myProfile.travel_end || 'Open'}
                    </Text>
                  )}
                </LinearGradient>

                <View style={styles.myProfileBody}>
                  {myProfile.about_trip && (
                    <Text style={styles.myProfileAbout}>{myProfile.about_trip}</Text>
                  )}

                  <View style={styles.myProfileTags}>
                    {(myProfile.travel_style || []).map((s) => (
                      <View key={s} style={styles.styleTag}>
                        <Text style={styles.styleTagText}>{s}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={styles.editProfileBtn}
                onPress={() => setShowCreateProfile(true)}
              >
                <Text style={styles.editProfileText}>✏️ Update Trip Profile</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.createProfileSection}>
              <Text style={styles.createEmoji}>🌍</Text>
              <Text style={styles.createTitle}>Create Your Travel Profile</Text>
              <Text style={styles.createSubtitle}>
                Let other women find you and travel together!
              </Text>
              <TouchableOpacity
                style={styles.bigCreateBtn}
                onPress={() => setShowCreateProfile(true)}
              >
                <LinearGradient
                  colors={[Colors.primary, Colors.secondary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.bigCreateGradient}
                >
                  <Text style={styles.bigCreateText}>+ Create Travel Profile</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      )}

      {/* Create Profile Modal */}
      <Modal visible={showCreateProfile} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>My Travel Profile</Text>
              <TouchableOpacity onPress={() => setShowCreateProfile(false)}>
                <MaterialCommunityIcons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalForm}>
              {[
                { label: 'Destination City *', key: 'destination', placeholder: 'e.g. Tokyo', keyboard: 'default' },
                { label: 'Country *', key: 'destination_country', placeholder: 'e.g. Japan', keyboard: 'default' },
                { label: 'Start Date *', key: 'travel_start', placeholder: 'e.g. 2024-06-01', keyboard: 'default' },
                { label: 'End Date', key: 'travel_end', placeholder: 'e.g. 2024-06-15', keyboard: 'default' },
                { label: 'Your Name', key: 'full_name', placeholder: profile?.full_name || 'Full name', keyboard: 'default' },
                { label: 'Home City', key: 'home_city', placeholder: 'Where are you from?', keyboard: 'default' },
              ].map(({ label, key, placeholder }) => (
                <View key={key}>
                  <Text style={styles.inputLabel}>{label}</Text>
                  <TextInput
                    placeholder={placeholder}
                    value={(newProfile as any)[key]}
                    onChangeText={(t) => setNewProfile({ ...newProfile, [key]: t })}
                    style={styles.formInput}
                    placeholderTextColor={Colors.textLight}
                  />
                </View>
              ))}

              <Text style={styles.inputLabel}>About Your Trip</Text>
              <TextInput
                placeholder="Tell others about your trip plans..."
                value={newProfile.about_trip}
                onChangeText={(t) => setNewProfile({ ...newProfile, about_trip: t })}
                multiline
                numberOfLines={3}
                style={[styles.formInput, { height: 80, textAlignVertical: 'top' }]}
                placeholderTextColor={Colors.textLight}
              />

              <Text style={styles.inputLabel}>Travel Style (select all that apply)</Text>
              <View style={styles.optionsGrid}>
                {TRAVEL_STYLES.map((style) => (
                  <TouchableOpacity
                    key={style}
                    style={[
                      styles.optionChip,
                      newProfile.travel_style.includes(style) && styles.optionChipSelected,
                    ]}
                    onPress={() => {
                      const styles_ = newProfile.travel_style.includes(style)
                        ? newProfile.travel_style.filter((s) => s !== style)
                        : [...newProfile.travel_style, style];
                      setNewProfile({ ...newProfile, travel_style: styles_ });
                    }}
                  >
                    <Text style={[
                      styles.optionChipText,
                      newProfile.travel_style.includes(style) && styles.optionChipTextSelected,
                    ]}>
                      {style}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Looking For</Text>
              <View style={styles.optionsGrid}>
                {LOOKING_FOR.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.optionChip,
                      newProfile.looking_for.includes(item) && styles.optionChipSelected,
                    ]}
                    onPress={() => {
                      const items = newProfile.looking_for.includes(item)
                        ? newProfile.looking_for.filter((i) => i !== item)
                        : [...newProfile.looking_for, item];
                      setNewProfile({ ...newProfile, looking_for: items });
                    }}
                  >
                    <Text style={[
                      styles.optionChipText,
                      newProfile.looking_for.includes(item) && styles.optionChipTextSelected,
                    ]}>
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={styles.saveProfileBtn}
                onPress={handleCreateProfile}
              >
                <LinearGradient
                  colors={[Colors.primary, Colors.secondary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.saveGradient}
                >
                  <Text style={styles.saveText}>Save Profile</Text>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingTop: 60,
    paddingBottom: 24,
    paddingHorizontal: Spacing.lg,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTitle: { ...Typography.h2, color: Colors.white },
  headerSub: { ...Typography.bodySmall, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 4,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: BorderRadius.md,
  },
  tabActive: { backgroundColor: Colors.surfaceVariant },
  tabText: { ...Typography.bodySmall, color: Colors.textSecondary, fontWeight: '500' },
  tabTextActive: { color: Colors.primary, fontWeight: '600' },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    margin: Spacing.md,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: { flex: 1, fontSize: 16, color: Colors.text },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { padding: Spacing.md, paddingBottom: 100 },
  travelerCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    ...Shadow.medium,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm, gap: 12 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...Typography.h3, color: Colors.primary, fontWeight: '700' },
  cardInfo: { flex: 1 },
  travelerName: { ...Typography.body, fontWeight: '700', color: Colors.text },
  homeCity: { ...Typography.caption, color: Colors.textSecondary },
  budgetBadge: { fontSize: 22 },
  destinationRow: { marginBottom: 8 },
  destinationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignSelf: 'flex-start',
    gap: 4,
  },
  destinationIcon: { fontSize: 14 },
  destinationText: { ...Typography.bodySmall, fontWeight: '700', color: Colors.primaryDark },
  countryText: { ...Typography.bodySmall, color: Colors.textSecondary },
  dateText: { ...Typography.caption, color: Colors.textSecondary, marginBottom: 6 },
  aboutText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 10,
  },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  styleTag: {
    backgroundColor: Colors.surfaceVariant,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  styleTagText: { ...Typography.caption, color: Colors.primary, fontWeight: '500' },
  moreText: { ...Typography.caption, color: Colors.textSecondary, alignSelf: 'center' },
  languagesText: { ...Typography.caption, color: Colors.textSecondary, marginBottom: 10 },
  connectButton: { borderRadius: BorderRadius.full, overflow: 'hidden', marginTop: 4 },
  connectGradient: { paddingVertical: 12, alignItems: 'center' },
  connectText: { ...Typography.button, color: Colors.white },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  emptyEmoji: { fontSize: 60, marginBottom: Spacing.md },
  emptyTitle: { ...Typography.h3, color: Colors.text, marginBottom: 8 },
  emptyText: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center', marginBottom: Spacing.lg },
  createProfileBtn: {
    backgroundColor: Colors.surfaceVariant,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  createProfileText: { ...Typography.body, color: Colors.primary, fontWeight: '600' },
  connectionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    ...Shadow.medium,
    gap: 12,
  },
  connectionAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectionAvatarText: { ...Typography.h4, color: Colors.secondary, fontWeight: '700' },
  connectionInfo: { flex: 1 },
  connectionName: { ...Typography.body, fontWeight: '600', color: Colors.text },
  statusBadge: {
    alignSelf: 'flex-start',
    borderRadius: BorderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 4,
    backgroundColor: Colors.border,
  },
  statusAccepted: { backgroundColor: '#D1FAE5' },
  statusPending: { backgroundColor: '#FEF3C7' },
  statusDeclined: { backgroundColor: '#FEE2E2' },
  statusText: { ...Typography.caption, fontWeight: '600', color: Colors.text },
  chatButton: { padding: 8 },
  actionButtons: { flexDirection: 'row', gap: 6 },
  acceptBtn: {
    backgroundColor: Colors.success,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  acceptText: { ...Typography.caption, color: Colors.white, fontWeight: '600' },
  profileContent: { padding: Spacing.lg, paddingBottom: 100 },
  myProfileCard: {
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    ...Shadow.soft,
    marginBottom: Spacing.md,
  },
  myProfileHeader: { padding: Spacing.lg, alignItems: 'center' },
  myProfileName: { ...Typography.h3, color: Colors.white, fontWeight: '700' },
  myProfileDestination: { ...Typography.body, color: 'rgba(255,255,255,0.9)', marginTop: 4 },
  myProfileDate: { ...Typography.bodySmall, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  myProfileBody: { backgroundColor: Colors.surface, padding: Spacing.md },
  myProfileAbout: {
    ...Typography.body,
    color: Colors.textSecondary,
    lineHeight: 22,
    marginBottom: Spacing.sm,
  },
  myProfileTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  editProfileBtn: {
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 2,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
  },
  editProfileText: { ...Typography.body, color: Colors.primary, fontWeight: '600' },
  createProfileSection: { alignItems: 'center', padding: Spacing.xl },
  createEmoji: { fontSize: 60, marginBottom: Spacing.md },
  createTitle: { ...Typography.h3, color: Colors.text, marginBottom: 8 },
  createSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  bigCreateBtn: { width: '100%', borderRadius: BorderRadius.full, overflow: 'hidden' },
  bigCreateGradient: { paddingVertical: 16, alignItems: 'center' },
  bigCreateText: { ...Typography.button, color: Colors.white },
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
  modalForm: { padding: Spacing.lg },
  inputLabel: {
    ...Typography.bodySmall,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 6,
    marginTop: Spacing.sm,
  },
  formInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: 16,
    color: Colors.text,
    backgroundColor: Colors.surface,
    marginBottom: 4,
  },
  optionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.sm },
  optionChip: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  optionChipSelected: { borderColor: Colors.primary, backgroundColor: Colors.surfaceVariant },
  optionChipText: { ...Typography.bodySmall, color: Colors.textSecondary },
  optionChipTextSelected: { color: Colors.primary, fontWeight: '600' },
  saveProfileBtn: { borderRadius: BorderRadius.full, overflow: 'hidden', marginTop: Spacing.lg, marginBottom: 40 },
  saveGradient: { paddingVertical: 16, alignItems: 'center' },
  saveText: { ...Typography.button, color: Colors.white },
});
