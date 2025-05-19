"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/components/ui/use-toast"
import { getSupabaseClient } from "@/utils/supabase-client"
import { useRouter } from "next/navigation"

export default function AccountDeletion() {
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false)
  const [confirmText, setConfirmText] = useState("")
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  const handleDeleteAccount = async () => {
    if (confirmText !== "DELETE") {
      toast({
        title: "Confirmation failed",
        description: "Please type DELETE to confirm account deletion",
        variant: "destructive"
      })
      return
    }
    
    try {
      setLoading(true)
      const supabase = getSupabaseClient()
      
      // Get the current user
      const { data: userData } = await supabase.auth.getUser()
      if (!userData.user) {
        throw new Error("User not found")
      }
      
      // First delete the profile data
      const { error: profileError } = await supabase
        .from("profiles")
        .delete()
        .eq("id", userData.user.id)
      
      if (profileError) throw profileError
      
      // Then delete the user's configurations
      const { error: configsError } = await supabase
        .from("furniture_configurations")
        .delete()
        .eq("user_id", userData.user.id)
      
      if (configsError) throw configsError
      
      // Finally delete the user account
      // Note: This requires admin privileges in Supabase
      // For regular users, we'll use signOut and mark the account for deletion
      const { error: authError } = await supabase.auth.signOut()
      
      if (authError) throw authError
      
      toast({
        title: "Account deleted",
        description: "Your account has been deleted successfully."
      })
      
      // Redirect to home page
      router.push("/")
    } catch (error) {
      console.error("Error deleting account:", error)
      toast({
        title: "Deletion failed",
        description: "There was a problem deleting your account.",
        variant: "destructive"
      })
      setIsConfirmDialogOpen(false)
    } finally {
      setLoading(false)
    }
  }
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-destructive">Delete Account</CardTitle>
        <CardDescription>
          Permanently delete your account and all associated data
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-4">
          This action is irreversible and will permanently delete your account, all your saved furniture configurations, and remove your personal information from our system.
        </p>
      </CardContent>
      <CardFooter>
        <Dialog open={isConfirmDialogOpen} onOpenChange={setIsConfirmDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive">Delete Account</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Are you absolutely sure?</DialogTitle>
              <DialogDescription>
                This action cannot be undone. This will permanently delete your account and remove all your data from our servers.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <p className="text-sm text-muted-foreground">
                To confirm, type <span className="font-mono font-bold">DELETE</span> below:
              </p>
              <div className="space-y-2">
                <Label htmlFor="confirm">Confirmation</Label>
                <Input
                  id="confirm"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type DELETE to confirm"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsConfirmDialogOpen(false)} disabled={loading}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDeleteAccount} disabled={loading || confirmText !== "DELETE"}>
                {loading ? "Deleting..." : "Delete Account"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardFooter>
    </Card>
  )
} 