/**
 * WebGL Context Manager
 * Ensures only one WebGL context is active at a time to prevent conflicts
 */

class WebGLContextManager {
  private static instance: WebGLContextManager
  private activeContext: WebGLRenderingContext | WebGL2RenderingContext | null = null
  private activeCanvas: HTMLCanvasElement | null = null
  private contextListeners: Set<(context: WebGLRenderingContext | WebGL2RenderingContext | null) => void> = new Set()
  private contextHistory: Array<{ canvas: HTMLCanvasElement; timestamp: number }> = []

  private constructor() {}

  static getInstance(): WebGLContextManager {
    if (!WebGLContextManager.instance) {
      WebGLContextManager.instance = new WebGLContextManager()
    }
    return WebGLContextManager.instance
  }

  /**
   * Register a new WebGL context
   * If another context is already active, it will be disposed
   */
  registerContext(canvas: HTMLCanvasElement, context: WebGLRenderingContext | WebGL2RenderingContext): boolean {
    console.log('[WebGL Manager] Registering new context for canvas:', canvas.id || 'unnamed')
    
    // If there's already an active context from a different canvas, dispose it
    if (this.activeContext && this.activeCanvas && this.activeCanvas !== canvas) {
      console.log('[WebGL Manager] Disposing previous context to prevent conflicts')
      this.disposeContext()
    }

    this.activeContext = context
    this.activeCanvas = canvas

    // Track context history for debugging
    this.contextHistory.push({ canvas, timestamp: Date.now() })
    if (this.contextHistory.length > 10) {
      this.contextHistory.shift() // Keep only last 10 entries
    }

    // Notify listeners
    this.contextListeners.forEach(listener => listener(context))

    return true
  }

  /**
   * Unregister a WebGL context
   */
  unregisterContext(canvas: HTMLCanvasElement): void {
    if (this.activeCanvas === canvas) {
      console.log('[WebGL Manager] Unregistering active context')
      this.disposeContext()
    }
  }

  /**
   * Dispose the current context
   */
  private disposeContext(): void {
    if (this.activeContext && this.activeCanvas) {
      console.log('[WebGL Manager] Disposing WebGL context')
      
      // Notify listeners that context is being disposed
      this.contextListeners.forEach(listener => listener(null))
      
      // Clear the context
      this.activeContext = null
      this.activeCanvas = null
    }
  }

  /**
   * Get the currently active context
   */
  getActiveContext(): WebGLRenderingContext | WebGL2RenderingContext | null {
    return this.activeContext
  }

  /**
   * Check if a context is currently active
   */
  hasActiveContext(): boolean {
    return this.activeContext !== null
  }

  /**
   * Check if there's a potential conflict with rapid context switching
   */
  hasRapidContextSwitching(): boolean {
    if (this.contextHistory.length < 3) return false
    
    const now = Date.now()
    const recent = this.contextHistory.slice(-3)
    
    // Check if we've had 3 context switches in the last 2 seconds
    const timeSpan = now - recent[0].timestamp
    return timeSpan < 2000
  }

  /**
   * Add a listener for context changes
   */
  addContextListener(listener: (context: WebGLRenderingContext | WebGL2RenderingContext | null) => void): () => void {
    this.contextListeners.add(listener)
    
    // Return unsubscribe function
    return () => {
      this.contextListeners.delete(listener)
    }
  }

  /**
   * Force dispose all contexts (for cleanup)
   */
  disposeAll(): void {
    console.log('[WebGL Manager] Force disposing all contexts')
    this.disposeContext()
    this.contextListeners.clear()
    this.contextHistory = []
  }

  /**
   * Get context history for debugging
   */
  getContextHistory(): Array<{ canvas: HTMLCanvasElement; timestamp: number }> {
    return [...this.contextHistory]
  }
}

export const webglContextManager = WebGLContextManager.getInstance()

/**
 * Hook to manage WebGL context registration
 */
export function useWebGLContext() {
  const registerContext = (canvas: HTMLCanvasElement, context: WebGLRenderingContext | WebGL2RenderingContext) => {
    return webglContextManager.registerContext(canvas, context)
  }

  const unregisterContext = (canvas: HTMLCanvasElement) => {
    webglContextManager.unregisterContext(canvas)
  }

  const hasActiveContext = () => {
    return webglContextManager.hasActiveContext()
  }

  return {
    registerContext,
    unregisterContext,
    hasActiveContext,
    hasRapidContextSwitching: webglContextManager.hasRapidContextSwitching.bind(webglContextManager),
    getActiveContext: webglContextManager.getActiveContext.bind(webglContextManager),
    getContextHistory: webglContextManager.getContextHistory.bind(webglContextManager)
  }
}
