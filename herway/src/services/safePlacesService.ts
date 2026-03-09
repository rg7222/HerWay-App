import supabase from './supabase';

export interface SafePlace {
  id: string;
  name: string;
  category: 'cafe' | 'hotel' | 'police' | 'hospital' | 'transport' | 'shopping' | 'other';
  latitude: number;
  longitude: number;
  address: string;
  description?: string;
  safety_rating: number; // 1-5
  review_count: number;
  verified: boolean;
  added_by: string;
  created_at: string;
}

export interface SafePlaceReview {
  id: string;
  place_id: string;
  user_id: string;
  rating: number;
  comment: string;
  tags: string[];
  author_name: string;
  created_at: string;
}

export const SAMPLE_SAFE_PLACES: Omit<SafePlace, 'id' | 'added_by' | 'created_at'>[] = [
  {
    name: "Luna Café",
    category: 'cafe',
    latitude: 40.7580,
    longitude: -73.9855,
    address: "742 Broadway, New York, NY",
    description: "Women-friendly café with safe seating, well-lit, staff trained in safety protocols.",
    safety_rating: 4.8,
    review_count: 47,
    verified: true,
  },
  {
    name: "The Meridian Hotel",
    category: 'hotel',
    latitude: 40.7614,
    longitude: -73.9776,
    address: "15 W 55th St, New York, NY",
    description: "Female-friendly hotel with 24/7 front desk, keycard access, and women-only floors.",
    safety_rating: 4.9,
    review_count: 132,
    verified: true,
  },
  {
    name: "Midtown Police Precinct",
    category: 'police',
    latitude: 40.7549,
    longitude: -73.9840,
    address: "306 W 54th St, New York, NY",
    description: "24/7 police station. Female officers available on request.",
    safety_rating: 4.5,
    review_count: 23,
    verified: true,
  },
  {
    name: "Central Park Medical Center",
    category: 'hospital',
    latitude: 40.7743,
    longitude: -73.9654,
    address: "1185 Park Ave, New York, NY",
    description: "Emergency services available. Female doctors on call.",
    safety_rating: 4.6,
    review_count: 61,
    verified: true,
  },
  {
    name: "Blossoms Wellness Spa",
    category: 'other',
    latitude: 40.7505,
    longitude: -73.9934,
    address: "340 W 34th St, New York, NY",
    description: "Women-only wellness space. Safe haven with lounge area.",
    safety_rating: 5.0,
    review_count: 89,
    verified: true,
  },
  {
    name: "Grand Central Station",
    category: 'transport',
    latitude: 40.7527,
    longitude: -73.9772,
    address: "89 E 42nd St, New York, NY",
    description: "Well-lit major transit hub. Security present 24/7. Help desks available.",
    safety_rating: 4.3,
    review_count: 215,
    verified: true,
  },
  {
    name: "The Sanctuary Bookstore & Café",
    category: 'cafe',
    latitude: 40.7282,
    longitude: -73.9942,
    address: "45 Bleecker St, New York, NY",
    description: "Feminist bookstore and café. Community notice board, safe space.",
    safety_rating: 4.9,
    review_count: 72,
    verified: true,
  },
  {
    name: "Macy's Herald Square",
    category: 'shopping',
    latitude: 40.7506,
    longitude: -73.9971,
    address: "151 W 34th St, New York, NY",
    description: "Large shopping center with security, multiple exits, and customer service desks.",
    safety_rating: 4.2,
    review_count: 98,
    verified: true,
  },
];

export const CATEGORY_ICONS: Record<SafePlace['category'], string> = {
  cafe: '☕',
  hotel: '🏨',
  police: '👮',
  hospital: '🏥',
  transport: '🚇',
  shopping: '🛍️',
  other: '⭐',
};

export const CATEGORY_COLORS: Record<SafePlace['category'], string> = {
  cafe: '#8B5CF6',
  hotel: '#3B82F6',
  police: '#1D4ED8',
  hospital: '#EF4444',
  transport: '#F59E0B',
  shopping: '#10B981',
  other: '#FF6B9D',
};

class SafePlacesService {
  async getSafePlaces(
    latitude?: number,
    longitude?: number,
    radiusKm: number = 10
  ): Promise<SafePlace[]> {
    try {
      const { data, error } = await supabase
        .from('safe_places')
        .select('*')
        .order('safety_rating', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching safe places:', error);
      return [];
    }
  }

  async getReviews(placeId: string): Promise<SafePlaceReview[]> {
    try {
      const { data, error } = await supabase
        .from('place_reviews')
        .select('*, profiles(full_name)')
        .eq('place_id', placeId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map((r: any) => ({
        ...r,
        author_name: r.profiles?.full_name || 'Anonymous',
      }));
    } catch (error) {
      console.error('Error fetching reviews:', error);
      return [];
    }
  }

  async addReview(
    userId: string,
    placeId: string,
    rating: number,
    comment: string,
    tags: string[]
  ): Promise<boolean> {
    try {
      const { error } = await supabase.from('place_reviews').insert({
        user_id: userId,
        place_id: placeId,
        rating,
        comment,
        tags,
      });

      if (error) throw error;

      // Update the place's average rating
      await this.updatePlaceRating(placeId);
      return true;
    } catch (error) {
      console.error('Error adding review:', error);
      return false;
    }
  }

  async addSafePlace(
    userId: string,
    place: Omit<SafePlace, 'id' | 'added_by' | 'created_at' | 'review_count' | 'verified'>
  ): Promise<SafePlace | null> {
    try {
      const { data, error } = await supabase
        .from('safe_places')
        .insert({ ...place, added_by: userId, review_count: 0, verified: false })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error adding safe place:', error);
      return null;
    }
  }

  private async updatePlaceRating(placeId: string): Promise<void> {
    const { data } = await supabase
      .from('place_reviews')
      .select('rating')
      .eq('place_id', placeId);

    if (data && data.length > 0) {
      const avg = data.reduce((sum, r) => sum + r.rating, 0) / data.length;
      await supabase
        .from('safe_places')
        .update({ safety_rating: Math.round(avg * 10) / 10, review_count: data.length })
        .eq('id', placeId);
    }
  }

  async seedSampleData(userId: string): Promise<void> {
    const existing = await this.getSafePlaces();
    if (existing.length > 0) return;

    for (const place of SAMPLE_SAFE_PLACES) {
      await supabase.from('safe_places').insert({
        ...place,
        added_by: userId,
        review_count: place.review_count,
        verified: place.verified,
      });
    }
  }
}

export const safePlacesService = new SafePlacesService();
export default safePlacesService;
