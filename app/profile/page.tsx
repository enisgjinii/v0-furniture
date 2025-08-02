import { ProfileForm } from "@/components/profile/profile-form"
import { PasswordChange } from "@/components/profile/password-change"
import { AccountDeletion } from "@/components/profile/account-deletion"

export default function ProfilePage() {
  return (
    <div className="container mx-auto py-10">
      <h1 className="text-3xl font-bold mb-6">Profile Settings</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h2 className="text-xl font-semibold mb-3">Update Profile</h2>
          <ProfileForm />
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-3">Change Password</h2>
          <PasswordChange />
        </div>
      </div>

      <div className="mt-12">
        <h2 className="text-xl font-semibold mb-3">Account Deletion</h2>
        <AccountDeletion />
      </div>
    </div>
  )
}
