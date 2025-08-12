"use client"

import type React from "react"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { getSupabaseClient } from "@/utils/supabase-client"
import { toast } from "@/components/ui/use-toast"

type SignInDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function SignInDialog({ open, onOpenChange }: SignInDialogProps) {
  const supabase = getSupabaseClient()
  const [email, setEmail] = useState("")
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || sending) return
    try {
      setSending(true)
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : undefined,
        },
      })
      if (error) throw error
      setSent(true)
      toast({
        title: "Check your inbox",
        description: "We sent you a magic link to sign in.",
      })
    } catch (err: any) {
      toast({
        title: "Sign-in failed",
        description: err?.message || "Could not send magic link.",
        variant: "destructive",
      })
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !sending && onOpenChange(v)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Sign in to save your design</DialogTitle>
          <DialogDescription>Use your email to receive a magic link.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleMagicLink} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="auth-email">Email</Label>
            <Input
              id="auth-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={sending || sent}
              required
            />
          </div>

          <div className="flex gap-2">
            <Button type="submit" className="flex-1" disabled={sending || sent}>
              {sending ? "Sending…" : sent ? "Link sent" : "Send magic link"}
            </Button>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={sending}>
              Close
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
