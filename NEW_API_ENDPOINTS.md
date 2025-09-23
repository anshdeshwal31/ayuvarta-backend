# 🚀 **COMPLETE API ENDPOINTS DOCUMENTATION**

This document provides a comprehensive overview of all API endpoints in the Ayurveza application, including their request/response structures and functionality.

---

## 📋 **AUTHENTICATION ENDPOINTS**

### **POST /auth/confirm**

**File**: `app/auth/confirm/route.ts`

- **Description**: Confirms user email verification from Supabase auth
- **Request**: URL parameters from Supabase email confirmation
- **Response**: Redirects to appropriate page based on confirmation status

---

## � **USER MANAGEMENT ENDPOINTS**

### **1. GET /api/users/{userId}**

**File**: `app/api/users/[userId]/route.ts`

- **Description**: Retrieves a user's complete profile, including physical metrics and calculated Dosha
- **Authentication**: Required (Bearer token)
- **Request**:
  - **URL Param**: `userId` (string)
- **Response**:

```json
{
  "userId": "uuid",
  "name": "John Doe",
  "email": "john@example.com",
  "phonenumber": "1234567890",
  "location": null,
  "height_cm": 175,
  "weight_kg": 70,
  "bmi": 22.86,
  "doshaProfile": {
    "prakriti": "Vata-Pitta",
    "vikriti": "Pitta"
  }
}
```

### **2. PUT /api/users/{userId}**

**File**: `app/api/users/[userId]/route.ts`

- **Description**: Updates user profile information. Automatically recalculates BMI when height or weight is updated
- **Authentication**: Required (Bearer token)
- **Request Body**:

```json
{
  "name": "Jane Doe",
  "location": { "city": "Mumbai", "lat": 19.07, "lon": 72.87 },
  "height_cm": 175,
  "weight_kg": 72,
  "phonenumber": "9876543210"
}
```

- **Response**:

```json
{
  "success": true,
  "user": {
    "userId": "uuid",
    "name": "Jane Doe",
    "bmi": 23.51
    // ... updated user data
  }
}
```

### **3. POST /api/sync-user**

**File**: `app/api/sync-user/route.ts`

- **Description**: **CRITICAL SETUP ENDPOINT** - Syncs authenticated user from Supabase Auth into your application database. When a user signs up through Supabase Auth, they only exist in the auth system. This endpoint creates their record in your application's PostgreSQL database so they can use all the Ayurveda features.
- **Authentication**: Required (Bearer token)
- **When to call**: Immediately after user login/signup, or when accessing protected routes if user doesn't exist in app database
- **Request Body**: None (uses authenticated user data from Supabase Auth)
- **Response**:

```json
{
  "message": "User created successfully" | "User already exists",
  "user": {
    "user_id": "uuid",
    "email": "user@example.com",
    "name": "User Name"
  }
}
```

- **Use Case**: Frontend calls this on every app initialization to ensure user exists in database

### **4. GET /api/profile**

**File**: `app/api/profile/route.ts`

- **Description**: Retrieves comprehensive user profile including diet plans and dosha scores
- **Authentication**: Required (Bearer token)
- **Request**: None
- **Response**:

```json
{
  "user": {
    "user_id": "uuid",
    "name": "John Doe",
    "email": "john@example.com",
    "diet_plans": [...],
    "dosha_scores": [...]
  }
}
```

---

## 🧬 **ASSESSMENT & DOSHA ENDPOINTS**

### **5. GET /api/assessment/questions**

**File**: `app/api/assessment/questions/route.ts`

- **Description**: Fetches all questions for the Ayurvedic dosha assessment
- **Authentication**: Required (Bearer token)
- **Request**: None
- **Response**:

```json
[
  {
    "questionId": "q1",
    "text": "How would you describe your body frame?",
    "options": [
      { "optionId": "a", "text": "Thin, light frame" },
      { "optionId": "b", "text": "Medium, muscular frame" },
      { "optionId": "c", "text": "Large, heavy frame" }
    ]
  }
]
```

### **6. POST /api/assessment/submit**

**File**: `app/api/assessment/submit/route.ts`

- **Description**: **DOSHA CALCULATION ENGINE** - Submits assessment answers, calculates Prakriti and Vikriti using Ayurvedic scoring algorithms, saves to user profile
- **Authentication**: Required (Bearer token)
- **How Calculation Works**:
  1. **Scoring**: Each answer has vata_score, pitta_score, kapha_score from database
  2. **Totaling**: Sum all scores for each dosha across all questions
  3. **Ranking**: Sort doshas by total score (highest to lowest)
  4. **Prakriti Logic**: 
     - **Single Dosha**: `"Vata"`, `"Pitta"`, or `"Kapha"` (if clear winner)
     - **Dual Dosha**: `"Vata-Pitta"`, `"Pitta-Kapha"`, `"Vata-Kapha"` (if top 2 scores within 2 points)
  5. **Vikriti**: Currently same as Prakriti (can be enhanced for current state vs birth constitution)
- **Possible Values**:
  - **Prakriti**: `"Vata"`, `"Pitta"`, `"Kapha"`, `"Vata-Pitta"`, `"Pitta-Kapha"`, `"Vata-Kapha"`
  - **Vikriti**: Same possible values as Prakriti
