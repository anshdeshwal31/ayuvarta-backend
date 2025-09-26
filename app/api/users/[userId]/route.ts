import { NextRequest, NextResponse } from 'next/server'
import { createClientForAPI } from '@/lib/supabase/server'
import { AyurvedicDB } from '@/lib/database'

/**
 * GET /users/{userId}
 * 
 * Description: Retrieves a user's complete profile, including physical metrics and their calculated Dosha.
 * Response: { "userId": "...", "name": "...", "email": "...", "phonenumber": "1245231", 
 *           "location": { ... }, "height_cm": 175, "weight_kg": 70, "bmi": 22.8, 
 *           "doshaProfile": { "prakriti": "Vata-Pitta", "vikriti": "Pitta" } }
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const supabase = await createClientForAPI(request)
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { userId } = await params

    // Get user profile
    const userProfile = await AyurvedicDB.getUserProfile(userId)
    
    if (!userProfile) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Get latest dosha scores for the user
    const latestDoshaScores = await AyurvedicDB.getLatestDoshaScores(userId)
    
    // Calculate dosha profile
    let doshaProfile: { prakriti: string | null, vikriti: string | null } = { prakriti: null, vikriti: null }
    if (latestDoshaScores && typeof latestDoshaScores === 'object' && 'vata_score' in latestDoshaScores) {
      const { vata_score, pitta_score, kapha_score } = latestDoshaScores as any
      
      // Determine primary and secondary doshas
      const scores = [
        { name: 'Vata', score: vata_score },
        { name: 'Pitta', score: pitta_score },
        { name: 'Kapha', score: kapha_score }
      ].sort((a, b) => b.score - a.score)
      
      doshaProfile.prakriti = scores[0].name
      doshaProfile.vikriti = scores[0].name // Simplified for now
    }

    // Format response according to specification
    const response = {
      userId: (userProfile as any).user_id,
      name: (userProfile as any).name,
      email: (userProfile as any).email,
      phonenumber: (userProfile as any).phone_number,
      location: null, // Schema doesn't have location fields
      height_cm: (userProfile as any).height_cm,
      weight_kg: (userProfile as any).weight_kg,
      bmi: (userProfile as any).bmi,
      doshaProfile
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Error fetching user profile:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * PUT /users/{userId}
 * 
 * Description: Updates user profile information. The backend should automatically recalculate BMI when height or weight is updated.
 * Request Body: { "name": "Jane Doe", "location": { "city": "Mumbai", "lat": 19.07, "lon": 72.87 }, "height_cm": 175, "weight_kg": 72 }
 * Response: { "success": true, "user": { ... } }
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const supabase = await createClientForAPI(request)
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { userId } = await params
    
    // Parse JSON with error handling
    let updateData;
    try {
      updateData = await request.json();
    } catch (jsonError) {
      console.log({jsonError})
      return NextResponse.json(
        { error: 'Invalid JSON in request body' },
        { status: 400 }
      );
    }

    // Prepare updates object with support for new user profile fields
    interface UpdateData {
      name?: string;
      height_cm?: number;
      weight_kg?: number;
      location?: string;
      primary_dosha?: string;
      secondary_dosha?: string;
      allergies?: any[];
      dietary_preferences?: string;
      cuisine_preference?: string;
      user_profile?: {
        primary_dosha?: string;
        secondary_dosha?: string;
        allergies?: any[];
        preferences?: string;
        cuisine?: string;
      };
      [key: string]: any;
    }
    
    const updates: UpdateData = {}
    
    // Handle basic user profile fields (provided by user during profile completion)
    if (updateData.name) updates.name = updateData.name
    if (updateData.height_cm) updates.height_cm = updateData.height_cm
    if (updateData.weight_kg) updates.weight_kg = updateData.weight_kg
    if (updateData.location) updates.location = updateData.location
    if (updateData.phone_number) updates.phone_number = updateData.phone_number
    
    // Note: Dosha-related fields (primary_dosha, secondary_dosha, allergies, dietary_preferences, cuisine_preference)
    // are managed by the LLM response processing endpoint and should not be updated directly by users
    
    // Get current user data to calculate BMI
    const currentUser = await AyurvedicDB.getUserProfile(userId)
    if (!currentUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Calculate BMI automatically if height or weight is updated
    const height = updates.height_cm || (currentUser as unknown as UpdateData).height_cm
    const weight = updates.weight_kg || (currentUser as unknown as UpdateData).weight_kg
    
    if (height && weight) {
      const heightInMeters = height / 100
      updates.bmi = parseFloat((weight / (heightInMeters * heightInMeters)).toFixed(1))
    }

    // Update user profile
    const updatedUser = await AyurvedicDB.updateUserProfile(userId, updates)

    const updatedProfile = updatedUser as unknown as UpdateData & { user_id: string; email: string; phone_number: string; bmi: number; };
    
    return NextResponse.json({
      success: true,
      user: {
        userId: updatedProfile.user_id,
        name: updatedProfile.name,
        email: updatedProfile.email,
        phonenumber: updatedProfile.phone_number,
        location: updatedProfile.location,
        height_cm: updatedProfile.height_cm,
        weight_kg: updatedProfile.weight_kg,
        bmi: updatedProfile.bmi,
        user_profile: {
          primary_dosha: updatedProfile.primary_dosha,
          secondary_dosha: updatedProfile.secondary_dosha,
          allergies: updatedProfile.allergies || [],
          preferences: updatedProfile.dietary_preferences,
          cuisine: updatedProfile.cuisine_preference || ""
        }
      }
    })

  } catch (error) {
    console.error('Error updating user profile:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}