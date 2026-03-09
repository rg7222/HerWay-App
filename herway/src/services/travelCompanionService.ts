import supabase from './supabase';

export interface TravelProfile {
  id: string;
  user_id: string;
  destination: string;
  destination_country: string;
  travel_start: string;
  travel_end: string;
  travel_style: string[];
  looking_for: string[];
  budget_range: 'budget' | 'mid-range' | 'luxury';
  accommodation: string[];
  languages: string[];
  about_trip: string;
  profile_pic?: string;
  full_name: string;
  home_city: string;
  age_range?: string;
  is_active: boolean;
  created_at: string;
}

export interface Connection {
  id: string;
  requester_id: string;
  recipient_id: string;
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
  requester_profile?: TravelProfile;
  recipient_profile?: TravelProfile;
}

export interface ChatMessage {
  id: string;
  connection_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  sender_name?: string;
}

export const TRAVEL_STYLES = [
  'Adventure', 'Cultural', 'Relaxation', 'Foodie', 'Backpacker',
  'Luxury', 'Photography', 'Nature', 'Nightlife', 'Budget'
];

export const LOOKING_FOR = [
  'Travel buddy', 'Day trips', 'City explorer', 'Accommodation sharing',
  'Language exchange', 'Local guides', 'Safety companion'
];

class TravelCompanionService {
  async createTravelProfile(
    userId: string,
    profile: Omit<TravelProfile, 'id' | 'user_id' | 'created_at'>
  ): Promise<TravelProfile | null> {
    try {
      // Deactivate existing profiles
      await supabase
        .from('travel_profiles')
        .update({ is_active: false })
        .eq('user_id', userId);

      const { data, error } = await supabase
        .from('travel_profiles')
        .insert({ ...profile, user_id: userId, is_active: true })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creating travel profile:', error);
      return null;
    }
  }

  async findCompatibleTravelers(
    userId: string,
    destination?: string,
    travelStyle?: string[]
  ): Promise<TravelProfile[]> {
    try {
      let query = supabase
        .from('travel_profiles')
        .select('*')
        .eq('is_active', true)
        .neq('user_id', userId);

      if (destination) {
        query = query.ilike('destination', `%${destination}%`);
      }

      const { data, error } = await query
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      // Client-side style filtering if provided
      if (travelStyle && travelStyle.length > 0) {
        return (data || []).filter((profile) =>
          profile.travel_style?.some((s: string) => travelStyle.includes(s))
        );
      }

      return data || [];
    } catch (error) {
      console.error('Error finding travelers:', error);
      return [];
    }
  }

  async sendConnectionRequest(
    requesterId: string,
    recipientId: string
  ): Promise<boolean> {
    try {
      // Check for existing connection
      const { data: existing } = await supabase
        .from('connections')
        .select('id')
        .or(`requester_id.eq.${requesterId},recipient_id.eq.${requesterId}`)
        .or(`requester_id.eq.${recipientId},recipient_id.eq.${recipientId}`)
        .single();

      if (existing) return false;

      const { error } = await supabase.from('connections').insert({
        requester_id: requesterId,
        recipient_id: recipientId,
        status: 'pending',
      });

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error sending connection request:', error);
      return false;
    }
  }

  async respondToConnection(
    connectionId: string,
    status: 'accepted' | 'declined'
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('connections')
        .update({ status })
        .eq('id', connectionId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error responding to connection:', error);
      return false;
    }
  }

  async getConnections(userId: string): Promise<Connection[]> {
    try {
      const { data, error } = await supabase
        .from('connections')
        .select(`
          *,
          requester:profiles!connections_requester_id_fkey(id, full_name, avatar_url),
          recipient:profiles!connections_recipient_id_fkey(id, full_name, avatar_url)
        `)
        .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching connections:', error);
      return [];
    }
  }

  async getChatMessages(connectionId: string): Promise<ChatMessage[]> {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*, profiles(full_name)')
        .eq('connection_id', connectionId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return (data || []).map((m: any) => ({
        ...m,
        sender_name: m.profiles?.full_name,
      }));
    } catch (error) {
      console.error('Error fetching messages:', error);
      return [];
    }
  }

  async sendMessage(
    connectionId: string,
    senderId: string,
    content: string
  ): Promise<ChatMessage | null> {
    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({ connection_id: connectionId, sender_id: senderId, content })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error sending message:', error);
      return null;
    }
  }

  subscribeToMessages(
    connectionId: string,
    onMessage: (message: ChatMessage) => void
  ) {
    return supabase
      .channel(`messages:${connectionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `connection_id=eq.${connectionId}`,
        },
        (payload) => {
          onMessage(payload.new as ChatMessage);
        }
      )
      .subscribe();
  }

  async getMyTravelProfile(userId: string): Promise<TravelProfile | null> {
    try {
      const { data, error } = await supabase
        .from('travel_profiles')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true)
        .single();

      if (error) return null;
      return data;
    } catch {
      return null;
    }
  }
}

export const travelCompanionService = new TravelCompanionService();
export default travelCompanionService;