- **Request Body**:

```json
{
  "userId": "uuid",
  "answers": [
    { "questionId": "q1", "selectedOptionId": "a" },
    { "questionId": "q2", "selectedOptionId": "b" }
  ]
}
```

- **Response**:

```json
{
  "success": true,
  "doshaProfile": {
    "prakriti": "Vata-Pitta",
    "vikriti": "Pitta"
  },
  "scores": {
    "vata_score": 45,
    "pitta_score": 35,
    "kapha_score": 20
  }
}
```

### **7. GET /api/dosha-scores**

**File**: `app/api/dosha-scores/route.ts`

- **Description**: Legacy endpoint for retrieving user's dosha scores and assessment history
- **Authentication**: Required (Bearer token)
- **Request**: None
- **Response**:

```json
{
  "latest_dosha_scores": {
    "vata_score": 45,
    "pitta_score": 35,
    "kapha_score": 20,
    "assessment_date": "2025-09-23T10:00:00Z"
  },
  "dosha_scores": [
    // Array of historical assessments
  ]
}
```

---

## 🍽️ **DIET PLAN ENDPOINTS**

### **8. POST /api/diet-plans/generate**

**File**: `app/api/diet-plans/generate/route.ts`

- **Description**: **AI-POWERED** diet engine. Generates personalized diet plan using custom AI model based on user's profile and health conditions
- **Authentication**: Required (Bearer token)
- **Request Body**:

```json
{
  "userId": "uuid",
  "planType": "weekly" | "monthly"
}
```

- **Response**:

```json
{
  "planId": "plan_uuid",
  "userId": "uuid",
  "planType": "weekly",
  "startDate": "2025-09-23",
  "endDate": "2025-09-30",
  "primaryDosha": "Vata",
  "doshaProfile": "Vata-Pitta",
  "durationWeeks": 1,
  "meals": {
    "week1": {
      "monday": {
        "breakfast": ["Warm spiced oatmeal with almonds", "Herbal tea"],
        "lunch": ["Kitchari with vegetables", "Buttermilk"],
        "dinner": ["Steamed vegetables with quinoa", "Warm milk with turmeric"],
        "snacks": ["Soaked almonds", "Ginger tea"]
      }
      // ... continues for all days
    }
  },
  "guidelines": ["Follow Vata balancing principles", "Eat at regular times"],
  "spicesAndHerbs": ["Ginger", "Turmeric", "Cumin", "Coriander"],
  "mealTiming": {
    "breakfast": "7:00-8:00 AM",
    "lunch": "12:00-1:00 PM",
    "dinner": "6:00-7:00 PM"
  },
  "seasonalNotes": "Include warming foods during winter",
  "cookingMethods": ["Steam vegetables lightly", "Use warm spices"],
  "foodsToAvoid": ["Cold drinks", "Raw vegetables"],
  "hydrationTips": "Drink warm water throughout the day",
  "createdAt": "2025-09-23T10:00:00Z",
  "generatedBy": "AI Model"
}
```

### **9. GET /api/diet-plans?userId={userId}**

**File**: `app/api/diet-plans/route.ts`

- **Description**: Retrieves all past and current diet plans for a user
- **Authentication**: Required (Bearer token)
- **Query Parameters**:
  - `userId` (string, required): User ID to fetch plans for
- **Response**:

```json
[
  {
    "planId": "plan_uuid",
    "userId": "uuid",
    "startDate": "2025-09-23",
    "endDate": "2025-09-30",
    "planType": "weekly",
    "createdAt": "2025-09-23T10:00:00Z"
  }
]
```

---

## 📊 **HEALTH TRACKING ENDPOINTS**

### **10. POST /api/health-logs**

**File**: `app/api/health-logs/route.ts`

- **Description**: Creates a new daily health log entry for tracking mood, digestion, sleep quality
- **Authentication**: Required (Bearer token)
- **Request Body**:

```json
{
  "userId": "uuid",
  "logDate": "2025-09-23",
  "mood": 4,
  "digestion": 3,
  "sleepQuality": 5,
  "notes": "Feeling energetic today"
}
```

- **Response**:

```json
{
  "success": true,
  "logId": "log_uuid"
}
```

### **11. GET /api/health-logs?userId={userId}&period=month**

**File**: `app/api/health-logs/route.ts`

- **Description**: Retrieves user's health logs over a specified time period
- **Authentication**: Required (Bearer token)
- **Query Parameters**:
  - `userId` (string, required): User ID
  - `period` (string, optional): "week" | "month" | "3months" (default: "month")
- **Response**:

```json
[
  {
    "logId": "log_uuid",
    "logDate": "2025-09-23",
    "mood": 4,
    "digestion": 3,
    "wearableData": {
      "sleepQuality": 5,
      "steps": 8000,
      "heartRate": 72
    },
    "notes": "Feeling energetic today"
  }
]
```

---

## 🥗 **FOOD DATABASE ENDPOINTS**

### **12. GET /api/foods?search={query}&category={category}**

