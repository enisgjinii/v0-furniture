"use client"

import type React from "react"
import { createContext, useContext, useReducer, useEffect } from "react"
import { toast } from "@/hooks/use-toast"
import type { WoodMaterial } from "@/utils/wood-materials-service"
import type { EdgeOption } from "@/utils/edge-options-service"

export interface PlateOrder {
  id: string
  position: number
  quantity: number
  length: number
  width: number
  lengthEdges: number
  widthEdges: number
  notes: string
}

export interface CartItem {
  id: string
  type: "plate-order" | "furniture-configuration"
  material?: WoodMaterial
  thickness?: number
  edgeOption?: EdgeOption
  plates?: PlateOrder[]
  configurationData?: any // For furniture configurations
  summary: {
    totalPlates?: number
    totalArea?: number
    totalPrice: number
    orderDate: string
    description?: string
  }
  addedAt: string
}

interface CartState {
  items: CartItem[]
  totalItems: number
  totalPrice: number
  isLoading: boolean
}

type CartAction =
  | { type: "ADD_ITEM"; payload: CartItem }
  | { type: "REMOVE_ITEM"; payload: string }
  | { type: "UPDATE_QUANTITY"; payload: { id: string; quantity: number } }
  | { type: "UPDATE_ITEM"; payload: CartItem }
  | { type: "CLEAR_CART" }
  | { type: "LOAD_CART"; payload: CartItem[] }
  | { type: "SET_LOADING"; payload: boolean }

const initialState: CartState = {
  items: [],
  totalItems: 0,
  totalPrice: 0,
  isLoading: false,
}

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "ADD_ITEM": {
      const newItems = [...state.items, action.payload]
      const totalItems = newItems.reduce((sum, item) => sum + (item.summary.totalPlates || 1), 0)
      const totalPrice = newItems.reduce((sum, item) => sum + item.summary.totalPrice, 0)

      return {
        ...state,
        items: newItems,
        totalItems,
        totalPrice,
      }
    }

    case "REMOVE_ITEM": {
      const newItems = state.items.filter((item) => item.id !== action.payload)
      const totalItems = newItems.reduce((sum, item) => sum + (item.summary.totalPlates || 1), 0)
      const totalPrice = newItems.reduce((sum, item) => sum + item.summary.totalPrice, 0)

      return {
        ...state,
        items: newItems,
        totalItems,
        totalPrice,
      }
    }

    case "UPDATE_QUANTITY": {
      const newItems = state.items.map((item) => {
        if (item.id === action.payload.id && item.plates) {
          // Update the quantity of all plates proportionally
          const updatedPlates = item.plates.map((plate) => ({
            ...plate,
            quantity: Math.max(
              1,
              Math.round((plate.quantity * action.payload.quantity) / (item.summary.totalPlates || 1)),
            ),
          }))

          const newTotalPlates = updatedPlates.reduce((sum, plate) => sum + plate.quantity, 0)
          const pricePerPlate = item.summary.totalPrice / (item.summary.totalPlates || 1)
          const newTotalPrice = newTotalPlates * pricePerPlate

          return {
            ...item,
            plates: updatedPlates,
            summary: {
              ...item.summary,
              totalPlates: newTotalPlates,
              totalPrice: newTotalPrice,
            },
          }
        }
        return item
      })

      const totalItems = newItems.reduce((sum, item) => sum + (item.summary.totalPlates || 1), 0)
      const totalPrice = newItems.reduce((sum, item) => sum + item.summary.totalPrice, 0)

      return {
        ...state,
        items: newItems,
        totalItems,
        totalPrice,
      }
    }

    case "UPDATE_ITEM": {
      const newItems = state.items.map((item) => (item.id === action.payload.id ? action.payload : item))
      const totalItems = newItems.reduce((sum, item) => sum + (item.summary.totalPlates || 1), 0)
      const totalPrice = newItems.reduce((sum, item) => sum + item.summary.totalPrice, 0)

      return {
        ...state,
        items: newItems,
        totalItems,
        totalPrice,
      }
    }

    case "CLEAR_CART":
      return {
        ...state,
        items: [],
        totalItems: 0,
        totalPrice: 0,
      }

    case "LOAD_CART":
      const totalItems = action.payload.reduce((sum, item) => sum + (item.summary.totalPlates || 1), 0)
      const totalPrice = action.payload.reduce((sum, item) => sum + item.summary.totalPrice, 0)

      return {
        ...state,
        items: action.payload,
        totalItems,
        totalPrice,
      }

    case "SET_LOADING":
      return {
        ...state,
        isLoading: action.payload,
      }

    default:
      return state
  }
}

interface CartContextType {
  state: CartState
  addItem: (item: Omit<CartItem, "id" | "addedAt">) => void
  removeItem: (id: string) => void
  updateQuantity: (id: string, quantity: number) => void
  updateItem: (item: CartItem) => void
  clearCart: () => void
  getCartItemCount: () => number
  formatPrice: (price: number) => string
}

const CartContext = createContext<CartContextType | undefined>(undefined)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, initialState)

  // Load cart from localStorage on mount
  useEffect(() => {
    const loadCart = async () => {
      try {
        dispatch({ type: "SET_LOADING", payload: true })

        const savedCart = localStorage.getItem("furniture_cart")
        if (savedCart) {
          const cartItems: CartItem[] = JSON.parse(savedCart)
          dispatch({ type: "LOAD_CART", payload: cartItems })
        }
      } catch (error) {
        console.error("Error loading cart:", error)
        toast({
          title: "Error",
          description: "Failed to load cart data",
          variant: "destructive",
        })
      } finally {
        dispatch({ type: "SET_LOADING", payload: false })
      }
    }

    loadCart()
  }, [])

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    if (!state.isLoading) {
      localStorage.setItem("furniture_cart", JSON.stringify(state.items))
    }
  }, [state.items, state.isLoading])

  const addItem = (item: Omit<CartItem, "id" | "addedAt">) => {
    const cartItem: CartItem = {
      ...item,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      addedAt: new Date().toISOString(),
    }

    dispatch({ type: "ADD_ITEM", payload: cartItem })

    toast({
      title: "Added to Cart",
      description: `${item.summary.totalPlates || 1} item${(item.summary.totalPlates || 1) !== 1 ? "s" : ""} added to cart`,
    })
  }

  const removeItem = (id: string) => {
    dispatch({ type: "REMOVE_ITEM", payload: id })

    toast({
      title: "Removed from Cart",
      description: "Item removed from cart",
    })
  }

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(id)
      return
    }

    dispatch({ type: "UPDATE_QUANTITY", payload: { id, quantity } })
  }

  const updateItem = (item: CartItem) => {
    dispatch({ type: "UPDATE_ITEM", payload: item })

    toast({
      title: "Item Updated",
      description: "Cart item has been updated successfully",
    })
  }

  const clearCart = () => {
    dispatch({ type: "CLEAR_CART" })

    toast({
      title: "Cart Cleared",
      description: "All items removed from cart",
    })
  }

  const getCartItemCount = () => {
    return state.totalItems
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
    }).format(price)
  }

  const value: CartContextType = {
    state,
    addItem,
    removeItem,
    updateQuantity,
    updateItem,
    clearCart,
    getCartItemCount,
    formatPrice,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider")
  }
  return context
}
