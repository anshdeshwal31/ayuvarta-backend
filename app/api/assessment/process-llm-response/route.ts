import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { AyurvedicDB } from '@/lib/database'

/**
 * POST /api/assessment/process-llm-response
 * 
 * Description: Processes LLM response after assessment completion
 * - Updates user profile with dosha data from LLM
 * - Stores complete diet recommendations from LLM
 * Body: Complete LLM response with user_profile + food_guidelines + other data
 * Response: { "success": true, "recommendationId": "uuid" }
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const llmResponse = await request.json()
    
    // Validate required structure from LLM
    const {
      user_profile,
      food_guidelines,
      nutrient_guidelines,
      meal_timing,
      portion_guidelines,
      lifestyle_recommendations,
      flexibility_options
    } = llmResponse

    if (!user_profile || !food_guidelines) {
      return NextResponse.json(
        { error: 'Invalid LLM response format. user_profile and food_guidelines are required' },
        { status: 400 }
      )
    }

    // Step 1: Update user profile with dosha data from LLM
    const userProfileUpdates = {
      primary_dosha: user_profile.primary_dosha,
      secondary_dosha: user_profile.secondary_dosha,
      allergies: user_profile.allergies || [],
      dietary_preferences: user_profile.preferences,
      cuisine_preference: user_profile.cuisine || ""
    }

    const updatedUser = await AyurvedicDB.updateUserProfile(user.id, userProfileUpdates)
    
    if (!updatedUser) {
      return NextResponse.json(
        { error: 'Failed to update user profile' },
        { status: 500 }
      )
    }

    // Step 2: Deactivate any existing active recommendations
    await supabase
      .from('diet_recommendations')
      .update({ is_active: false })
      .eq('user_id', user.id)
      .eq('is_active', true)

    // Step 3: Store complete LLM response as diet recommendation
    const { data: newRecommendation, error: insertError } = await supabase
      .from('diet_recommendations')
      .insert({
        user_id: user.id,
        grains: food_guidelines.grains || {},
        vegetables: food_guidelines.vegetables || {},
        fruits: food_guidelines.fruits || {},
        proteins: food_guidelines.proteins || {},
        dairy: food_guidelines.dairy || {},
        spices: food_guidelines.spices || {},
        beverages: food_guidelines.beverages || {},
        nutrient_guidelines: nutrient_guidelines || {},
        meal_timing: meal_timing || {},
        portion_guidelines: portion_guidelines || {},
        lifestyle_recommendations: lifestyle_recommendations || {},
        flexibility_options: flexibility_options || {},
        is_active: true
      })
      .select('recommendation_id')
      .single()

    if (insertError) {
      console.error('Failed to save diet recommendation:', insertError)
      return NextResponse.json(
        { error: 'Failed to save diet recommendation' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'LLM response processed successfully',
      recommendationId: newRecommendation.recommendation_id,
      userProfileUpdated: true
    })

  } catch (error) {
    console.error('LLM response processing error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}