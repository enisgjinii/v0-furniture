export interface Pattern {
  id: string
  name: string
  finishType?: string
  category?: string
  color?: string | null
  color_hex?: string | null
  thumbnail_url: string | null
  texture_url?: string | null
  price_factor?: number
  is_premium?: boolean
  created_at?: string
  updated_at?: string
  length?: number
  width?: number
  thickness?: number
  texture_repeat_x?: number
  texture_repeat_y?: number
}

export interface PatternWithFinishes extends Pattern {
  finishes?: Pattern[]
}

export interface PatternCategory {
  id: string
  name: string
  description?: string
}
