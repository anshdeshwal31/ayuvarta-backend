import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { AyurvedicDB } from '@/lib/database'

/**
 * DOSHA ASSESSMENT API - FOR ML MODEL INTEGRATION
 * 
 * This API is specifically designed for your ML model workflow:
 * 1. Receive assessment scores from frontend
 * 2. Save scores to database
 * 3. Send scores to your ML model
 * 4. Receive diet plan from ML model
 * 5. Save diet plan to database
 * 6. Return complete result to frontend
 * 
 * POST /api/assessment
 * Body: {
 *   vata_score: number,
 *   pitta_score: number,
 *   kapha_score: number,
 *   total_questions: number,
 *   question_responses: Array<{question_id: string, answer: string, scores: {vata: number, pitta: number, kapha: number}}>
 * }
 */

export async function POST(request: NextRequest) {
  try {
    // 1. GET AUTHENTICATED USER
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      )
    }

    // 2. PARSE REQUEST BODY
    const assessmentData = await request.json()
    
    // Validate required fields
    const requiredFields = ['vata_score', 'pitta_score', 'kapha_score', 'total_questions']
    for (const field of requiredFields) {
      if (assessmentData[field] === undefined || assessmentData[field] === null) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 }
        )
      }
    }

    // 3. PROCESS ASSESSMENT AND GET DIET PLAN FROM ML MODEL
    console.log('Processing dosha assessment for user:', user.id)
    console.log('Assessment scores:', {
      vata: assessmentData.vata_score,
      pitta: assessmentData.pitta_score,
      kapha: assessmentData.kapha_score
    })

    const result = await AyurvedicDB.processAssessmentAndGetDietPlan(user.id, {
      vata_score: assessmentData.vata_score,
      pitta_score: assessmentData.pitta_score,
      kapha_score: assessmentData.kapha_score,
      total_questions: assessmentData.total_questions,
      question_responses: assessmentData.question_responses || []
    })

    // 4. RETURN SUCCESS RESPONSE
    return NextResponse.json({
      success: true,
      message: 'Assessment processed and diet plan generated successfully',
      data: {
        assessment_id: result.assessment.score_id,  // Use correct field name from schema
        diet_plan_id: result.dietPlan.plan_id,     // Use correct field name from schema
        start_date: result.dietPlan.start_date,
        end_date: result.dietPlan.end_date,
        // ML model response data (not stored in database due to schema limitations)
        ml_response: {
          primary_dosha: result.mlModelResponse.primary_dosha,
          plan_name: result.mlModelResponse.plan_name,
          description: result.mlModelResponse.description,
          meal_plan: result.mlModelResponse.meal_plan,
          food_recommendations: result.mlModelResponse.food_recommendations,
          foods_to_avoid: result.mlModelResponse.foods_to_avoid,
          lifestyle_tips: result.mlModelResponse.lifestyle_tips,
          duration_weeks: result.mlModelResponse.duration_weeks
        }
      }
    })

  } catch (error) {
    console.error('Assessment API Error:', error)
    
    return NextResponse.json(
      { 
        error: 'Failed to process assessment',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

/**
 * GET USER'S ASSESSMENT HISTORY
 * 
 * GET /api/assessment
 * Returns all past assessments for the authenticated user
 */
export async function GET(request: NextRequest) {
  try {
    // 1. GET AUTHENTICATED USER
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      )
    }

    // 2. GET ASSESSMENT HISTORY
    const assessmentHistory = await AyurvedicDB.getUserAssessmentHistory(user.id)
    const latestScores = await AyurvedicDB.getLatestDoshaScores(user.id)

    // 3. RETURN DATA
    return NextResponse.json({
      success: true,
      data: {
        latest_scores: latestScores,
        assessment_history: assessmentHistory,
        total_assessments: assessmentHistory.length
      }
    })

  } catch (error) {
    console.error('Get Assessment History Error:', error)
    
    return NextResponse.json(
      { 
        error: 'Failed to get assessment history',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}