"use client"

import { useState } from "react"
import { useFurnitureStore } from "@/store/furniture-store"

export default function GridToggleButton() {
  const isGridVisible = useFurnitureStore(state => state.isGridVisible)
  const toggleGridVisibility = useFurnitureStore(state => state.toggleGridVisibility)
  
  // Local hover state
  const [isHovered, setIsHovered] = useState(false)
  
  return (
    <button
      className={`p-3 rounded-full bg-white shadow-md transition-all 
                ${isHovered ? 'scale-110' : ''}`}
      onClick={toggleGridVisibility}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-label={isGridVisible ? "Hide Grid" : "Show Grid"}
      title={isGridVisible ? "Hide Grid" : "Show Grid"}
    >
      {isGridVisible ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M21.92 11.6C19.9 6.91 16.1 4 12 4C7.9 4 4.1 6.91 2.08 11.6C2.02 11.72 1.99 11.86 1.99 12C1.99 12.14 2.02 12.28 2.08 12.4C4.1 17.09 7.9 20 12 20C16.1 20 19.9 17.09 21.92 12.4C22.03 12.16 22.03 11.84 21.92 11.6ZM12 18C8.83 18 5.83 15.71 4.1 12C5.83 8.29 8.83 6 12 6C15.17 6 18.17 8.29 19.9 12C18.17 15.71 15.17 18 12 18ZM12 8C9.79 8 8 9.79 8 12C8 14.21 9.79 16 12 16C14.21 16 16 14.21 16 12C16 9.79 14.21 8 12 8ZM12 14C10.9 14 10 13.1 10 12C10 10.9 10.9 10 12 10C13.1 10 14 10.9 14 12C14 13.1 13.1 14 12 14Z" fill="#2563EB"/>
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 6C15.79 6 19.17 8.13 20.82 12C20.23 13.45 19.4 14.73 18.31 15.75L19.74 17.18C21.04 15.88 22.06 14.33 22.82 12.6C22.93 12.36 22.99 12.09 22.99 11.83C22.99 11.56 22.93 11.3 22.82 11.06C20.83 5.87 16.72 3 12 3C10.6 3 9.26 3.25 8.01 3.73L9.93 5.65C10.5 5.25 11.2 6 12 6ZM2.71 3.56C2.32 3.95 2.32 4.58 2.71 4.97L4.68 6.94C3.06 8.34 1.77 10.17 1.18 12.4C1.07 12.64 1.01 12.9 1.01 13.17C1.01 13.44 1.07 13.7 1.18 13.94C3.17 19.13 7.28 22 12 22C13.8 22 15.47 21.53 16.98 20.69L20.31 24.02C20.7 24.41 21.33 24.41 21.72 24.02C22.11 23.63 22.11 23 21.72 22.61L4.1 4.97L3.12 3.97L2.71 3.56ZM12 18C8.21 18 4.83 15.87 3.18 12C4.17 9.8 5.78 8.12 7.74 7.07L9.5 8.83C8.88 9.58 8.5 10.55 8.5 11.61C8.5 14.09 10.11 16.11 12.34 16.57L14 18.23C13.36 18.4 12.69 18.5 12 18.5V18ZM14.07 13.94C13.87 14.1 13.64 14.23 13.39 14.31L10.69 11.61C10.77 11.36 10.9 11.13 11.06 10.93C11.65 10.28 12.76 10.25 13.39 10.88C14.01 11.5 13.99 12.62 13.34 13.19L14.07 13.94Z" fill="#5d5d5d"/>
        </svg>
      )}
    </button>
  )
}
