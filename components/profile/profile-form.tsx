"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/components/ui/use-toast"
import { getSupabaseClient } from "@/utils/supabase-client"
import AvatarUpload from "./avatar-upload"
import type { User } from "@supabase/supabase-js"
import type { Profile } from "@/types/supabase"

export interface ProfileFormProps {
  user?: User | null
}

export function ProfileForm({ user: propUser }: ProfileFormProps) {
  const [user, setUser] = useState<User | null>(propUser || null)
  const [fullName, setFullName] = useState("")
  const [website, setWebsite] = useState("")
  const [bio, setBio] = useState("")
  const [loading, setLoading] = useState(false)
  const [profile, setProfile] = useState<Profile | null>(null)
  const { toast } = useToast()

  // Fetch user if not provided as prop
  useEffect(() => {
    if (propUser) {
      setUser(propUser)
      return
    }
    
    const fetchUser = async () => {
      const supabase = getSupabaseClient()
      const { data: { user: currentUser } } = await supabase.auth.getUser()
      setUser(currentUser)
    }
    fetchUser()
  }, [propUser])

  useEffect(() => {
    if (!user) return

    const loadProfile = async () => {
      try {
        const supabase = getSupabaseClient()
        // Load the profile data from the profiles table
        const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).single()

        if (error) throw error

        setProfile(data)
        setFullName(data?.full_name || user.user_metadata?.full_name || "")
        setWebsite(data?.website || "")
        setBio(data?.bio || "")
      } catch (error) {
        console.error("Error loading profile:", error)
      }
    }

    loadProfile()
  }, [user])

  const updateProfile = async () => {
    if (!user) return

    try {
      setLoading(true)
      console.log("Starting profile update...")
      const supabase = getSupabaseClient()

      // Update user metadata with all relevant fields
      console.log("Updating auth metadata with:", { full_name: fullName, website, bio })
      const { data: metaData, error: metadataError } = await supabase.auth.updateUser({
        data: {
          full_name: fullName,
          website: website,
          bio: bio,
        },
      })

      if (metadataError) {
        console.error("Metadata update error:", metadataError)
        throw metadataError
      }

      console.log("Auth metadata updated successfully:", metaData)

      // Update profile in profiles table
      console.log("Updating profiles table...")
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          full_name: fullName,
          website,
          bio,
          updated_at: new Date().toISOString(),
        })
        .select()

      if (profileError) {
        console.error("Profile update error:", profileError)
        throw profileError
      }

      console.log("Profile updated successfully:", profileData)

      // Update profile state
      setProfile(profileData?.[0] || null)

      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      })
    } catch (error) {
      console.error("Error updating profile:", error)
      toast({
        title: "Update failed",
        description: "There was a problem updating your profile.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  if (!user) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile Information</CardTitle>
        <CardDescription>Update your account profile information and avatar</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <AvatarUpload userId={user.id} avatarUrl={profile?.avatar_url || null} />

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" value={user.email} disabled />
          <p className="text-sm text-muted-foreground">Your email address cannot be changed</p>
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

        <div className="space-y-2">
          <Label htmlFor="website">Website</Label>
          <Input
            id="website"
            type="url"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://example.com"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="bio">Bio</Label>
          <Textarea
            id="bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell us about yourself"
            rows={3}
          />
        </div>

        <Button onClick={updateProfile} disabled={loading}>
          {loading ? "Updating..." : "Update Profile"}
        </Button>
      </CardContent>
    </Card>
  )
}

export default ProfileForm
