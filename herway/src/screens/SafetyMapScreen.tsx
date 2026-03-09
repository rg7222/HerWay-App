import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Modal, FlatList, Alert, TextInput,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import MapView, { Marker, Callout, PROVIDER_GOOGLE } from 'react-native-maps';
import { Chip, ActivityIndicator } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import safePlacesService, {
  SafePlace,
  SafePlaceReview,
  CATEGORY_ICONS,
  CATEGORY_COLORS,
  SAMPLE_SAFE_PLACES,
} from '../services/safePlacesService';
import locationService, { LocationData } from '../services/locationService';
import { useAuth } from '../hooks/useAuth';
import { Colors, Typography, Spacing, BorderRadius, Shadow } from '../constants/theme';

const CATEGORIES: Array<{ key: SafePlace['category'] | 'all'; label: string; icon: string }> = [
  { key: 'all', label: 'All', icon: '🗺️' },
  { key: 'cafe', label: 'Cafés', icon: '☕' },
  { key: 'hotel', label: 'Hotels', icon: '🏨' },
  { key: 'police', label: 'Police', icon: '👮' },
  { key: 'hospital', label: 'Medical', icon: '🏥' },
  { key: 'transport', label: 'Transit', icon: '🚇' },
  { key: 'shopping', label: 'Shopping', icon: '🛍️' },
];

const REVIEW_TAGS = [
  'Well-lit', 'Staff helpful', 'Safe at night', 'LGBTQ+ friendly',
  'Accessible', 'Female staff', 'Quiet area', 'Security present',
];

