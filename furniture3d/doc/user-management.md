# User Management Implementation Plan

## Current Authentication Setup

Our furniture builder platform currently has the following authentication features:

1. **Authentication Methods**:
   - Email/Password authentication
   - Google OAuth authentication

2. **Authentication Components**:
   - `AuthButton` - Login/logout button with state management
   - `AuthModal` - Modal dialog for authentication
   - `EmailAuth` - Email and password sign-up/sign-in form

3. **User Authentication Flow**:
   - Login with email/password or Google OAuth
   - Session management with Supabase Auth
   - Logout functionality

4. **Data Storage**:
   - Row-level security (RLS) for furniture configurations
   - User configurations linked to authenticated users

## Identified Gaps

1. **No dedicated user profile page** - Users can't view or edit their profile information
2. **Limited profile data management** - No way to update name, avatar, etc.
3. **Missing password reset functionality**
4. **No account deletion option**
5. **No email verification visual feedback**
6. **Limited user metadata collection** during registration

## Implementation Plan

### 1. Create User Profile Page

Create a dedicated profile management page that allows users to:
- View and edit their profile information
- Change password
- Delete account

\`\`\`typescript
// app/profile/page.tsx
"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/utils/supabase-client"
import ProfileForm from "@/components/profile/profile-form"
import PasswordChange from "@/components/profile/password-change"
import AccountDeletion from "@/components/profile/account-deletion"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"

export default function ProfilePage() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const checkUser = async () => {
      const { data, error } = await supabase.auth.getSession()
      
      if (error || !data.session) {
        // Redirect to home if not authenticated
        router.push("/")
        return
      }
      
      setUser(data.session.user)
      setLoading(false)
    }
    
    checkUser()
  }, [router])
  
  if (loading) {
    return <ProfileSkeleton />
  }
  
  return (
    <div className="container mx-auto py-10 max-w-3xl">
      <h1 className="text-3xl font-bold mb-8">Account Settings</h1>
      
      <Tabs defaultValue="profile">
        <TabsList className="mb-8">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>
        
        <TabsContent value="profile">
          <ProfileForm user={user} />
        </TabsContent>
        
        <TabsContent value="security">
          <div className="space-y-8">
            <PasswordChange />
            <AccountDeletion />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function ProfileSkeleton() {
  return (
    <div className="container mx-auto py-10 max-w-3xl">
      <Skeleton className="h-10 w-48 mb-8" />
      <Skeleton className="h-8 w-full max-w-md mb-4" />
      <Skeleton className="h-24 w-full max-w-md mb-8" />
      <Skeleton className="h-8 w-full max-w-md mb-4" />
      <Skeleton className="h-24 w-full max-w-md" />
    </div>
  )
}
\`\`\`

### 2. Develop Profile Components

#### Profile Form

\`\`\`typescript
// components/profile/profile-form.tsx
"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/utils/supabase-client"
import AvatarUpload from "./avatar-upload"
import { User } from "@supabase/supabase-js"

interface ProfileFormProps {
  user: User
}

export default function ProfileForm({ user }: ProfileFormProps) {
  const [fullName, setFullName] = useState("")
  const [loading, setLoading] = useState(false)
  const [profile, setProfile] = useState<any>(null)
  const { toast } = useToast()

  useEffect(() => {
    const loadProfile = async () => {
      try {
        // Load the profile data from the profiles table
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single()

        if (error) throw error

        setProfile(data)
        setFullName(data?.full_name || user.user_metadata?.full_name || "")
      } catch (error) {
        console.error("Error loading profile:", error)
      }
    }

    loadProfile()
  }, [user])

  const updateProfile = async () => {
    try {
      setLoading(true)

      // Update user metadata
      const { error: metadataError } = await supabase.auth.updateUser({
        data: { full_name: fullName }
      })

      if (metadataError) throw metadataError

      // Update profile in profiles table
      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          full_name: fullName,
          updated_at: new Date().toISOString()
        })

      if (profileError) throw profileError

      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully."
      })
    } catch (error) {
      console.error("Error updating profile:", error)
      toast({
        title: "Update failed",
        description: "There was a problem updating your profile.",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile Information</CardTitle>
        <CardDescription>
          Update your account profile information and avatar
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <AvatarUpload 
          userId={user.id}
          avatarUrl={profile?.avatar_url || null} 
        />
        
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" value={user.email} disabled />
          <p className="text-sm text-muted-foreground">
            Your email address cannot be changed
          </p>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="name">Full Name</Label>
          <Input 
            id="name" 
            value={fullName} 
            onChange={(e) => setFullName(e.target.value)} 
            placeholder="Your full name"
          />
        </div>
        
        <Button onClick={updateProfile} disabled={loading}>
          {loading ? "Updating..." : "Update Profile"}
        </Button>
      </CardContent>
    </Card>
  )
}
\`\`\`

#### Avatar Upload Component

\`\`\`typescript
// components/profile/avatar-upload.tsx
"use client"

import { useState, useEffect } from "react"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { supabase } from "@/utils/supabase-client"
import { useToast } from "@/hooks/use-toast"
import { Upload, X } from "lucide-react"

interface AvatarUploadProps {
  userId: string
  avatarUrl: string | null
}

export default function AvatarUpload({ userId, avatarUrl }: AvatarUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState<string | null>(avatarUrl)
  const [previewUrl, setPreviewUrl] = useState<string | null>(avatarUrl)
  const { toast } = useToast()

  // Update the preview when the avatarUrl changes
  useEffect(() => {
    if (avatarUrl) {
      setCurrentAvatarUrl(avatarUrl)
      setPreviewUrl(avatarUrl)
    }
  }, [avatarUrl])

  const uploadAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true)

      if (!event.target.files || event.target.files.length === 0) {
        throw new Error("You must select an image to upload.")
      }

      const file = event.target.files[0]
      const fileExt = file.name.split(".").pop()
      const fileName = `${userId}-${Math.random().toString(36).substring(2)}.${fileExt}`
      const filePath = `avatars/${fileName}`

      // Create a preview URL for immediate visual feedback
      const objectUrl = URL.createObjectURL(file)
      setPreviewUrl(objectUrl)

      // Upload the file to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file)

      if (uploadError) throw uploadError

      // Get the public URL
      const { data } = supabase.storage.from("avatars").getPublicUrl(filePath)
      const publicUrl = data.publicUrl

      // Update the profile with the new avatar URL
      const { error: updateError } = await supabase
        .from("profiles")
        .upsert({
          id: userId,
          avatar_url: publicUrl,
          updated_at: new Date().toISOString()
        })

      if (updateError) throw updateError

      // Update state
      setCurrentAvatarUrl(publicUrl)
      
      toast({
        title: "Avatar updated",
        description: "Your profile picture has been updated successfully."
      })
    } catch (error) {
      console.error("Error uploading avatar:", error)
      toast({
        title: "Upload failed",
        description: "There was a problem uploading your avatar.",
        variant: "destructive"
      })
      // Revert preview to current avatar
      setPreviewUrl(currentAvatarUrl)
    } finally {
      setUploading(false)
    }
  }

  const removeAvatar = async () => {
    try {
      setUploading(true)

      if (!currentAvatarUrl) return

      // Extract the file path from the URL
      const filePathMatch = currentAvatarUrl.match(/avatars\/(.+)/)
      if (filePathMatch && filePathMatch[1]) {
        const filePath = `avatars/${filePathMatch[1]}`
        
        // Remove from storage
        await supabase.storage.from("avatars").remove([filePath])
      }

      // Update profile
      const { error: updateError } = await supabase
        .from("profiles")
        .upsert({
          id: userId,
          avatar_url: null,
          updated_at: new Date().toISOString()
        })

      if (updateError) throw updateError

      // Update state
      setCurrentAvatarUrl(null)
      setPreviewUrl(null)
      
      toast({
        title: "Avatar removed",
        description: "Your profile picture has been removed."
      })
    } catch (error) {
      console.error("Error removing avatar:", error)
      toast({
        title: "Removal failed",
        description: "There was a problem removing your avatar.",
        variant: "destructive"
      })
    } finally {
      setUploading(false)
    }
  }

  const getInitials = () => {
    // Get user initials for avatar fallback
    return "U"
  }

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <Avatar className="h-24 w-24">
        {previewUrl ? (
          <AvatarImage src={previewUrl} alt="Profile" />
        ) : (
          <AvatarFallback className="text-2xl">{getInitials()}</AvatarFallback>
        )}
      </Avatar>
      
      <div className="flex flex-col gap-2">
        <Label htmlFor="avatar" className="cursor-pointer">
          <div className="flex items-center gap-2">
            <Button variant="outline" type="button" disabled={uploading}>
              <Upload className="h-4 w-4 mr-2" />
              {uploading ? "Uploading..." : "Upload Avatar"}
            </Button>
          </div>
          <input
            id="avatar"
            type="file"
            accept="image/*"
            onChange={uploadAvatar}
            disabled={uploading}
            className="sr-only"
          />
        </Label>
        
        {currentAvatarUrl && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={removeAvatar}
            disabled={uploading}
            className="text-destructive"
          >
            <X className="h-4 w-4 mr-2" />
            Remove Avatar
          </Button>
        )}
        
        <p className="text-sm text-muted-foreground">
          JPG, GIF or PNG. Max size 1MB.
        </p>
      </div>
    </div>
  )
}
\`\`\`

#### Password Change Component

\`\`\`typescript
// components/profile/password-change.tsx
"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/utils/supabase-client"

export default function PasswordChange() {
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (newPassword !== confirmPassword) {
      toast({
        title: "Passwords don't match",
        description: "Your new password and confirmation don't match.",
        variant: "destructive"
      })
      return
    }
    
    try {
      setLoading(true)
      
      // Update the password
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      })
      
      if (error) throw error
      
      // Clear form
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
      
      toast({
        title: "Password updated",
        description: "Your password has been updated successfully."
      })
    } catch (error) {
      console.error("Error updating password:", error)
      toast({
        title: "Update failed",
        description: "There was a problem updating your password.",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Change Password</CardTitle>
        <CardDescription>
          Update your account password
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="current-password">Current Password</Label>
            <Input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="new-password">New Password</Label>
            <Input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirm New Password</Label>
            <Input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>
          
          <Button type="submit" disabled={loading}>
            {loading ? "Updating..." : "Update Password"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
\`\`\`

#### Account Deletion Component

\`\`\`typescript
// components/profile/account-deletion.tsx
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
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/utils/supabase-client"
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
      
      // Delete user account
      const { error } = await supabase.auth.admin.deleteUser(
        (await supabase.auth.getUser()).data.user.id
      )
      
      if (error) throw error
      
      // Sign out
      await supabase.auth.signOut()
      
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
\`\`\`

### 3. Add Password Reset Flow

\`\`\`typescript
// components/password-reset-request.tsx
"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { supabase } from "@/utils/supabase-client"
import { useToast } from "@/hooks/use-toast"

export function PasswordResetRequest() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const { toast } = useToast()

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      setLoading(true)
      
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      
      if (error) throw error
      
      setSent(true)
      toast({
        title: "Reset link sent",
        description: "Check your email for a password reset link.",
      })
    } catch (error) {
      console.error("Error requesting password reset:", error)
      toast({
        title: "Request failed",
        description: "There was a problem sending the reset link.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }
  
  if (sent) {
    return (
      <div className="text-center py-4">
        <h3 className="text-lg font-medium mb-2">Check your email</h3>
        <p className="text-sm text-muted-foreground">
          We've sent a password reset link to <strong>{email}</strong>
        </p>
        <p className="text-sm text-muted-foreground mt-2">
          Don't see it? Check your spam folder or{" "}
          <button 
            className="text-blue-600 hover:underline" 
            onClick={() => setSent(false)}
          >
            try again
          </button>
        </p>
      </div>
    )
  }
  
  return (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <h3 className="text-lg font-medium">Reset your password</h3>
        <p className="text-sm text-muted-foreground">
          Enter your email address and we'll send you a link to reset your password.
        </p>
      </div>
      
      <form onSubmit={handleResetRequest} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="reset-email">Email</Label>
          <Input
            id="reset-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.com"
            required
          />
        </div>
        
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Sending..." : "Send Reset Link"}
        </Button>
      </form>
    </div>
  )
}
\`\`\`

### 4. Add Reset Password Page

\`\`\`typescript
// app/reset-password/page.tsx
"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/utils/supabase-client"

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const { toast } = useToast()
  const searchParams = useSearchParams()

  // Check if we have a hash parameter (Supabase adds this to the reset URL)
  useEffect(() => {
    const hash = window.location.hash
    if (!hash) {
      setError("Invalid or expired password reset link")
    }
  }, [])

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (password !== confirmPassword) {
      setError("Passwords don't match")
      return
    }
    
    try {
      setLoading(true)
      setError(null)
      
      // Update the user's password
      const { error } = await supabase.auth.updateUser({ password })
      
      if (error) throw error
      
      toast({
        title: "Password updated",
        description: "Your password has been updated successfully.",
      })
      
      // Redirect to home page or login
      router.push("/")
    } catch (error) {
      console.error("Error resetting password:", error)
      setError("There was a problem resetting your password. Try again or request a new reset link.")
    } finally {
      setLoading(false)
    }
  }
  
  return (
    <div className="container mx-auto py-10 max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>Reset Your Password</CardTitle>
          <CardDescription>
            Enter a new password for your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="p-4 mb-4 text-sm text-red-700 bg-red-100 rounded-lg">
              {error}
            </div>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">New Password</Label>
                <Input
                  id="new-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm New Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>
              
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Updating..." : "Reset Password"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
\`\`\`

### 5. Create Email Verification Page

\`\`\`typescript
// app/verify/page.tsx
"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { supabase } from "@/utils/supabase-client"

export default function VerifyPage() {
  const [verifying, setVerifying] = useState(true)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const verifyEmail = async () => {
      try {
        // The token should be in the hash fragment, which Supabase SDK handles automatically
        // We just need to check if we're logged in afterward
        
        const { data, error } = await supabase.auth.getSession()
        
        if (error) {
          throw error
        }
        
        if (data.session) {
          setSuccess(true)
        } else {
          setError("Email verification failed or expired. Please try again.")
        }
      } catch (error) {
        console.error("Verification error:", error)
        setError("An error occurred during verification. Please try again.")
      } finally {
        setVerifying(false)
      }
    }
    
    verifyEmail()
  }, [])
  
  const handleContinue = () => {
    // Redirect to builder or home page
    router.push(success ? "/builder" : "/")
  }
  
  return (
    <div className="container mx-auto py-20 max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>Email Verification</CardTitle>
          <CardDescription>
            Verifying your email address
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          {verifying && (
            <div className="flex flex-col items-center gap-4 py-6">
              <div className="h-12 w-12 rounded-full border-4 border-t-blue-500 animate-spin"></div>
              <p>Verifying your email address...</p>
            </div>
          )}
          
          {!verifying && success && (
            <div className="space-y-4 py-6">
              <div className="flex justify-center">
                <div className="h-16 w-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" className="h-8 w-8">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              </div>
              <h3 className="text-lg font-medium">Email Verified Successfully!</h3>
              <p className="text-sm text-muted-foreground">
                Your email has been verified. You can now use all features of the application.
              </p>
              <Button onClick={handleContinue} className="mt-4">
                Continue to App
              </Button>
            </div>
          )}
          
          {!verifying && error && (
            <div className="space-y-4 py-6">
              <div className="flex justify-center">
                <div className="h-16 w-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" className="h-8 w-8">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </div>
              </div>
              <h3 className="text-lg font-medium">Verification Failed</h3>
              <p className="text-sm text-muted-foreground">{error}</p>
              <Button onClick={handleContinue} className="mt-4">
                Return to Home
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
\`\`\`

### 6. Update the AuthModal Component

Update the existing `AuthModal` component to include the password reset option:

\`\`\`typescript
// In components/auth-modal.tsx

// Add the import
import { PasswordResetRequest } from "@/components/password-reset-request"

// Inside the AuthModal component
export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const [loading, setLoading] = useState(false)
  const [view, setView] = useState<"login" | "reset">("login")
  const { toast } = useToast()

  if (!isOpen) return null

  // ...existing code...

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">
            {view === "login" ? "Sign In" : "Reset Password"}
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {view === "login" ? (
          <div className="space-y-6">
            <Button variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={loading}>
              {loading ? "Processing..." : "Continue with Google"}
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-gray-500">Or continue with</span>
              </div>
            </div>

            <EmailAuth />
            
            <div className="text-center">
              <button 
                type="button" 
                className="text-sm text-blue-600 hover:underline" 
                onClick={() => setView("reset")}
              >
                Forgot your password?
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <PasswordResetRequest />
            
            <div className="text-center">
              <button 
                type="button" 
                className="text-sm text-blue-600 hover:underline" 
                onClick={() => setView("login")}
              >
                Back to login
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
\`\`\`

### 7. Update Supabase Client Utility

Add the necessary functions to `supabase-client.ts`:

\`\`\`typescript
// Add these functions to utils/supabase-client.ts

// Get user profile data
export async function getUserProfile(userId: string) {
  try {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single()

    if (error) throw error

    return data
  } catch (error) {
    console.error("Error getting user profile:", error)
    return null
  }
}

// Update user profile
export async function updateUserProfile(userId: string, updates: Partial<Profile>) {
  try {
    const client = getSupabaseClient()
    const { error } = await client
      .from("profiles")
      .upsert({
        id: userId,
        ...updates,
        updated_at: new Date().toISOString(),
      })

    if (error) throw error

    return true
  } catch (error) {
    console.error("Error updating user profile:", error)
    throw error
  }
}

// Update user metadata
export async function updateUserMetadata(metadata: Record<string, any>) {
  try {
    const client = getSupabaseClient()
    const { error } = await client.auth.updateUser({
      data: metadata,
    })

    if (error) throw error

    return true
  } catch (error) {
    console.error("Error updating user metadata:", error)
    throw error
  }
}
\`\`\`

## Implementation Timeline

1. **Week 1: Core Authentication Enhancements**
   - Create user profile page (`app/profile/page.tsx`)
   - Implement profile form component
   - Add password reset functionality

2. **Week 2: Profile Management**
   - Implement avatar upload and management
   - Create password change component
   - Add account deletion feature

3. **Week 3: Email Verification & Testing**
   - Implement email verification pages
   - Add email verification handling
   - Test all authentication flows

4. **Week 4: Refinement & Integration**
   - Polish UI/UX for all authentication components
   - Fix any issues found during testing
   - Documentation and handover

## Security Considerations

1. Always use HTTPS for all authentication-related requests
2. Implement rate limiting for sensitive operations
3. Enforce strong password policies
4. Use secure storage for user data
5. Implement proper session management
6. Apply the principle of least privilege for database access

## Future Enhancements

1. Multi-factor authentication (MFA)
2. Social login providers (Facebook, Apple, Twitter)
3. User activity logging and analytics
4. Advanced user role management
5. Account recovery options
