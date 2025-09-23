import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { Database } from '@/lib/database'

/**
 * GET /assessment/questions
 * 
 * Description: Fetches the list of all questions for the assessment.
 * Response: [{ "questionId": "q1", "text": "...", "options": [{ "optionId": "a", "text": "..." }] }]
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get questions with their options from the database
    const questions = await Database.query(`
      SELECT 
        q.question_id,
        q.question_text,
        json_agg(
          json_build_object(
            'optionId', ao.option_id,
            'text', ao.option_text,
            'vataScore', ao.vata_score,
            'pittaScore', ao.pitta_score,
            'kaphaScore', ao.kapha_score
          ) ORDER BY ao.option_id
        ) as options
      FROM questions q
      LEFT JOIN answer_options ao ON q.question_id = ao.question_id
      GROUP BY q.question_id, q.question_text
      ORDER BY q.question_id
    `)

    // Format response according to specification
    const formattedQuestions = questions.map((q: any) => ({
      questionId: q.question_id,
      text: q.question_text,
      options: q.options.map((opt: any) => ({
        optionId: opt.optionId,
        text: opt.text
        // Note: Not exposing scores to frontend for security
      }))
    }))

    return NextResponse.json(formattedQuestions)

  } catch (error) {
    console.error('Error fetching assessment questions:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}