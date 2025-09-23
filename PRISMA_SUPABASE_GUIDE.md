# Using Prisma with Supabase in Next.js

This guide explains how to integrate Prisma ORM with Supabase in your Next.js project.

## Setup Complete ✅

Your project now has Prisma integrated with Supabase. Here's what has been configured:

### 1. Dependencies Installed

- `@prisma/client` - The Prisma client for database operations
- `prisma` - The Prisma CLI for migrations and schema management

### 2. Configuration Files

#### `prisma/schema.prisma`

- Configured to use PostgreSQL (Supabase's database)
- Includes example models: User, Profile, and Post
- Uses UUID primary keys (recommended for Supabase)

#### `lib/prisma.ts`

- Singleton Prisma client instance
- Prevents multiple client instances in development
- Includes query logging for debugging

#### `.env.example` (Updated)

- Added `DATABASE_URL` for Prisma database connection
- Includes instructions for getting the connection string from Supabase

## Next Steps

### 1. Set Up Your Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase credentials:

```bash
cp .env.example .env.local
```

Get your database URL from:

- Supabase Dashboard → Project Settings → Database → Connection string → URI
- Format: `postgresql://postgres.{ref}:{password}@{hostname}/postgres?pgbouncer=true&connection_limit=1`

### 2. Create and Run Migrations

Before using the database, you need to create the tables:

```bash
# Create migration files
npx prisma migrate dev --name init

# Or if you want to push schema without migration files (development only)
npx prisma db push
```

### 3. Sync Users Between Supabase Auth and Prisma

You have a few options to keep Supabase Auth users in sync with your Prisma User table:

#### Option A: Database Triggers (Recommended)

Create a Supabase function that automatically creates a user record when someone signs up.

#### Option B: Middleware Sync

Use the example in `app/dashboard/page.tsx` that creates users on first visit.

#### Option C: Auth Hooks

Use Supabase auth hooks to sync users on signup.

## File Structure Created

```
prisma/
  schema.prisma           # Database schema
lib/
  prisma.ts              # Prisma client singleton
app/
  api/
    posts/
      route.ts           # Example API routes with Prisma + Supabase auth
    profile/
      route.ts           # Profile management example
  dashboard/
    page.tsx             # Example server component using Prisma
```

## Key Patterns

### 1. Authentication + Database Query

```typescript
// Get authenticated user
const supabase = await createClient();
const {
  data: { user },
  error,
} = await supabase.auth.getUser();

// Use user.id for database queries
const userPosts = await prisma.post.findMany({
  where: { authorId: user.id },
});
```

### 2. Server Components

```typescript
// In server components, you can directly use Prisma
const userData = await prisma.user.findUnique({
  where: { id: user.id },
  include: { profile: true, posts: true },
});
```

### 3. API Routes

```typescript
// Combine Supabase auth with Prisma queries in API routes
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const data = await prisma.someModel.findMany({
    where: { userId: user.id },
  });

  return NextResponse.json({ data });
}
```

## Important Notes

1. **User ID Consistency**: Use the same UUID from Supabase Auth as the primary key in your Prisma User model
2. **Row Level Security**: Consider using Supabase's RLS policies alongside Prisma for additional security
3. **Connection Pooling**: The connection string includes `pgbouncer=true` for connection pooling
4. **Migrations**: Always create migrations for production. Use `prisma migrate dev` for development

## Common Commands

```bash
# Generate Prisma client after schema changes
npx prisma generate

# Create and apply migration
npx prisma migrate dev --name your_migration_name

# Push schema changes without migrations (dev only)
npx prisma db push

# Open Prisma Studio (database GUI)
npx prisma studio

# Reset database (WARNING: deletes all data)
npx prisma migrate reset
```

## Troubleshooting

1. **Connection Issues**: Make sure your DATABASE_URL is correct and includes the password
2. **Type Errors**: Run `npx prisma generate` after schema changes
3. **Migration Errors**: Check if your schema is valid and database is accessible

Your Prisma + Supabase integration is now ready to use! 🚀

---

## 🔄 Detailed Workflow: How Supabase, Prisma & PostgreSQL Work Together

### Architecture Overview

```
┌─────────────────┐    ┌──────────────────┐    ┌────────────────┐
│   Next.js App  │    │     Supabase     │    │  PostgreSQL    │
│                 │    │                  │    │   Database     │
│  ┌───────────┐  │    │  ┌─────────────┐ │    │                │
│  │ Frontend  │  │────│  │    Auth     │ │    │ ┌────────────┐ │
│  │Components │  │    │  │   Service   │ │    │ │   Tables   │ │
│  └───────────┘  │    │  └─────────────┘ │    │ │   - users  │ │
│                 │    │                  │    │ │   - posts  │ │
│  ┌───────────┐  │    │  ┌─────────────┐ │    │ │   - etc.   │ │
│  │   API     │  │────│  │  Database   │─│────│ └────────────┘ │
│  │  Routes   │  │    │  │   Proxy     │ │    │                │
│  └───────────┘  │    │  └─────────────┘ │    └────────────────┘
│                 │    │                  │
│  ┌───────────┐  │    │  ┌─────────────┐ │
│  │  Prisma   │  │────│  │  Connection │ │
│  │  Client   │  │    │  │   Pooling   │ │
│  └───────────┘  │    │  └─────────────┘ │
└─────────────────┘    └──────────────────┘
```

### Data Flow Breakdown

#### 1. **Authentication Flow** 🔐

**Step 1: User Login/Signup**

```typescript
// User submits login form
const { data, error } = await supabase.auth.signInWithPassword({
  email: "user@example.com",
  password: "password123",
});
```

**What happens:**

- ✅ Frontend sends credentials to Supabase Auth API
- ✅ Supabase validates credentials against `auth.users` table
- ✅ Supabase returns JWT token + user session
- ✅ Token stored in browser cookies/localStorage
- ✅ User is now authenticated

#### 2. **Database Operations Flow** 💾

**Step 2: Making Database Queries**

```typescript
// In your API route or server component
const supabase = await createClient();
const {
  data: { user },
} = await supabase.auth.getUser();

// Now use Prisma to query YOUR custom tables
const userPosts = await prisma.post.findMany({
  where: { authorId: user.id }, // user.id comes from Supabase Auth
  include: { author: true },
});
```

**What happens:**

- ✅ Supabase Auth validates the JWT token
- ✅ Returns user object with `user.id`
- ✅ Prisma connects to PostgreSQL via Supabase's connection string
- ✅ Prisma executes type-safe SQL query
- ✅ PostgreSQL returns data
- ✅ Prisma returns structured, typed data to your app

#### 3. **Complete Request Lifecycle** 🔄

Let's trace a complete user request from frontend to database:

```mermaid
sequenceDiagram
    participant U as User Browser
    participant N as Next.js App
    participant SA as Supabase Auth
    participant P as Prisma Client
    participant PG as PostgreSQL DB

    U->>N: 1. Click "View My Posts"
    N->>SA: 2. Validate JWT token
    SA->>N: 3. Return user object
    N->>P: 4. prisma.post.findMany()
    P->>PG: 5. SELECT * FROM posts WHERE author_id = ?
    PG->>P: 6. Return rows
    P->>N: 7. Return typed objects
    N->>U: 8. Render posts on page
```

### Two Database Layers Explained 🗄️

Your application actually uses **TWO** database layers:

#### **Layer 1: Supabase Auth Tables** (Managed by Supabase)

```sql
-- Supabase manages these automatically
auth.users          -- User accounts, passwords, email verification
auth.sessions        -- Active user sessions
auth.refresh_tokens  -- Token refresh management
```

#### **Layer 2: Your Application Tables** (Managed by Prisma)

```sql
-- You define and manage these via Prisma
public.users         -- Your custom user data
public.posts         -- Your application data
public.profiles      -- Extended user information
```

### Key Connection Points 🔗

#### **1. User ID Synchronization**

```typescript
// Supabase Auth user ID = Prisma User ID
const supabaseUser = await supabase.auth.getUser();
const prismaUser = await prisma.user.findUnique({
  where: { id: supabaseUser.data.user.id }, // Same UUID!
});
```

#### **2. Database Connection Sharing**

Both Supabase and Prisma connect to the **same PostgreSQL database**:

```env
# Same database, different access methods
DATABASE_URL=postgresql://postgres.abc:password@db.xyz.supabase.co:5432/postgres
```

### Practical Data Flow Examples 📝

#### **Example 1: Creating a Post**

```typescript
// 1. Frontend submits form
const handleSubmit = async (formData) => {
  const response = await fetch("/api/posts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "My Post", content: "..." }),
  });
};

// 2. API route processes request
export async function POST(request) {
  // 2a. Verify authentication via Supabase
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" });

  // 2b. Extract form data
  const { title, content } = await request.json();

  // 2c. Save to database via Prisma
  const post = await prisma.post.create({
    data: {
      title,
      content,
      authorId: user.id, // Links to Supabase user
    },
  });

  return NextResponse.json({ post });
}
```

**Behind the scenes:**

1. 🔍 Supabase checks JWT token validity
2. ✅ Returns authenticated user object
3. 📝 Prisma generates SQL: `INSERT INTO posts (title, content, author_id) VALUES (?, ?, ?)`
4. 💾 PostgreSQL executes and returns new record
5. 📤 API returns structured response

#### **Example 2: User Dashboard Data**

```typescript
export default async function Dashboard() {
  // 1. Get authenticated user
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // 2. Fetch user's data with relations
  const userData = await prisma.user.findUnique({
    where: { id: user.id },
    include: {
      profile: true,
      posts: {
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  });

  return <div>Welcome {userData?.profile?.fullName}</div>;
}
```

**SQL Generated by Prisma:**

```sql
-- Prisma generates optimized queries
SELECT u.*, p.*, posts.*
FROM users u
LEFT JOIN profiles p ON u.id = p.user_id
LEFT JOIN posts ON u.id = posts.author_id
WHERE u.id = $1
ORDER BY posts.created_at DESC
LIMIT 10
```

### Performance & Security Considerations 🚀

#### **Connection Pooling**

```env
# Supabase provides connection pooling via PgBouncer
DATABASE_URL=postgresql://...?pgbouncer=true&connection_limit=1
```

#### **Row Level Security (RLS)**

You can combine Prisma with Supabase RLS policies:

```sql
-- Enable RLS on your tables
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can only see their own posts"
ON posts FOR SELECT
USING (auth.uid() = author_id);
```

#### **Type Safety End-to-End**

```typescript
// Prisma provides full type safety
const post: Post & { author: User } = await prisma.post.findUnique({
  where: { id: postId },
  include: { author: true },
});

// TypeScript knows exactly what properties exist
console.log(post.title); // ✅ string
console.log(post.author.email); // ✅ string
console.log(post.invalid); // ❌ TypeScript error
```

This architecture gives you:

- 🔐 **Secure authentication** via Supabase
- 🎯 **Type-safe database operations** via Prisma
- 📊 **Powerful PostgreSQL features** (relations, indexes, constraints)
- 🚀 **Excellent performance** with connection pooling
- 🛡️ **Multiple security layers** (Auth + RLS + App-level)

---
