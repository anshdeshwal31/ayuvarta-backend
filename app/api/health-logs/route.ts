import { createClient } from '@/lib/supabase/server'
import { AyurvedicDB, Database } from '@/lib/database'
import { NextRequest, NextResponse } from 'next/server'

/**
 * GET /health-logs?userId={userId}&period=month
 * 
 * Description: Retrieves a user's health logs over a specified period (e.g., week, month).
 * Response: [{ "logId": "...", "logDate": "...", "mood": 4, ... }]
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
    const period = searchParams.get('period') || 'month'

    if (!userId) {
      return NextResponse.json(
        { error: 'userId parameter is required' },
        { status: 400 }
      )
    }

    // Calculate days based on period
    let days = 30 // default for month
    if (period === 'week') days = 7
    else if (period === 'year') days = 365

    // Get user's health logs using corrected method
    const healthLogs = await AyurvedicDB.getHealthHistory(userId, days)

    // Format response according to specification
    const formattedLogs = healthLogs.map((log: any) => ({
      logId: log.log_id,
      userId: log.user_id,
      logDate: log.log_date,
      mood: log.mood_rating,
      digestion: log.digestion_rating,
      wearableData: log.wearable_data || null, // Already parsed by Supabase if JSON column
      notes: log.notes
    }))

    return NextResponse.json(formattedLogs)
  } catch (error) {
    console.error('Error fetching health logs:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * POST /health-logs
 * 
 * Description: Creates a new daily health log entry.
 * Request Body: { "userId": "...", "logDate": "...", "mood": 4, "digestion": 3, "sleepQuality": 5, "notes": "..." }
 * Response: { "success": true, "logId": "..." }
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { userId, logDate, mood, digestion, sleepQuality, notes } = await request.json()

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      )
    }

    // Create health log entry with schema-compliant field names
    const healthLogData = {
      mood_rating: mood,
      digestion_rating: digestion,
      wearable_data: sleepQuality ? { sleepQuality } : null, // Store sleep quality in wearable_data as JSON
      notes: notes
    }

    // Use logDate if provided, otherwise use today's date
    if (logDate) {
      // Create entry directly with specific date
      const logEntry = {
        user_id: userId,
        log_date: logDate,
        ...healthLogData
      }
      
      const newHealthLog = await Database.insert('health_logs', logEntry)
      
      return NextResponse.json({
        success: true,
        logId: (newHealthLog as any).log_id
      })
    } else {
      // Use the existing method that handles today's date
      const newHealthLog = await AyurvedicDB.logHealthData(userId, healthLogData)
      
      return NextResponse.json({
        success: true,
        logId: (newHealthLog as any).log_id
      })
    }

  } catch (error) {
    console.error('Error creating health log:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}