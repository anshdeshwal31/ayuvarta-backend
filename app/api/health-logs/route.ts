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

    const { searchParams } = new URL(request.url)
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined

    // Get user's health logs
    const healthLogs = await AyurvedicDB.getUserHealthLogs(user.id, limit)

    return NextResponse.json({ health_logs: healthLogs })
  } catch (error) {
    console.error('Error fetching health logs:', error)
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

    const { log_date, mood_rating, digestion_rating, wearable_data, notes } = await request.json()

    // Create new health log
    const newHealthLog = await AyurvedicDB.createHealthLog({
      user_id: user.id,
      log_date,
      mood_rating,
      digestion_rating,
      wearable_data,
      notes,
    })

    return NextResponse.json({ health_log: newHealthLog }, { status: 201 })
  } catch (error) {
    console.error('Error creating health log:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}