"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { getSupabaseClient } from "@/utils/supabase-client"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import ProfileForm from "@/components/profile/profile-form"
import PasswordChange from "@/components/profile/password-change"
import AccountDeletion from "@/components/profile/account-deletion"
import { User } from "@supabase/supabase-js"

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const checkUser = async () => {
      const supabase = getSupabaseClient()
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
