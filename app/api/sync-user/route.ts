import { createClientWithAuth } from '@/lib/supabase/server'
import { AyurvedicDB } from '@/lib/database'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClientWithAuth(request)
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user exists in our database
    const existingUser = await AyurvedicDB.getUserProfile(user.id)

    if (!existingUser) {
      // Create user in our database
      const newUser = await AyurvedicDB.createUserProfile({
        id: user.id,
        email: user.email || '',
        name: user.user_metadata?.full_name || undefined,
      })
      
      return NextResponse.json({ 
        message: 'User created successfully',
        user: newUser 
      })
    }

    return NextResponse.json({ 
      message: 'User already exists',
      user: existingUser 
    })
  } catch (error) {
    console.error('Error syncing user:', error)
    return NextResponse.json(
      { error: 'Failed to sync user' },
      { status: 500 }
    )
  }
}