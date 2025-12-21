import { BookOpen, Table, Archive, Monitor, Tv, Home } from "lucide-react"

export const FURNITURE_TYPES = {
  "basic-wardrobe": {
    name: "Basic Wardrobe",
    description: "Professional wardrobe with fronts, back panel, and front door",
    width: 60,
    height: 200,
    depth: 50,
    category: "storage",
    basePrice: 399,
    icon: Home,
    modelUrl: "/models/furniture/basic-wardrobe.glb",
    hasModel3D: true,
  },
  closet: {
    name: "Closet",
    description: "Spacious wardrobe with adjustable shelves and hanging space",
    width: 100,
    height: 200,
    depth: 50,
    category: "storage",
    basePrice: 299,
    icon: BookOpen,
  },
  cabinet: {
    name: "Cabinet",
    description: "Versatile storage cabinet with shelves",
    width: 80,
    height: 120,
    depth: 40,
    category: "storage",
    basePrice: 199,
    icon: Archive,
  },
  table: {
    name: "Table",
    description: "Adjustable height dining or work table",
    width: 120,
    height: 75,
    depth: 80,
    category: "surface",
    basePrice: 149,
    icon: Table,
  },
  desk: {
    name: "Desk",
    description: "Modern work desk with cable management",
    width: 140,
    height: 75,
    depth: 70,
    category: "work",
    basePrice: 179,
    icon: Monitor,
  },
  sideboard: {
    name: "Sideboard",
    description: "Low storage unit perfect for living rooms",
    width: 160,
    height: 80,
    depth: 45,
    category: "storage",
    basePrice: 249,
    icon: Tv,
  },
  bookshelf: {
    name: "Bookshelf",
    description: "Open shelving unit for books and display",
    width: 80,
    height: 180,
    depth: 30,
    category: "storage",
    basePrice: 129,
    icon: BookOpen,
  },
}

export const MATERIAL_CATEGORIES = [
  {
    id: "premium-decor",
    name: "Premium Decor",
    description: "High-quality melamine finish boards",
    info: "Premium Decor options are sourced from leading manufacturers like Egger and Kronospan, offering modern, durable finishes.",
    options: [
      {
        id: "white",
        name: "White",
        color: "#FFFFFF",
        description: "A crisp, clean finish (e.g., Egger U104 Alabaster White or Kronospan K101 PE White)",
        price: 1.2,
      },
      {
        id: "grey",
        name: "Grey",
        color: "#CCCCCC",
        description: "A sleek, neutral tone (e.g., Egger U708 Light Grey or Kronospan 8534 BS Light Grey)",
        price: 1.2,
      },
      {
        id: "black",
        name: "Black",
        color: "#222222",
        description: "A bold, sophisticated look (e.g., Egger U999 Black or Kronospan K019 PW Black)",
        price: 1.3,
      },
      {
        id: "beige",
        name: "Beige",
        color: "#E8D0A9",
        description: "A warm, subtle hue (e.g., Egger U200 Beige or Kronospan 8548 SN Natural Beige)",
        price: 1.2,
      },
    ],
  },
  {
    id: "wood-veneer",
    name: "Wood Veneer",
    description: "Natural wood veneer finish",
    info: "Wood Veneer options provide authentic wood appearance with the stability of engineered boards.",
    options: [
      {
        id: "oak",
        name: "Oak",
        color: "#DEB887",
        description: "Classic oak wood grain with natural warmth",
        price: 1.5,
      },
      {
        id: "walnut",
        name: "Walnut",
        color: "#8B4513",
        description: "Rich walnut with deep brown tones",
        price: 1.7,
      },
      {
        id: "maple",
        name: "Maple",
        color: "#F5DEB3",
        description: "Light maple with subtle grain pattern",
        price: 1.4,
      },
      {
        id: "cherry",
        name: "Cherry",
        color: "#CD853F",
        description: "Warm cherry wood with reddish undertones",
        price: 1.6,
      },
    ],
  },
  {
    id: "high-gloss",
    name: "High Gloss",
    description: "Glossy acrylic finish",
    info: "High Gloss finishes provide a modern, reflective surface that's easy to clean and maintain.",
    options: [
      {
        id: "gloss-white",
        name: "Gloss White",
        color: "#FFFFFF",
        description: "Brilliant white with mirror-like finish",
        price: 1.8,
      },
      {
        id: "gloss-black",
        name: "Gloss Black",
        color: "#000000",
        description: "Deep black with high-gloss reflection",
        price: 1.8,
      },
      {
        id: "gloss-red",
        name: "Gloss Red",
        color: "#FF0000",
        description: "Vibrant red with glossy finish",
        price: 2.0,
      },
      {
        id: "gloss-blue",
        name: "Gloss Blue",
        color: "#0000FF",
        description: "Bold blue with high-gloss surface",
        price: 2.0,
      },
    ],
  },
]

