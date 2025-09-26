import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

/**
 * POST /api/diet-recommendations
 * 
 * Description: Stores LLM-generated diet recommendations for a user
 * Body: Complete diet recommendation object with food_guidelines, nutrient_guidelines, etc.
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

    const body = await request.json()
    
    // Validate required structure
    const {
      food_guidelines,
      nutrient_guidelines,
      meal_timing,
      portion_guidelines,
      lifestyle_recommendations,
      flexibility_options
    } = body

    if (!food_guidelines) {
      return NextResponse.json(
        { error: 'food_guidelines is required' },
        { status: 400 }
      )
    }

    // Deactivate any existing active recommendations
    await supabase
      .from('diet_recommendations')
      .update({ is_active: false })
      .eq('user_id', user.id)
      .eq('is_active', true)

    // Insert new recommendation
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
      recommendationId: newRecommendation.recommendation_id
    })

  } catch (error) {
    console.error('Diet recommendation creation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/diet-recommendations
 * 
 * Description: Retrieves the active diet recommendation for the authenticated user
 * Response: Complete diet recommendation object or null if none exists
 */
export async function GET(_request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { data: recommendation, error: fetchError } = await supabase
      .from('diet_recommendations')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (fetchError) {
      console.error('Failed to fetch diet recommendation:', fetchError)
      return NextResponse.json(
        { error: 'Failed to fetch diet recommendation' },
        { status: 500 }
      )
    }

    if (!recommendation) {
      return NextResponse.json({ recommendation: null })
    }

    // Format response to match the expected structure
    const formattedRecommendation = {
      recommendationId: recommendation.recommendation_id,
      food_guidelines: {
        grains: recommendation.grains,
        vegetables: recommendation.vegetables,
        fruits: recommendation.fruits,
        proteins: recommendation.proteins,
        dairy: recommendation.dairy,
        spices: recommendation.spices,
        beverages: recommendation.beverages
      },
      nutrient_guidelines: recommendation.nutrient_guidelines,
      meal_timing: recommendation.meal_timing,
      portion_guidelines: recommendation.portion_guidelines,
      lifestyle_recommendations: recommendation.lifestyle_recommendations,
      flexibility_options: recommendation.flexibility_options,
      created_at: recommendation.created_at,
      updated_at: recommendation.updated_at
    }

    return NextResponse.json({ recommendation: formattedRecommendation })

  } catch (error) {
    console.error('Diet recommendation fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}