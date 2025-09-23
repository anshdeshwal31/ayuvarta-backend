import { createClient } from '@/lib/supabase/server'
import { AyurvedicDB } from '@/lib/database'
import { NextRequest, NextResponse } from 'next/server'

/**
 * LEGACY DOSHA SCORES API
 * 
 * This API maintains backward compatibility
 * For new implementations, use /api/assessment instead
 */

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user's dosha assessment history
    const latestScores = await AyurvedicDB.getLatestDoshaScores(user.id)
    const assessmentHistory = await AyurvedicDB.getUserAssessmentHistory(user.id)

    return NextResponse.json({ 
      latest_dosha_scores: latestScores,
      dosha_scores: assessmentHistory  // Legacy format
    })
  } catch (error) {
    console.error('Error fetching dosha scores:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { vata_score, pitta_score, kapha_score, is_prakriti } = await request.json()

    // Use the new ML-integrated method
    const result = await AyurvedicDB.processAssessmentAndGetDietPlan(user.id, {
      vata_score,
      pitta_score,
      kapha_score,
      total_questions: 3, // Default for legacy support
      question_responses: []
    })

    return NextResponse.json({ 
      dosha_score: result.assessment,
      diet_plan: result.dietPlan  // Return both for convenience
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating dosha score:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}