export const FINISHES = [
  { id: "natural", name: "Natural", factor: 1.0 },
  { id: "matte", name: "Matte", factor: 1.1 },
  { id: "satin", name: "Satin", factor: 1.15 },
  { id: "gloss", name: "Gloss", factor: 1.2 },
  { id: "textured", name: "Textured", factor: 1.25 },
]

export const DOOR_TYPES = [
  { id: "none", name: "No Doors" },
  { id: "single", name: "Single Door" },
  { id: "single-left", name: "Single Door (Left)" },
  { id: "single-right", name: "Single Door (Right)" },
  { id: "double", name: "Double Doors" },
  { id: "sliding", name: "Sliding Doors" },
  { id: "folding", name: "Folding Doors" },
]

export const HANDLE_TYPES = [
  { id: "none", name: "No Handle" },
  { id: "bar", name: "Bar Handle" },
  { id: "knob", name: "Knob" },
  { id: "integrated", name: "Integrated" },
  { id: "rail", name: "Rail Handle" },
  { id: "edge", name: "Edge Pull" },
]

export const BASE_TYPES = [
  { id: "none", name: "No Base" },
  { id: "standard", name: "Standard Base" },
  { id: "legs", name: "Legs" },
  { id: "plinth", name: "Plinth Base" },
  { id: "floating", name: "Wall Mounted" },
]

export const LEG_STYLES = [
  { id: "round", name: "Round" },
  { id: "square", name: "Square" },
  { id: "tapered", name: "Tapered" },
  { id: "hairpin", name: "Hairpin" },
]

export const EDGE_TYPES = [
  { id: "none", name: "No Edge" },
  { id: "abs", name: "ABS Edge" },
  { id: "pvc", name: "PVC Edge" },
  { id: "wood", name: "Wood Edge" },
  { id: "aluminum", name: "Aluminum Edge" },
]

export const BEVEL_TYPES = [
  {
    id: "without",
    name: "Without bevel",
    description: "Standard rectangular furniture piece",
    icon: "📦",
    dimensions: { width: 300, height: 200, depth: 60 },
    comingSoon: false,
  },
  {
    id: "left",
    name: "Bevel left",
    description: "Diagonal cut on the left side",
    icon: "📐",
    dimensions: { width: 300, height: 200, depth: 60, bevelWidth: 120 },
    comingSoon: false,
  },
  {
    id: "right",
    name: "Bevel right",
    description: "Diagonal cut on the right side",
    icon: "📐",
    dimensions: { width: 300, height: 200, depth: 60, bevelWidth: 120 },
    comingSoon: false,
  },
  {
    id: "back",
    name: "Bevel back",
    description: "Diagonal cut on the back",
    icon: "📐",
    dimensions: { width: 300, height: 200, depth: 60, bevelDepth: 34, bevelHeight: 120 },
    comingSoon: false,
  },
]

export const HINGE_TYPES = [
  { id: "standard", name: "Standard Hinges" },
  { id: "soft-close", name: "Soft Close Hinges" },
  { id: "push-open", name: "Push to Open" },
  { id: "invisible", name: "Invisible Hinges" },
]

export const BASE_PRICES = {
  "basic-wardrobe": 399,
  closet: 299,
  cabinet: 199,
  table: 149,
  desk: 179,
  sideboard: 249,
  bookshelf: 129,
}

export const TAB_CATEGORIES = {
  ROW_ONE: [
    { id: "type", label: "Type" },
    { id: "dimensions", label: "Size" },
    { id: "material", label: "Material" },
    { id: "back", label: "Back" },
  ],
  ROW_TWO: [
    { id: "structure", label: "Structure" },
    { id: "base", label: "Base" },
    { id: "drawers", label: "Drawers" },
    { id: "doors", label: "Doors" },
  ],
}
