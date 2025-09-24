import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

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
    const { data: questions, error: questionsError } = await supabase
      .from('questions')
      .select(`
        question_id,
        question_text,
        answer_options (
          option_id,
          option_text,
          vata_score,
          pitta_score,
          kapha_score
        )
      `)
      .order('question_id')

    if (questionsError) {
      console.error('Database error:', questionsError)
      return NextResponse.json(
        { error: 'Failed to fetch questions' },
        { status: 500 }
      )
    }

    if (!questions) {
      return NextResponse.json([])
    }

    // Format response according to specification
    const formattedQuestions = questions.map((q: any) => ({
      questionId: q.question_id,
      text: q.question_text,
      options: q.answer_options?.map((opt: any) => ({
        optionId: opt.option_id,
        text: opt.option_text
        // Note: Not exposing scores to frontend for security
      })) || []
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