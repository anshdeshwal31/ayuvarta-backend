import { createClient } from '@/lib/supabase/server'
import { Database } from '@/lib/database'
import { NextRequest, NextResponse } from 'next/server'

/**
 * GET /diet-plans?userId={userId}
 * 
 * Description: Retrieves a list of all past and current diet plans for a user.
 * Response: [{ "planId": "...", "startDate": "...", "meals": { ... } }]
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { error: 'userId parameter is required' },
        { status: 400 }
      )
    }

    // Get user's diet plans
    const dietPlans = await Database.findMany('diet_plans', 
      { user_id: userId }, 
      '*', 
      { column: 'created_at', ascending: false }
    )

    // Format response according to specification
    const formattedPlans = dietPlans.map((plan: any) => ({
      planId: plan.plan_id,
      userId: plan.user_id,
      startDate: plan.start_date,
      endDate: plan.end_date,
      createdAt: plan.created_at,
      // Note: Detailed meal plans are not stored in current schema
      // This would need to be enhanced based on your requirements
      meals: {
        note: "Detailed meal plans not stored in current schema"
      }
    }))

    return NextResponse.json(formattedPlans)
  } catch (error) {
    console.error('Error fetching diet plans:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}