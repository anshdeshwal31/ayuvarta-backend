import { createClient } from '@/lib/supabase/server'
import { AyurvedicDB } from '@/lib/database'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(_request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user profile from our database
    const userProfile = await AyurvedicDB.getUserProfile(user.id)

    if (!userProfile) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get user's diet plans
    const dietPlans = await AyurvedicDB.getActiveDietPlans(user.id)

    // Get user's dosha scores
    const doshaScores = await AyurvedicDB.getUserAssessmentHistory(user.id)

    // Format user profile with new structure
    interface UserProfileData {
      user_id: string;
      name: string;
      email: string;
      phone_number: string;
      height_cm: number;
      weight_kg: number;
      bmi: number;
      location: string;
      primary_dosha: string;
      secondary_dosha: string;
      allergies: any[];
      dietary_preferences: string;
      cuisine_preference: string;
    }

    const profile = userProfile as UserProfileData;
    const formattedProfile = userProfile ? {
      user_id: profile.user_id,
      name: profile.name,
      email: profile.email,
      phone_number: profile.phone_number,
      height_cm: profile.height_cm,
      weight_kg: profile.weight_kg,
      bmi: profile.bmi,
      location: profile.location,
      user_profile: {
        primary_dosha: profile.primary_dosha,
        secondary_dosha: profile.secondary_dosha,
        allergies: profile.allergies || [],
        preferences: profile.dietary_preferences,
        cuisine: profile.cuisine_preference || ""
      },
      diet_plans: dietPlans,
      dosha_scores: doshaScores
    } : null

    return NextResponse.json({ user: formattedProfile })
  } catch (error) {
    console.error('Error fetching user profile:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { name, phone_number, height_cm, weight_kg, bmi, current_treatment_id } = await request.json()

    // Update user profile using PostgreSQL
    const updatedProfile = await AyurvedicDB.updateUserProfile(user.id, {
      name,
      phone_number,
      height_cm,
      weight_kg,
      bmi,
      current_treatment_id,
    })

    return NextResponse.json({ profile: updatedProfile })
  } catch (error) {
    console.error('Error updating profile:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}