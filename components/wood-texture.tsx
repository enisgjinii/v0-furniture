"use client"

import React from 'react'

interface WoodTextureProps {
  materialName: string
  patternType?: string
  className?: string
  id?: string
  children?: React.ReactNode
}

// Wood Texture Component - Creates realistic wood grain patterns
export const WoodTexture: React.FC<WoodTextureProps> = ({ 
  materialName, 
  patternType, 
  className = "", 
  id, 
  children 
}) => {
  const name = materialName.toLowerCase()
  const pattern = patternType || name
  const patternId = id || `pattern-${Math.random().toString(36).substr(2, 9)}`

  // Generate wood grain pattern based on material type
  const getWoodPattern = () => {
    if (pattern.includes("oak") || name.includes("oak")) {
      if (pattern.includes("white") || name.includes("white")) {
        return (
          <div className={`relative overflow-hidden ${className}`}>
            <div className="absolute inset-0 bg-gradient-to-br from-amber-50 via-amber-100 to-amber-200"></div>
            <svg className="absolute inset-0 w-full h-full opacity-30">
              <defs>
                <pattern id={`oak-grain-${patternId}`} x="0" y="0" width="40" height="20" patternUnits="userSpaceOnUse">
                  <path d="M0,10 Q10,5 20,10 T40,10" stroke="#d97706" strokeWidth="0.5" fill="none" opacity="0.6" />
                  <path d="M0,15 Q15,12 30,15 T40,15" stroke="#b45309" strokeWidth="0.3" fill="none" opacity="0.4" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#oak-grain-${patternId})`} />
            </svg>
            {children}
          </div>
        )
      } else if (pattern.includes("brown") || name.includes("brown")) {
        return (
          <div className={`relative overflow-hidden ${className}`}>
            <div className="absolute inset-0 bg-gradient-to-br from-amber-600 via-amber-700 to-amber-800"></div>
            <svg className="absolute inset-0 w-full h-full opacity-40">
              <defs>
                <pattern
                  id={`oak-brown-grain-${patternId}`}
                  x="0"
                  y="0"
                  width="35"
                  height="18"
                  patternUnits="userSpaceOnUse"
                >
                  <path d="M0,9 Q8,4 17,9 T35,9" stroke="#451a03" strokeWidth="0.8" fill="none" />
                  <path d="M0,14 Q12,11 25,14 T35,14" stroke="#78350f" strokeWidth="0.5" fill="none" opacity="0.7" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#oak-brown-grain-${patternId})`} />
            </svg>
            {children}
          </div>
        )
      } else {
        return (
          <div className={`relative overflow-hidden ${className}`}>
            <div className="absolute inset-0 bg-gradient-to-br from-amber-200 via-amber-300 to-amber-400"></div>
            <svg className="absolute inset-0 w-full h-full opacity-35">
              <defs>
                <pattern
                  id={`oak-natural-grain-${patternId}`}
                  x="0"
                  y="0"
                  width="38"
                  height="19"
                  patternUnits="userSpaceOnUse"
                >
                  <path d="M0,9.5 Q9,5 19,9.5 T38,9.5" stroke="#92400e" strokeWidth="0.6" fill="none" />
                  <path d="M0,14 Q14,11 28,14 T38,14" stroke="#b45309" strokeWidth="0.4" fill="none" opacity="0.6" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#oak-natural-grain-${patternId})`} />
            </svg>
            {children}
          </div>
        )
      }
    } else if (pattern.includes("ash") || name.includes("ash")) {
      return (
        <div className={`relative overflow-hidden ${className}`}>
          <div className="absolute inset-0 bg-gradient-to-br from-stone-100 via-stone-200 to-stone-300"></div>
          <svg className="absolute inset-0 w-full h-full opacity-25">
            <defs>
              <pattern id={`ash-grain-${patternId}`} x="0" y="0" width="45" height="22" patternUnits="userSpaceOnUse">
                <path d="M0,11 Q11,7 22,11 T45,11" stroke="#78716c" strokeWidth="0.4" fill="none" />
                <path d="M0,16 Q18,13 36,16 T45,16" stroke="#a8a29e" strokeWidth="0.3" fill="none" opacity="0.8" />
                <path d="M0,6 Q7,3 15,6 T45,6" stroke="#57534e" strokeWidth="0.2" fill="none" opacity="0.6" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#ash-grain-${patternId})`} />
          </svg>
          {children}
        </div>
      )
    } else if (pattern.includes("walnut") || name.includes("walnut")) {
      return (
        <div className={`relative overflow-hidden ${className}`}>
          <div className="absolute inset-0 bg-gradient-to-br from-amber-900 via-amber-800 to-stone-700"></div>
          <svg className="absolute inset-0 w-full h-full opacity-35">
            <defs>
              <pattern id={`walnut-grain-${patternId}`} x="0" y="0" width="42" height="21" patternUnits="userSpaceOnUse">
                <path d="M0,10.5 Q10,6 21,10.5 T42,10.5" stroke="#1c1917" strokeWidth="0.7" fill="none" />
                <path d="M0,16 Q16,13 32,16 T42,16" stroke="#44403c" strokeWidth="0.4" fill="none" opacity="0.8" />
                <path d="M0,5 Q8,2 16,5 T42,5" stroke="#292524" strokeWidth="0.3" fill="none" opacity="0.6" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#walnut-grain-${patternId})`} />
          </svg>
          {children}
        </div>
      )
    } else if (pattern.includes("maple") || name.includes("maple")) {
      return (
        <div className={`relative overflow-hidden ${className}`}>
          <div className="absolute inset-0 bg-gradient-to-br from-yellow-50 via-yellow-100 to-amber-100"></div>
          <svg className="absolute inset-0 w-full h-full opacity-20">
            <defs>
              <pattern id={`maple-grain-${patternId}`} x="0" y="0" width="48" height="24" patternUnits="userSpaceOnUse">
                <path d="M0,12 Q12,9 24,12 T48,12" stroke="#d97706" strokeWidth="0.3" fill="none" />
                <path d="M0,18 Q18,15 36,18 T48,18" stroke="#f59e0b" strokeWidth="0.2" fill="none" opacity="0.7" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#maple-grain-${patternId})`} />
          </svg>
          {children}
        </div>
      )
    } else if (pattern.includes("cherry") || name.includes("cherry")) {
      return (
        <div className={`relative overflow-hidden ${className}`}>
          <div className="absolute inset-0 bg-gradient-to-br from-orange-200 via-orange-300 to-red-300"></div>
          <svg className="absolute inset-0 w-full h-full opacity-30">
            <defs>
              <pattern id={`cherry-grain-${patternId}`} x="0" y="0" width="40" height="20" patternUnits="userSpaceOnUse">
                <path d="M0,10 Q10,6 20,10 T40,10" stroke="#c2410c" strokeWidth="0.5" fill="none" />
                <path d="M0,15 Q15,12 30,15 T40,15" stroke="#ea580c" strokeWidth="0.3" fill="none" opacity="0.8" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#cherry-grain-${patternId})`} />
          </svg>
          {children}
        </div>
      )
    } else if (pattern.includes("beech") || name.includes("beech")) {
      return (
        <div className={`relative overflow-hidden ${className}`}>
          <div className="absolute inset-0 bg-gradient-to-br from-yellow-100 via-orange-100 to-orange-200"></div>
          <svg className="absolute inset-0 w-full h-full opacity-25">
            <defs>
              <pattern id={`beech-grain-${patternId}`} x="0" y="0" width="44" height="22" patternUnits="userSpaceOnUse">
                <path d="M0,11 Q11,8 22,11 T44,11" stroke="#c2410c" strokeWidth="0.4" fill="none" />
                <path d="M0,16 Q16,13 32,16 T44,16" stroke="#ea580c" strokeWidth="0.3" fill="none" opacity="0.7" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#beech-grain-${patternId})`} />
          </svg>
          {children}
        </div>
      )
    }

    // Default wood texture
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <div className="absolute inset-0 bg-gradient-to-br from-amber-100 via-amber-200 to-amber-300"></div>
        <svg className="absolute inset-0 w-full h-full opacity-30">
          <defs>
            <pattern id={`default-grain-${patternId}`} x="0" y="0" width="40" height="20" patternUnits="userSpaceOnUse">
              <path d="M0,10 Q10,6 20,10 T40,10" stroke="#b45309" strokeWidth="0.5" fill="none" />
              <path d="M0,15 Q15,12 30,15 T40,15" stroke="#d97706" strokeWidth="0.3" fill="none" opacity="0.7" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#default-grain-${patternId})`} />
        </svg>
        {children}
      </div>
    )
  }

  return getWoodPattern()
}
