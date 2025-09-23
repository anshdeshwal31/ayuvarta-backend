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

    // Get all foods from database
    const foods = await AyurvedicDB.getAllFoods()

    return NextResponse.json({ foods })
  } catch (error) {
    console.error('Error fetching foods:', error)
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

    const { name, description, category, vata_score, pitta_score, kapha_score } = await request.json()

    // Create new food item
    const newFood = await AyurvedicDB.insert('foods', {
      name,
      description,
      category,
      vata_score: vata_score || 0,
      pitta_score: pitta_score || 0,
      kapha_score: kapha_score || 0,
    })

    return NextResponse.json({ food: newFood }, { status: 201 })
  } catch (error) {
    console.error('Error creating food:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}