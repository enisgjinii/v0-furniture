// Create a basic Database type if it doesn't exist
export type Database = {
  public: {
    Tables: {
      patterns: {
        Row: {
          id: string
          name: string
          category?: string
          finishType?: string
          color_hex?: string
          thumbnail_url?: string
          price_factor?: number
          created_at?: string
          updated_at?: string
          length?: number
          width?: number
          thickness?: number
          texture_repeat_x?: number
          texture_repeat_y?: number
          is_premium?: boolean
        }
        Insert: {
          id?: string
          name: string
          category?: string
          finishType?: string
          color_hex?: string
          thumbnail_url?: string
          price_factor?: number
          created_at?: string
          updated_at?: string
          length?: number
          width?: number
          thickness?: number
          texture_repeat_x?: number
          texture_repeat_y?: number
          is_premium?: boolean
        }
        Update: {
          id?: string
          name?: string
          category?: string
          finishType?: string
          color_hex?: string
          thumbnail_url?: string
          price_factor?: number
          created_at?: string
          updated_at?: string
          length?: number
          width?: number
          thickness?: number
          texture_repeat_x?: number
          texture_repeat_y?: number
          is_premium?: boolean
        }
      }
      furniture_configurations: {
        Row: any
        Insert: any
        Update: any
      }
      profiles: {
        Row: {
          id: string
          full_name?: string
          avatar_url?: string
          website?: string
          bio?: string
          preferences?: any
          created_at?: string
          updated_at?: string
        }
        Insert: {
          id: string
          full_name?: string
          avatar_url?: string
          website?: string
          bio?: string
          preferences?: any
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string
          avatar_url?: string
          website?: string
          bio?: string
          preferences?: any
          updated_at?: string
        }
      }
    }
  }
}

// Profile type for easier usage in components
export type Profile = Database['public']['Tables']['profiles']['Row']
