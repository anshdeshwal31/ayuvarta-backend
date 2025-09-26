import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { AyurvedicDB } from '@/lib/database'

/**
 * POST /assessment/submit
 * 
 * Description: Submits the user's answers, calculates Prakriti and Vikriti, and saves it to the user's profile.
 * Request Body: { "userId": "...", "answers": [{ "questionId": "q1", "selectedOptionId": "a" }] }
 * Response: { "success": true, "doshaProfile": { "prakriti": "Vata-Pitta", "vikriti": "Pitta" } }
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

    const { userId, answers } = await request.json()

    if (!userId || !answers || !Array.isArray(answers)) {
      return NextResponse.json(
        { error: 'Invalid request body. userId and answers array are required.' },
        { status: 400 }
      )
    }

    // Calculate dosha scores based on answers
    let totalVataScore = 0
    let totalPittaScore = 0
    let totalKaphaScore = 0

    for (const answer of answers) {
      const { questionId, selectedOptionId } = answer
      
      // Get the scores for the selected option
      const { data: optionScores, error: scoresError } = await supabase
        .from('answer_options')
        .select('vata_score, pitta_score, kapha_score')
        .eq('question_id', questionId)
        .eq('option_id', selectedOptionId)
        .single()

      if (!scoresError && optionScores) {
        totalVataScore += optionScores.vata_score || 0
        totalPittaScore += optionScores.pitta_score || 0
        totalKaphaScore += optionScores.kapha_score || 0
      }
    }

    // Save dosha scores to database
    const doshaRecord = {
      user_id: userId,
      vata_score: totalVataScore,
      pitta_score: totalPittaScore,
      kapha_score: totalKaphaScore
    }

    const { error: insertError } = await supabase
      .from('dosha_scores')
      .insert(doshaRecord)

    if (insertError) {
      console.error('Error saving dosha scores:', insertError)
      return NextResponse.json(
        { error: 'Failed to save assessment results' },
        { status: 500 }
      )
    }

    // Determine primary and secondary doshas
    const scores = [
      { name: 'Vata', score: totalVataScore },
      { name: 'Pitta', score: totalPittaScore },
      { name: 'Kapha', score: totalKaphaScore }
    ].sort((a, b) => b.score - a.score)

    // Create dosha profile
    let prakriti = scores[0].name
    const vikriti = scores[0].name

    // If two doshas are close, create a dual constitution
    const scoreDifference = scores[0].score - scores[1].score
    if (scoreDifference <= 2) { // Close scores indicate dual constitution
      prakriti = `${scores[0].name}-${scores[1].name}`
    }

    const doshaProfile = {
      prakriti,
      vikriti
    }

    // TODO: LLM API call will be made here
    // After dosha calculation, make LLM API call with:
    // - User profile data (name, height, weight, location, etc.)
    // - Assessment answers and calculated dosha scores
    // - User's dietary preferences if any
    // The LLM will return complete response with user_profile + food_guidelines + other recommendations
    // Then process the LLM response using the logic from /api/assessment/process-llm-response
    
    /* Example LLM integration flow:
    try {
      // Get user profile for LLM context
      const userProfile = await AyurvedicDB.getUserProfile(body.userId)
      
      // Prepare LLM request payload
      const llmPayload = {
        user_profile: {
          name: userProfile.name,
          height_cm: userProfile.height_cm,
          weight_kg: userProfile.weight_kg,
          location: userProfile.location
        },
        assessment_data: {
          answers: body.answers,
          dosha_scores: {
            vata_score: totalVataScore,
            pitta_score: totalPittaScore,
            kapha_score: totalKaphaScore
          },
          calculated_prakriti: prakriti
        }
      }
      
      // Make LLM API call (implementation depends on your LLM service)
      const llmResponse = await makeLLMCall(llmPayload)
      
      // Process LLM response - update user profile and store diet recommendations
      if (llmResponse.success) {
        // Extract user_profile data from LLM response
        const userProfileUpdates = {
          primary_dosha: llmResponse.user_profile.primary_dosha,
          secondary_dosha: llmResponse.user_profile.secondary_dosha,
          allergies: llmResponse.user_profile.allergies || [],
          dietary_preferences: llmResponse.user_profile.preferences,
          cuisine_preference: llmResponse.user_profile.cuisine || ""
        }
        
        // Update user profile with LLM data
        await AyurvedicDB.updateUserProfile(body.userId, userProfileUpdates)
        
        // Store diet recommendations
        await supabase.from('diet_recommendations').insert({
          user_id: body.userId,
          grains: llmResponse.food_guidelines.grains || {},
          vegetables: llmResponse.food_guidelines.vegetables || {},
          // ... other food categories
          nutrient_guidelines: llmResponse.nutrient_guidelines || {},
          meal_timing: llmResponse.meal_timing || {},
          portion_guidelines: llmResponse.portion_guidelines || {},
          lifestyle_recommendations: llmResponse.lifestyle_recommendations || {},
          flexibility_options: llmResponse.flexibility_options || {},
          is_active: true
        })
      }
    } catch (llmError) {
      console.error('LLM processing error:', llmError)
      // Continue with basic dosha response even if LLM fails
    }
    */

    return NextResponse.json({
      success: true,
      doshaProfile,
      scores: {
        vata_score: totalVataScore,
        pitta_score: totalPittaScore,
        kapha_score: totalKaphaScore
      }
    })

  } catch (error) {
    console.error('Error submitting assessment:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}