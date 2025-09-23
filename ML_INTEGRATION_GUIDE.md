
## 🔹 **3. How `database.ts` Works (Line by Line)**

Let me break down the key sections:

### **Base Database Class (Lines 21-241)**

```typescript
export class Database {
  // This is like a "Prisma replacement"

  static async insert(table, data) {
    // Like: prisma.tableName.create({ data: {...} })
    // Does: INSERT INTO table VALUES (data)
  }

  static async findOne(table, where) {
    // Like: prisma.tableName.findUnique({ where: {...} })
    // Does: SELECT * FROM table WHERE conditions
  }

  static async findMany(table, where, orderBy) {
    // Like: prisma.tableName.findMany({ where: {...}, orderBy: {...} })
    // Does: SELECT * FROM table WHERE conditions ORDER BY column
  }
}
```

### **AyurvedicDB Class (Lines 242-700+)**

```typescript
export class AyurvedicDB extends Database {
  // This adds specialized methods for your Ayurvedic app

  static async processAssessmentAndGetDietPlan() {
    // 🔥 THIS IS THE KEY METHOD FOR YOUR ML MODEL!
    // 1. Saves assessment scores to database
    // 2. Calls your ML model API
    // 3. Saves diet plan from ML model
    // 4. Returns everything to frontend
  }

  static async getUserProfile() {
    // Gets user data for dashboard
  }

  static async logHealthData() {
    // Tracks daily health metrics
  }
}
```

---

## 🔹 **4. API Routes I Created**

I created **6 API endpoints** for your Ayurvedic system:

### **🔥 `/api/assessment` (NEW - FOR YOUR ML MODEL)**

```typescript
POST / api / assessment;
// Purpose: Main endpoint for your ML workflow
// Input: { vata_score, pitta_score, kapha_score, question_responses }
// Process:
//   1. Save scores →
//   2. Call ML model →
//   3. Save diet plan →
//   4. Return to frontend
```

### **📊 `/api/dosha-scores` (UPDATED)**

```typescript
GET / api / dosha - scores; // Get assessment history
POST / api / dosha - scores; // Legacy support (now uses ML workflow)
```

### **👤 `/api/sync-user`**

```typescript
POST / api / sync - user;
// Purpose: Create user profile when they sign up
// Links Supabase Auth with your Ayurvedic database
```

### **🍎 `/api/foods`**

```typescript
GET /api/foods?search=rice&category=grains
// Purpose: Search food database
// Returns foods with dosha effects (increase/decrease vata/pitta/kapha)
```

### **📋 `/api/diet-plans`**

```typescript
GET / api / diet - plans; // Get user's diet plans
POST / api / diet - plans; // Create new diet plan
```

### **📈 `/api/health-logs`**

```typescript
GET / api / health - logs; // Get health tracking data
POST / api / health - logs; // Log daily health metrics
```

---

## 🔹 **5. Your ML Model Integration (IMPORTANT!)**

Currently, the system has a **mock ML model**. Here's how to integrate your real model:

### **Current Code (in `database.ts` line ~340):**

```typescript
private static async callMLModelForDietPlan(assessmentData: any) {
  // TODO: Replace with your actual ML model API

  // YOUR INTEGRATION WILL LOOK LIKE THIS:
  const response = await fetch('YOUR_ML_MODEL_ENDPOINT', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer YOUR_MODEL_API_KEY'
    },
    body: JSON.stringify(assessmentData)
  })

  return await response.json()
}
```

### **What Your ML Model Will Receive:**

```json
{
  "user_id": "uuid-here",
  "vata_score": 25,
  "pitta_score": 15,
  "kapha_score": 10,
  "user_profile": {
    "age": 30,
    "gender": "female",
    "activity_level": "moderate",
    "health_conditions": "none"
  }
}
```

### **What Your ML Model Should Return:**

```json
{
  "plan_name": "Vata Balancing Diet Plan",
  "primary_dosha": "Vata",
  "description": "A personalized diet to balance your dominant Vata dosha",
  "meal_plan": {
    "breakfast": ["Warm oatmeal with ghee", "Herbal tea"],
    "lunch": ["Rice with dal", "Steamed vegetables"],
    "dinner": ["Soup with bread", "Warm milk"]
  },
  "food_recommendations": ["Warm foods", "Sweet fruits", "Ghee"],
  "foods_to_avoid": ["Cold foods", "Raw vegetables", "Caffeine"],
  "lifestyle_tips": ["Regular sleep", "Oil massage", "Meditation"],
  "duration_weeks": 4
}
```

---

## 🔹 **6. Frontend Integration Examples**

### **How Frontend Will Call Your APIs:**

```javascript
// 1. SEND ASSESSMENT TO BACKEND
const assessmentResult = await fetch("/api/assessment", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    vata_score: 25,
    pitta_score: 15,
    kapha_score: 10,
    total_questions: 20,
    question_responses: [
      {
        question_id: 1,
        answer: "Often",
        scores: { vata: 2, pitta: 0, kapha: 0 },
      },
      // ... more responses
    ],
  }),
});

const result = await assessmentResult.json();
console.log("Diet plan received:", result.data.meal_plan);

// 2. GET USER'S DIET PLANS
const dietPlans = await fetch("/api/diet-plans").then((r) => r.json());

// 3. LOG HEALTH DATA
await fetch("/api/health-logs", {
  method: "POST",
  body: JSON.stringify({
    energy_level: 8,
    mood: "good",
    digestion_quality: 7,
    notes: "Feeling great today!",
  }),
});
```

---

## 🔹 **7. Complete ML Workflow**

Here's the **exact flow** for your ML integration:

```
1. Frontend: User completes dosha assessment
   ↓
2. Frontend: Sends scores to /api/assessment
   ↓
3. Backend: Saves scores to database
   ↓
4. Backend: Calls your ML model API with scores
   ↓
5. ML Model: Returns personalized diet plan
   ↓
6. Backend: Saves diet plan to database
   ↓
7. Backend: Returns complete result to frontend
   ↓
8. Frontend: Shows diet plan to user
```

---

## 🔹 **8. Next Steps for You**

1. **✅ Database Setup:**

   - Run `schema.sql` in Supabase SQL Editor
   - This creates all 15 tables

2. **🔥 ML Model Integration:**

   - Replace the mock function in `database.ts`
   - Add your ML model endpoint URL
   - Add authentication if needed

3. **🧪 Test the APIs:**

   ```bash
   # Test assessment API
   curl -X POST http://localhost:3000/api/assessment \
     -H "Content-Type: application/json" \
     -d '{"vata_score":25,"pitta_score":15,"kapha_score":10,"total_questions":3}'
   ```

4. **🔗 Connect Frontend:**
   - Use the API endpoints I created
   - Call `/api/assessment` for dosha evaluation
   - Display diet plans from the response

---

## 🔹 **9. File Structure Summary**

```
lib/
├── database.ts          # 🔥 Main database utility (Prisma replacement)
└── supabase/
    ├── client.ts        # Browser Supabase client
    ├── server.ts        # Server Supabase client
    └── middleware.ts    # Middleware Supabase client

app/api/
├── assessment/          # 🔥 NEW: Main ML workflow endpoint
├── sync-user/          # User profile creation
├── dosha-scores/       # Legacy dosha scoring
├── diet-plans/         # Diet plan management
├── foods/              # Food database access
└── health-logs/        # Health tracking

database/
└── schema.sql          # 🔥 Complete database schema (15 tables)
```

---
