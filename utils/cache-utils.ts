interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
}

interface CacheStats {
  hits: number
  misses: number
  sets: number
  deletes: number
  clears: number
}

class InMemoryCache {
  private cache = new Map<string, CacheEntry<any>>()
  private stats: CacheStats = {
    hits: 0,
    misses: 0,
    sets: 0,
    deletes: 0,
    clears: 0,
  }

  set<T>(key: string, value: T, ttlMs = 300000): void {
    this.cache.set(key, {
      data: value,
      timestamp: Date.now(),
      ttl: ttlMs,
    })
    this.stats.sets++
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key)

    if (!entry) {
      this.stats.misses++
      return null
    }

    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key)
      this.stats.misses++
      return null
    }

    this.stats.hits++
    return entry.data
  }

  delete(key: string): boolean {
    const deleted = this.cache.delete(key)
    if (deleted) {
      this.stats.deletes++
    }
    return deleted
  }

  clear(): void {
    this.cache.clear()
    this.stats.clears++
  }

  has(key: string): boolean {
    const entry = this.cache.get(key)
    if (!entry) return false

    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key)
      return false
    }

    return true
  }

  size(): number {
    return this.cache.size
  }

  getStats(): CacheStats {
    return { ...this.stats }
  }

  cleanup(): number {
    const now = Date.now()
    let cleaned = 0

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key)
        cleaned++
      }
    }

    return cleaned
  }

  getKeys(): string[] {
    return Array.from(this.cache.keys())
  }
}

// Global cache instance
const globalCache = new InMemoryCache()

// Cleanup expired entries every 5 minutes
setInterval(() => {
  globalCache.cleanup()
}, 300000)

// Generic cache functions
export function setCache<T>(key: string, value: T, ttlMs = 300000): void {
  globalCache.set(key, value, ttlMs)
}

export function getCache<T>(key: string): T | null {
  return globalCache.get(key)
}

export function deleteCache(key: string): boolean {
  return globalCache.delete(key)
}

export function clearCache(): void {
  globalCache.clear()
}

export function getCacheStats(): CacheStats {
  return globalCache.getStats()
}

export function getCacheSize(): number {
  return globalCache.size()
}

// Role-specific cache functions
export function cacheUserRoles(userId: string, roles: string[]): void {
  globalCache.set(`user_roles_${userId}`, roles, 300000)
}

export function getCachedUserRoles(userId: string): string[] | null {
  return globalCache.get(`user_roles_${userId}`)
}

export function clearUserRolesCache(userId: string): void {
  globalCache.delete(`user_roles_${userId}`)
}

export function clearRoleCache(userId?: string): void {
  if (userId) {
    // Clear specific user's role cache
    const patterns = ["user_roles_", "role_check_", "admin_check_"]
    patterns.forEach((pattern) => {
      globalCache.delete(`${pattern}${userId}`)
    })
  } else {
    // Clear all role-related cache
    const keys = globalCache.getKeys()
    keys.forEach((key) => {
      if (key.startsWith("user_roles_") || key.startsWith("role_check_") || key.startsWith("admin_check_")) {
        globalCache.delete(key)
      }
    })
  }
}

export function clearAllRoleCache(): void {
  clearRoleCache()
}

// Cache key generators
export function getRoleCacheKey(userId: string, suffix: string): string {
  return `role_${userId}_${suffix}`
}

export function getCachedRoles(userId: string): string[] | null {
  return getCache<string[]>(getRoleCacheKey(userId, "roles"))
}

export function setCachedRoles(userId: string, roles: string[]): void {
  setCache(getRoleCacheKey(userId, "roles"), roles, 300000)
}
