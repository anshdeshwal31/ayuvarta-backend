import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    // Get the authenticated user from Supabase
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // For now, return mock data until Prisma is properly set up
    const mockPosts = [
      {
        id: '1',
        title: 'Welcome Post',
        content: 'This is your first post!',
        authorId: user.id,
        createdAt: new Date().toISOString(),
        author: {
          id: user.id,
          email: user.email,
          profile: null
        }
      }
    ]

    return NextResponse.json({ posts: mockPosts })
  } catch (error) {
    console.error('Error fetching posts:', error)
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

    const { title, content } = await request.json()

    // For now, return mock response until Prisma is set up
    const mockPost = {
      id: Date.now().toString(),
      title,
      content,
      authorId: user.id,
      createdAt: new Date().toISOString(),
      author: {
        id: user.id,
        email: user.email,
        profile: null
      }
    }

    return NextResponse.json({ post: mockPost }, { status: 201 })
  } catch (error) {
    console.error('Error creating post:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}