import { createClient } from '@/lib/supabase/server'
import { AyurvedicDB } from '@/lib/database'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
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

    return NextResponse.json({ 
      user: userProfile ? {
        ...(userProfile as any),
        diet_plans: dietPlans,
        dosha_scores: doshaScores
      } : null
    })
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