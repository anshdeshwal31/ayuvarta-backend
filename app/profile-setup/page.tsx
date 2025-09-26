import { createClient } from '@/lib/supabase/server'
import { AyurvedicDB } from '@/lib/database'
import { redirect } from 'next/navigation'
import { ProfileCompletionForm } from '@/components/profile-completion-form'

export default async function ProfileSetupPage() {
  const supabase = await createClient()
  
  const { data: { user }, error } = await supabase.auth.getUser()
  
  if (error || !user) {
    redirect('/auth/login')
  }

  // Fetch user data from our PostgreSQL database
  let userData = await AyurvedicDB.getUserProfile(user.id)
  
  // If user doesn't exist in our database, create them
  if (!userData) {
    userData = await AyurvedicDB.createUserProfile({
      id: user.id,
      email: user.email || '',
      name: user.user_metadata?.full_name || undefined,
    })
  }

  // Check if profile is complete
  const isProfileComplete = userData && 
    (userData as any).name && 
    (userData as any).height_cm && 
    (userData as any).weight_kg

  // If profile is complete, redirect to dashboard
  if (isProfileComplete) {
    redirect('/dashboard')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Complete Your Profile
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Help us personalize your Ayurvedic journey by providing some basic information
          </p>
        </div>
        <ProfileCompletionForm user={userData} />
      </div>
    </div>
  )
}