**File**: `app/api/foods/route.ts`

- **Description**: Searches the Ayurvedic food database with optional filtering
- **Authentication**: Required (Bearer token)
- **Query Parameters**:
  - `search` (string, optional): Search term for food names
  - `category` (string, optional): Food category filter
- **Response**:

```json
{
  "foods": [
    {
      "food_id": "food_uuid",
      "name": "Almonds",
      "description": "Nutritious nuts good for Vata balance",
      "category": "nuts",
      "vata_score": 2,
      "pitta_score": -1,
      "kapha_score": 1
    }
  ]
}
```

---

## 📝 **LEGACY/UTILITY ENDPOINTS**

### **13. GET /api/assessment**

**File**: `app/api/assessment/route.ts`

- **Description**: Legacy assessment endpoint (use /api/assessment/questions instead)
- **Authentication**: Required (Bearer token)

### **14. POST /api/posts**

**File**: `app/api/posts/route.ts`

- **Description**: Utility endpoint for content management
- **Authentication**: Required (Bearer token)

---

## 🔧 **API CONFIGURATION**

### **Environment Variables Required:**

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
DATABASE_URL=your-database-connection-string

# Custom AI Model (for diet plan generation)
DIET_MODEL_API_URL=http://your-model-endpoint.com/generate-diet-plan
DIET_MODEL_API_KEY=your-model-api-key
```

### **Authentication:**

- All API endpoints require Supabase authentication
- Include Bearer token in Authorization header
- Token obtained from Supabase Auth login/signup

### **Error Responses:**

All endpoints return consistent error format:

```json
{
  "error": "Error message description",
  "details": "Additional error details (optional)"
}
```

**Common HTTP Status Codes:**

- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (authentication required)
- `404` - Not Found
- `500` - Internal Server Error

---

## 🚀 **KEY FEATURES**

### **✅ AI-Powered Diet Generation**

- Custom AI model integration for personalized Ayurvedic diet plans
- Considers user's dosha profile, health logs, and preferences
- Fallback system ensures functionality even when AI model is unavailable

### **✅ Dosha Assessment System**

- Complete questionnaire-based assessment
- Automatic Prakriti (birth constitution) and Vikriti (current state) calculation
- Dual dosha detection for balanced constitutions

### **✅ Health Tracking**

- Daily mood, digestion, and sleep quality logging
- Historical data retrieval with flexible time periods
- Integration with wearable device data

### **✅ Food Database**

- Comprehensive Ayurvedic food database
- Dosha-specific scoring for each food item
- Search and category filtering capabilities

### **✅ Schema Compliance**

- All CRUD operations match database schema exactly
- Field mapping between API and database (e.g., `mood` ↔ `mood_rating`)
- Type-safe TypeScript implementation

---

## 🧬 **AYURVEDA CONCEPTS EXPLAINED**

### **🔥 primaryDosha vs doshaProfile - What's the Difference?**

**primaryDosha** (string): The **single dominant dosha** with the highest score
- Examples: `"Vata"`, `"Pitta"`, `"Kapha"`
- Used for: Simple logic, AI model input, basic recommendations
- Calculation: `scores.sort((a,b) => b.score - a.score)[0].name`

**doshaProfile** (string): The **complete constitutional profile** including dual constitutions
- Examples: `"Vata"`, `"Pitta"`, `"Vata-Pitta"`, `"Pitta-Kapha"`
- Used for: Detailed recommendations, complex diet planning, user display
- Calculation: Checks if top 2 doshas are within 5 points → creates dual constitution

```typescript
// Example from diet plan generation:
if (Math.abs(topTwo[0].score - topTwo[1].score) <= 5) {
  doshaProfile = `${topTwo[0].name}-${topTwo[1].name}` // "Vata-Pitta"
} else {
  doshaProfile = topTwo[0].name // "Vata"
}
```

### **🌱 Prakriti vs Vikriti - Constitutional Types**

**Prakriti**: Your **birth constitution** (what you were born with)
- Fixed throughout life
- Determines your natural tendencies and optimal lifestyle
- Set by `is_prakriti: true` in assessment

**Vikriti**: Your **current state** (how you are right now)  
- Changes based on lifestyle, stress, seasons, age
- Shows imbalances that need correction
- Can be different from Prakriti

**Current Implementation**: Both return same value (can be enhanced to track changes over time)

---

## � **TESTING ENDPOINTS**

**Base URL**: `http://localhost:3000` (development)

```bash
# Authentication required for all endpoints
Authorization: Bearer <supabase_jwt_token>

# User Management
GET    /api/users/{userId}
PUT    /api/users/{userId}
POST   /api/sync-user
GET    /api/profile

# Assessment System
GET    /api/assessment/questions
POST   /api/assessment/submit
GET    /api/dosha-scores

# Diet Planning (AI-Powered)
POST   /api/diet-plans/generate
GET    /api/diet-plans?userId={userId}

# Health Tracking
POST   /api/health-logs
GET    /api/health-logs?userId={userId}&period=month

# Food Database
GET    /api/foods?search={query}&category={category}
```

**All endpoints are functional, schema-compliant, and ready for frontend integration! 🎉**
