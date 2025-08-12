"use client"

import type React from "react"

import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import SaveDesignDialog from "@/components/save-design-dialog"
import { saveDesign, type SaveDesignPayload } from "@/utils/save-design"
import { useToast } from "@/components/ui/use-toast"
import { getSupabaseClient } from "@/utils/supabase-client"
import { Settings2 } from "lucide-react"
import { AuthModal } from "@/components/auth-modal"

type SaveDesignControlProps = {
  // Return the data you want to persist
  getPayload: () => Omit<SaveDesignPayload, "name">
  // If editing an existing design, pass its id so we update instead of create
  designId?: string
  // Optional default name
  defaultName?: string
  // Called after successful save
  onSaved?: (id: string) => void
  // Optional: custom trigger
  renderTrigger?: (onClick: () => void, isSaving: boolean) => React.ReactNode
}

export function SaveDesignControl({
  getPayload,
  designId,
  defaultName = "My Design",
  onSaved,
  renderTrigger,
}: SaveDesignControlProps) {
  const supabase = useMemo(() => getSupabaseClient(), [])
  const { toast } = useToast()
  const [authChecked, setAuthChecked] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [showAuth, setShowAuth] = useState(false)

  const [showDialog, setShowDialog] = useState(false)
  const [saving, setSaving] = useState(false)

  // Check auth status on mount and when auth changes
  useEffect(() => {
    let mounted = true
    async function checkSession() {
      const { data } = await supabase.auth.getSession()
      if (!mounted) return
      setIsAuthenticated(!!data.session)
      setAuthChecked(true)
    }
    checkSession()
    const { data: sub } = supabase.auth.onAuthStateChange(() => checkSession())
    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [supabase])

  const onClickSave = () => {
    if (!isAuthenticated) {
      setShowAuth(true)
      return
    }
    setShowDialog(true)
  }

  async function handleConfirmSave(values: { name: string }) {
    try {
      setSaving(true)
      const payload = getPayload()
      const { id } = await saveDesign({
        ...payload,
        id: designId,
        name: values.name,
      })
      toast({
        title: "Design saved",
        description: "Your design has been saved to My Projects.",
      })
      onSaved?.(id)
    } catch (err: any) {
      toast({
        title: "Save failed",
        description: err?.message || "There was a problem saving your design.",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      {renderTrigger ? (
        renderTrigger(onClickSave, saving)
      ) : (
        <Button onClick={onClickSave} disabled={!authChecked || saving}>
          <Settings2 className="h-4 w-4 mr-2" />
          Save
        </Button>
      )}

      {/* Auth flow */}
      <AuthModal isOpen={showAuth} onClose={() => setShowAuth(false)} />

      {/* Name dialog */}
      <SaveDesignDialog
        open={showDialog}
        onOpenChange={setShowDialog}
        initialName={defaultName}
        onSave={handleConfirmSave}
      />
    </>
  )
}
