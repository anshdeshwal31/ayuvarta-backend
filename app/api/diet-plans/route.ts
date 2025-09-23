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

    // Get user's diet plans
    const dietPlans = await AyurvedicDB.getUserDietPlans(user.id)

    return NextResponse.json({ diet_plans: dietPlans })
  } catch (error) {
    console.error('Error fetching diet plans:', error)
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

    const { start_date, end_date } = await request.json()

    // Create new diet plan
    const newDietPlan = await AyurvedicDB.createDietPlan({
      user_id: user.id,
      start_date,
      end_date,
    })

    return NextResponse.json({ diet_plan: newDietPlan }, { status: 201 })
  } catch (error) {
    console.error('Error creating diet plan:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}