export default function SafetyMapScreen() {
  const { user, profile } = useAuth();
  const mapRef = useRef<MapView>(null);
  const [places, setPlaces] = useState<SafePlace[]>([]);
  const [filteredPlaces, setFilteredPlaces] = useState<SafePlace[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedPlace, setSelectedPlace] = useState<SafePlace | null>(null);
  const [reviews, setReviews] = useState<SafePlaceReview[]>([]);
  const [userLocation, setUserLocation] = useState<LocationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddPlace, setShowAddPlace] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewTags, setReviewTags] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const defaultRegion = {
    latitude: 40.7580,
    longitude: -73.9855,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  };

  useEffect(() => {
    initialize();
  }, []);

  const initialize = async () => {
    setLoading(true);
    const loc = await locationService.getCurrentLocation();
    setUserLocation(loc);

    const data = await safePlacesService.getSafePlaces();

    // Use sample data if DB is empty
    if (data.length === 0) {
      const sampleWithIds = SAMPLE_SAFE_PLACES.map((p, i) => ({
        ...p,
        id: `sample-${i}`,
        added_by: 'system',
        created_at: new Date().toISOString(),
      })) as SafePlace[];
      setPlaces(sampleWithIds);
      setFilteredPlaces(sampleWithIds);
    } else {
      setPlaces(data);
      setFilteredPlaces(data);
    }

    setLoading(false);
  };

  const filterByCategory = (category: string) => {
    setSelectedCategory(category);
    if (category === 'all') {
      setFilteredPlaces(places);
    } else {
      setFilteredPlaces(places.filter((p) => p.category === category));
    }
  };

  const openPlaceDetails = async (place: SafePlace) => {
    setSelectedPlace(place);
    const placeReviews = await safePlacesService.getReviews(place.id);
    setReviews(placeReviews);
  };

  const handleSubmitReview = async () => {
    if (!user || !selectedPlace || !reviewComment) return;
    if (!profile?.is_female_verified) {
      Alert.alert('Verification Required', 'Only verified female users can leave reviews.');
      return;
    }

    setSubmitting(true);
    const success = await safePlacesService.addReview(
      user.id,
      selectedPlace.id,
      reviewRating,
      reviewComment,
      reviewTags
    );

    setSubmitting(false);
    if (success) {
      setShowReviewModal(false);
      setReviewComment('');
      setReviewTags([]);
      const updated = await safePlacesService.getReviews(selectedPlace.id);
      setReviews(updated);
      Alert.alert('✅ Review Added', 'Thank you for helping the community!');
    }
  };

  const renderStars = (rating: number, size = 14) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Text key={i} style={{ fontSize: size }}>
        {i < Math.floor(rating) ? '⭐' : '☆'}
      </Text>
    ));
  };

  const getCategoryColor = (category: SafePlace['category']) =>
    CATEGORY_COLORS[category] || Colors.primary;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading safe places...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Map */}
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={
          userLocation
            ? {
                latitude: userLocation.latitude,
                longitude: userLocation.longitude,
                latitudeDelta: 0.05,
                longitudeDelta: 0.05,
              }
            : defaultRegion
        }
        showsUserLocation
        showsMyLocationButton
      >
        {filteredPlaces.map((place) => (
          <Marker
            key={place.id}
            coordinate={{ latitude: place.latitude, longitude: place.longitude }}
            onPress={() => openPlaceDetails(place)}
          >
            <View
              style={[
                styles.customMarker,
                { backgroundColor: getCategoryColor(place.category) },
              ]}
            >
              <Text style={styles.markerIcon}>{CATEGORY_ICONS[place.category]}</Text>
            </View>
            <Callout tooltip>
              <View style={styles.callout}>
                <Text style={styles.calloutTitle}>{place.name}</Text>
                <Text style={styles.calloutRating}>⭐ {place.safety_rating}</Text>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>

      {/* Category Filter */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.key}
              style={[
                styles.filterChip,
                selectedCategory === cat.key && styles.filterChipActive,
              ]}
              onPress={() => filterByCategory(cat.key)}
            >
              <Text style={styles.filterChipIcon}>{cat.icon}</Text>
              <Text
                style={[
                  styles.filterChipText,
                  selectedCategory === cat.key && styles.filterChipTextActive,
                ]}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Places count */}
      <View style={styles.countBadge}>
        <Text style={styles.countText}>
          {filteredPlaces.length} safe place{filteredPlaces.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* Add Place FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => Alert.alert('Add Place', 'Feature coming soon! For now, browse existing verified locations.')}
      >
        <LinearGradient
          colors={[Colors.primary, Colors.secondary]}
          style={styles.fabGradient}
        >
          <MaterialCommunityIcons name="plus" size={24} color={Colors.white} />
        </LinearGradient>
      </TouchableOpacity>

      {/* Place Details Modal */}
      <Modal
        visible={!!selectedPlace}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedPlace(null)}
      >
        {selectedPlace && (
          <View style={styles.modal}>
            <View style={styles.modalDrag} />

            {/* Place Header */}
            <LinearGradient
              colors={[getCategoryColor(selectedPlace.category), Colors.primary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.placeHeader}
            >
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setSelectedPlace(null)}
              >
                <MaterialCommunityIcons name="close" size={20} color={Colors.white} />
              </TouchableOpacity>
              <Text style={styles.placeEmoji}>{CATEGORY_ICONS[selectedPlace.category]}</Text>
              <Text style={styles.placeName}>{selectedPlace.name}</Text>
              <Text style={styles.placeAddress}>{selectedPlace.address}</Text>
              <View style={styles.placeRatingRow}>
                {renderStars(selectedPlace.safety_rating, 16)}
                <Text style={styles.placeRatingText}>
                  {selectedPlace.safety_rating} ({selectedPlace.review_count} reviews)
                </Text>
              </View>
              {selectedPlace.verified && (
                <View style={styles.verifiedBadge}>
                  <Text style={styles.verifiedText}>✓ Women-Verified</Text>
                </View>
              )}
            </LinearGradient>

            <ScrollView style={styles.placeContent}>
              {selectedPlace.description && (
                <View style={styles.descriptionBox}>
                  <Text style={styles.descriptionText}>{selectedPlace.description}</Text>
                </View>
              )}

              {/* Reviews section */}
              <View style={styles.reviewsHeader}>
                <Text style={styles.reviewsTitle}>Reviews</Text>
                <TouchableOpacity
                  style={styles.addReviewBtn}
                  onPress={() => setShowReviewModal(true)}
                >
                  <Text style={styles.addReviewText}>+ Write Review</Text>
                </TouchableOpacity>
              </View>

              {reviews.length === 0 ? (
                <View style={styles.noReviews}>
                  <Text style={styles.noReviewsText}>No reviews yet. Be the first!</Text>
                </View>
              ) : (
                reviews.map((review) => (
                  <View key={review.id} style={styles.reviewCard}>
                    <View style={styles.reviewHeader}>
                      <View style={styles.reviewAvatar}>
                        <Text style={styles.reviewAvatarText}>
                          {(review.author_name || 'A').charAt(0)}
                        </Text>
                      </View>
                      <View>
                        <Text style={styles.reviewAuthor}>{review.author_name || 'Anonymous'}</Text>
                        <View style={{ flexDirection: 'row' }}>
                          {renderStars(review.rating, 12)}
                        </View>
                      </View>
                    </View>
                    <Text style={styles.reviewComment}>{review.comment}</Text>
                    {review.tags?.length > 0 && (
                      <View style={styles.reviewTagsRow}>
                        {review.tags.map((tag, i) => (
                          <View key={i} style={styles.reviewTag}>
                            <Text style={styles.reviewTagText}>{tag}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        )}
      </Modal>

      {/* Add Review Modal */}
      <Modal visible={showReviewModal} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Write a Review</Text>
              <TouchableOpacity onPress={() => setShowReviewModal(false)}>
                <MaterialCommunityIcons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.reviewForm}>
              <Text style={styles.ratingLabel}>Safety Rating</Text>
              <View style={styles.ratingRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity key={star} onPress={() => setReviewRating(star)}>
                    <Text style={[styles.ratingStar, star <= reviewRating && styles.ratingStarActive]}>
                      ⭐
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.ratingLabel}>Your Experience</Text>
              <TextInput
                value={reviewComment}
                onChangeText={setReviewComment}
                placeholder="Share your experience at this place..."
                multiline
                numberOfLines={4}
                style={styles.reviewInput}
                placeholderTextColor={Colors.textLight}
              />

              <Text style={styles.ratingLabel}>Tags</Text>
              <View style={styles.tagsGrid}>
                {REVIEW_TAGS.map((tag) => (
                  <TouchableOpacity
                    key={tag}
                    style={[
                      styles.tagOption,
                      reviewTags.includes(tag) && styles.tagOptionSelected,
                    ]}
                    onPress={() => {
                      if (reviewTags.includes(tag)) {
                        setReviewTags(reviewTags.filter((t) => t !== tag));
                      } else {
                        setReviewTags([...reviewTags, tag]);
                      }
                    }}
                  >
                    <Text
                      style={[
                        styles.tagOptionText,
                        reviewTags.includes(tag) && styles.tagOptionTextSelected,
                      ]}
                    >
                      {tag}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={styles.submitReviewBtn}
                onPress={handleSubmitReview}
                disabled={submitting}
              >
                <LinearGradient
                  colors={[Colors.primary, Colors.secondary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.submitGradient}
                >
                  {submitting ? (
                    <ActivityIndicator color={Colors.white} />
                  ) : (
                    <Text style={styles.submitText}>Submit Review</Text>
                  )}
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
  container: { flex: 1 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },
  loadingText: { ...Typography.body, color: Colors.textSecondary, marginTop: Spacing.md },
  map: { flex: 1 },
  filterContainer: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    ...Shadow.medium,
    gap: 4,
  },
  filterChipActive: { backgroundColor: Colors.primary },
  filterChipIcon: { fontSize: 14 },
  filterChipText: { ...Typography.bodySmall, color: Colors.text, fontWeight: '500' },
  filterChipTextActive: { color: Colors.white },
  countBadge: {
    position: 'absolute',
    top: 120,
    right: Spacing.md,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    ...Shadow.medium,
  },
  countText: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '600' },
  customMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.white,
    ...Shadow.soft,
  },
  markerIcon: { fontSize: 18 },
  callout: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    minWidth: 120,
    ...Shadow.medium,
  },
  calloutTitle: { ...Typography.bodySmall, fontWeight: '600', color: Colors.text },
  calloutRating: { ...Typography.caption, color: Colors.textSecondary },
  fab: {
    position: 'absolute',
    bottom: 100,
    right: Spacing.lg,
    borderRadius: 28,
    overflow: 'hidden',
    ...Shadow.soft,
  },
  fabGradient: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  modal: { flex: 1, backgroundColor: Colors.background },
  modalDrag: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    paddingTop: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: { ...Typography.h3, color: Colors.text },
  placeHeader: {
    padding: Spacing.lg,
    paddingTop: Spacing.md,
    alignItems: 'center',
    position: 'relative',
  },
  closeButton: {
    position: 'absolute',
    right: Spacing.md,
    top: Spacing.md,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeEmoji: { fontSize: 40, marginBottom: 8 },
  placeName: { ...Typography.h3, color: Colors.white, textAlign: 'center' },
  placeAddress: {
    ...Typography.bodySmall,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
    marginTop: 4,
  },
  placeRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.sm,
  },
  placeRatingText: { ...Typography.bodySmall, color: 'rgba(255,255,255,0.9)' },
  verifiedBadge: {
    marginTop: 8,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: BorderRadius.full,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  verifiedText: { ...Typography.caption, color: Colors.white, fontWeight: '600' },
  placeContent: { flex: 1, padding: Spacing.lg },
  descriptionBox: {
    backgroundColor: Colors.surfaceVariant,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  descriptionText: { ...Typography.body, color: Colors.text, lineHeight: 22 },
  reviewsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  reviewsTitle: { ...Typography.h4, color: Colors.text },
  addReviewBtn: {
    backgroundColor: Colors.surfaceVariant,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  addReviewText: { ...Typography.bodySmall, color: Colors.primary, fontWeight: '600' },
  noReviews: {
    padding: Spacing.xl,
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderStyle: 'dashed',
    borderWidth: 2,
    borderColor: Colors.border,
  },
  noReviewsText: { ...Typography.body, color: Colors.textSecondary },
  reviewCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    ...Shadow.medium,
  },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  reviewAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewAvatarText: { ...Typography.body, color: Colors.primary, fontWeight: '700' },
  reviewAuthor: { ...Typography.bodySmall, fontWeight: '600', color: Colors.text },
  reviewComment: { ...Typography.bodySmall, color: Colors.textSecondary, lineHeight: 20 },
  reviewTagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  reviewTag: {
    backgroundColor: Colors.surfaceVariant,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  reviewTagText: { ...Typography.caption, color: Colors.primary },
  reviewForm: { padding: Spacing.lg },
  ratingLabel: { ...Typography.body, fontWeight: '600', color: Colors.text, marginBottom: 8, marginTop: Spacing.md },
  ratingRow: { flexDirection: 'row', gap: 8, marginBottom: Spacing.md },
  ratingStar: { fontSize: 32, opacity: 0.3 },
  ratingStarActive: { opacity: 1 },
  reviewInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    height: 100,
    textAlignVertical: 'top',
    fontSize: 16,
    color: Colors.text,
    backgroundColor: Colors.surface,
  },
  tagsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.lg },
  tagOption: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  tagOptionSelected: { borderColor: Colors.primary, backgroundColor: Colors.surfaceVariant },
  tagOptionText: { ...Typography.bodySmall, color: Colors.textSecondary },
  tagOptionTextSelected: { color: Colors.primary, fontWeight: '600' },
  submitReviewBtn: { borderRadius: BorderRadius.full, overflow: 'hidden', marginBottom: 40 },
  submitGradient: { paddingVertical: 16, alignItems: 'center' },
  submitText: { ...Typography.button, color: Colors.white },
});
