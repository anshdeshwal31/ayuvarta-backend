# 🚀 **COMPLETE API ENDPOINTS DOCUMENTATION**

This document provides a comprehensive overview of all API endpoints in the Ayurveza application, including their request/response structures and functionality.

## 🆕 **RECENT UPDATES (Schema v2.0)**

### **Database Schema Changes:**

- ✅ **Enhanced User Profile**: Added `primary_dosha`, `secondary_dosha`, `allergies`, `dietary_preferences`, `cuisine_preference`, `location` fields
- ✅ **New Diet Recommendations Table**: Stores comprehensive LLM-generated diet guidelines with detailed food categories
- ✅ **User Profile Structure**: Now includes nested `user_profile` object with dosha preferences and dietary data

### **API Enhancements:**

- ✅ **Enhanced POST /api/assessment/submit**: Now automatically triggers LLM API call and processes responses
- ✅ **POST /api/assessment/process-llm-response**: Standalone endpoint for processing LLM responses (if needed)
- ✅ **POST/GET /api/diet-recommendations**: Store and retrieve AI-generated diet recommendations
- ✅ **Enhanced PUT /api/users/{userId}**: Now handles basic profile fields (name, height, weight, location, phone)
- ✅ **Enhanced GET /api/users/{userId}**: Returns complete profile with LLM-populated dosha information

### **Data Flow:**

1. **User Profile Creation**: Frontend collects basic info (`name`, `location`, `height`, `weight`, `phonenumber`) → Stored in users table
2. **Assessment Submission**: User submits answers → `/api/assessment/submit` automatically triggers LLM API call
3. **Backend Processing**:
   - Calculate dosha scores
   - Make LLM API call with user data + assessment results
   - Process LLM response: update user profile + store diet recommendations
4. **Response**: Returns dosha profile to frontend (LLM processing happens in background)---

## 📋 **AUTHENTICATION ENDPOINTS**

### **POST /auth/confirm**

**File**: `app/auth/confirm/route.ts`

- **Description**: Confirms user email verification from Supabase auth
- **Request**: URL parameters from Supabase email confirmation
- **Response**: Redirects to appropriate page based on confirmation status

---

## � **USER MANAGEMENT ENDPOINTS**

### **1. GET /api/users/{userId}** // updated

**File**: `app/api/users/[userId]/route.ts`

- **Description**: Retrieves a user's complete profile, including physical metrics, dosha profile, and user preferences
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
  "location": "Mumbai, India",
  "height_cm": 175,
  "weight_kg": 70,
  "bmi": 22.86,
  "user_profile": {
    "primary_dosha": "Vata-dominant",
    "secondary_dosha": "Pitta",
    "allergies": ["nuts", "dairy"],
    "preferences": "vegetarian",
    "cuisine": "Indian"
  },
  "doshaProfile": {
    "prakriti": "Vata-Pitta",
    "vikriti": "Pitta"
  }
}
```

### **2. PUT /api/users/{userId}** // updated

**File**: `app/api/users/[userId]/route.ts`

- **Description**: Updates basic user profile information (name, physical metrics, location, phone). Automatically recalculates BMI when height or weight is updated
- **Authentication**: Required (Bearer token)
- **Note**: Dosha-related fields are managed by LLM processing and cannot be updated directly
- **Request Body**:

```json
{
  "name": "Jane Doe",
  "location": "Mumbai, India",
  "height_cm": 175,
  "weight_kg": 72,
  "phone_number": "9876543210"
}
```

- **Response**:

```json
{
  "success": true,
  "user": {
    "userId": "uuid",
    "name": "Jane Doe",
    "location": "Mumbai, India",
    "height_cm": 175,
    "weight_kg": 72,
    "bmi": 23.51,
    "user_profile": {
      "primary_dosha": "Vata-dominant",
      "secondary_dosha": "Pitta",
      "allergies": ["nuts"],
      "preferences": "vegetarian",
      "cuisine": "Indian"
    }
    // ... other user data
  }
}
```

### **3. Profile Setup Flow** _(NEW)_

**Frontend Pages**: `/profile-setup` and `/dashboard`

- **Description**: **AUTOMATIC PROFILE MANAGEMENT** - The application now automatically handles user profile creation and completion without requiring a separate sync endpoint.
- **How it works**:
  1. **Dashboard Auto-Creation**: When users access `/dashboard`, it automatically creates their database record if it doesn't exist
  2. **Profile Completion Check**: If essential profile data (name, height, weight) is missing, users are redirected to `/profile-setup`
  3. **BMI Auto-Calculation**: Profile form automatically calculates and saves BMI
- **User Journey**: `Login → Profile Check → Profile Setup (if incomplete) → Dashboard → Assessment`
- **No API calls needed**: Profile creation and validation happens server-side during page rendering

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

### **6. POST /api/assessment/submit** // updated

**File**: `app/api/assessment/submit/route.ts`

- **Description**: **DOSHA CALCULATION + LLM INTEGRATION** - Submits assessment answers, calculates dosha scores, and automatically triggers LLM API call for personalized recommendations
- **Authentication**: Required (Bearer token)
- **Complete Flow**:
  1. **Dosha Calculation**: Same scoring logic as before (vata/pitta/kapha scores)
  2. **LLM API Call**: Automatically makes LLM call with user data + assessment results
  3. **Data Processing**: Updates user profile with LLM dosha data + stores diet recommendations
  4. **Response**: Returns calculated dosha profile (LLM processing happens in background)
- **How Calculation Works**:
  1. **Scoring**: Each answer has vata_score, pitta_score, kapha_score from database
  2. **Totaling**: Sum all scores for each dosha across all questions
  3. **Ranking**: Sort doshas by total score (highest to lowest)
  4. **Prakriti Logic**:
     - **Single Dosha**: `"Vata"`, `"Pitta"`, or `"Kapha"` (if clear winner)
     - **Dual Dosha**: `"Vata-Pitta"`, `"Pitta-Kapha"`, `"Vata-Kapha"` (if top 2 scores within 2 points)
  5. **LLM Integration**: Sends user profile + dosha scores to LLM for personalized recommendations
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

### **6b. POST /api/assessment/process-llm-response** // new

**File**: `app/api/assessment/process-llm-response/route.ts`

- **Description**: **LLM INTEGRATION** - Processes complete LLM response after assessment completion
- **Authentication**: Required (Bearer token)
- **Purpose**:
  1. Updates user profile with dosha data from LLM response
  2. Stores complete diet recommendations from LLM response
- **When to Call**: After user completes assessment and LLM returns personalized recommendations
- **Request Body**: Complete LLM response in the format you specified:

```json
{
  "user_profile": {
    "primary_dosha": "Vata-dominant",
    "secondary_dosha": "Pitta",
    "allergies": ["nuts", "dairy"],
    "preferences": "vegetarian",
    "cuisine": "Indian"
  },
  "food_guidelines": {
    "grains": {
      "can_eat": [
        "Oats",
        "Pearl Millet (Bajra)",
        "Corn",
        "Puffed Rice (Murmura)"
      ],
      "avoid": ["Rice (in excess)", "refined grains"],
      "notes": "Choose warm, cooked grains. Avoid cold or raw grains, especially in larger quantities."
    },
    "vegetables": {
      "can_eat": [
        "Pumpkin",
        "Carrot",
        "Bottle Gourd (Lauki)",
        "Pointed Gourd (Parwal)"
      ],
      "avoid": [
        "Raw, cold salads",
        "wind-producing vegetables like cabbage in excess"
      ],
      "notes": "Prioritize cooked, warm, and well-seasoned vegetables."
    }
    // ... all other food categories
  },
  "nutrient_guidelines": {
    "carbohydrates": {
      "suggested_range_percent": "40-50%",
      "notes": "Prioritize complex carbohydrates from whole grains and vegetables."
    }
    // ... other nutrient guidelines
  },
  "meal_timing": {
    "breakfast": "7-9 AM",
    "lunch": "12-2 PM (main meal)",
    "snack": "3-4 PM",
    "dinner": "6-8 PM (light meal)",
    "notes": "Maintain a regular meal schedule to balance Vata."
  },
  "portion_guidelines": {
    "grains": "1-2 cups cooked per meal",
    "vegetables": "1-2 cups per meal"
    // ... other portion guidelines
  },
  "lifestyle_recommendations": {
    "exercise": "Regular gentle exercise like yoga or walking is recommended.",
    "sleep": "Aim for 7-8 hours of regular, restful sleep."
    // ... other lifestyle recommendations
  },
  "flexibility_options": {
    "food_rotation": "Rotate your food choices to prevent boredom and ensure nutritional diversity."
    // ... other flexibility options
  }
}
```

- **Response**:

```json
{
  "success": true,
  "message": "LLM response processed successfully",
  "recommendationId": "uuid",
  "userProfileUpdated": true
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

## 🤖 **AI DIET RECOMMENDATIONS ENDPOINTS** _(NEW)_

### **8. POST /api/diet-recommendations** // legacy

**File**: `app/api/diet-recommendations/route.ts`

- **Description**: **LEGACY ENDPOINT** - Direct storage of diet recommendations (use `/api/assessment/process-llm-response` instead)
- **Authentication**: Required (Bearer token)
- **Note**: For new implementations, use the LLM processing endpoint which handles both user profile updates and recommendation storage
- **Request Body**:

```json
{
  "food_guidelines": {
    "grains": {
      "can_eat": [
        "Oats",
        "Pearl Millet (Bajra)",
        "Corn",
        "Puffed Rice (Murmura)"
      ],
      "avoid": ["Rice (in excess)", "refined grains"],
      "notes": "Choose warm, cooked grains. Avoid cold or raw grains, especially in larger quantities."
    },
    "vegetables": {
      "can_eat": [
        "Pumpkin",
        "Carrot",
        "Bottle Gourd (Lauki)",
        "Pointed Gourd (Parwal)"
      ],
      "avoid": [
        "Raw, cold salads",
        "wind-producing vegetables like cabbage in excess"
      ],
      "notes": "Prioritize cooked, warm, and well-seasoned vegetables."
    },
    "fruits": {
      "can_eat": ["Papaya", "Pomegranate"],
      "avoid": ["Cold or sour fruits in excess"],
      "notes": "Enjoy ripe, sweet, and warm fruits."
    },
    "proteins": {
      "can_eat": ["Legumes (cooked)", "Dairy (in moderation)"],
      "avoid": [
        "Overly processed protein sources",
        "Meat products (due to vegetarian preference)"
      ],
      "notes": "Focus on easily digestible vegetarian proteins."
    },
    "dairy": {
      "can_eat": ["Cow's Ghee", "Milk", "Yogurt (Dahi)"],
      "avoid": ["Cold dairy products"],
      "notes": "Incorporate ghee and warm milk into your diet."
    },
    "spices": {
      "can_use": [
        "Cumin",
        "Coriander",
        "Ginger",
        "Cardamom",
        "Black Pepper",
        "Turmeric"
      ],
      "avoid": ["Excessive amounts of pungent or spicy spices"],
      "notes": "Use spices generously to enhance digestion."
    },
    "beverages": {
      "can_drink": ["Herbal Tea", "Lukewarm Water"],
      "avoid": ["Cold drinks", "caffeinated beverages", "Alcohol"]
    }
  },
  "nutrient_guidelines": {
    "carbohydrates": {
      "suggested_range_percent": "40-50%",
      "notes": "Prioritize complex carbohydrates from whole grains and vegetables."
    },
    "proteins": {
      "suggested_range_percent": "20-25%",
      "notes": "Ensure adequate protein intake from vegetarian sources."
    },
    "fats": {
      "suggested_range_percent": "20-25%",
      "notes": "Include healthy fats from ghee, nuts, and seeds (in moderation)."
    },
    "hydration": {
      "water_intake_liters": "2-3",
      "notes": "Drink warm water throughout the day to aid digestion and hydration."
    }
  },
  "meal_timing": {
    "breakfast": "7-9 AM",
    "lunch": "12-2 PM (main meal)",
    "snack": "3-4 PM",
    "dinner": "6-8 PM (light meal)",
    "notes": "Maintain a regular meal schedule to balance Vata."
  },
  "portion_guidelines": {
    "grains": "1-2 cups cooked per meal",
    "vegetables": "1-2 cups per meal",
    "fruits": "1 serving per snack",
    "proteins": "½-1 cup cooked legumes per meal",
    "fats": "1-2 tsp per meal"
  },
  "lifestyle_recommendations": {
    "exercise": "Regular gentle exercise like yoga or walking is recommended.",
    "sleep": "Aim for 7-8 hours of regular, restful sleep.",
    "mental_health": "Practice relaxation techniques like meditation or deep breathing.",
    "detox": "Incorporate gentle detox practices like Abhyanga (self-massage) with warm oil."
  },
  "flexibility_options": {
    "food_rotation": "Rotate your food choices to prevent boredom and ensure nutritional diversity.",
    "seasonal_adjustments": "Adjust your diet based on seasonal produce for optimal benefits.",
    "spice_variations": "Experiment with different spice combinations to find what suits your palate and aids digestion."
  }
}
```

- **Response**:

```json
{
  "success": true,
  "recommendationId": "uuid"
}
```

### **9. GET /api/diet-recommendations** // new

**File**: `app/api/diet-recommendations/route.ts`

- **Description**: Retrieves the user's active personalized diet recommendations
- **Authentication**: Required (Bearer token)
- **Response**:

```json
{
  "recommendation": {
    "recommendationId": "uuid",
    "food_guidelines": {
      // ... same structure as POST request
    },
    "nutrient_guidelines": {
      /* ... */
    },
    "meal_timing": {
      /* ... */
    },
    "portion_guidelines": {
      /* ... */
    },
    "lifestyle_recommendations": {
      /* ... */
    },
    "flexibility_options": {
      /* ... */
    },
    "created_at": "2025-09-26T10:30:00Z",
    "updated_at": "2025-09-26T10:30:00Z"
  }
}
```

---

## 🍽️ **DIET PLAN ENDPOINTS**

### **10. POST /api/diet-plans/generate**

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

### **✅ Enhanced Dosha Assessment System**

- **Complete questionnaire-based assessment** with scoring algorithm
- **Dual assessment types**: Prakriti (birth constitution) vs Vikriti (current state)
- **Database distinction**: Uses `is_prakriti` field to track assessment type
- **Automatic calculation**: Prakriti and Vikriti determination with dual dosha detection
- **Profile integration**: Dosha profile displayed on dashboard with assessment history
- **Guided user flow**: Dashboard shows assessment status and prompts for completion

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

### **✅ Enhanced User Experience** _(NEW)_

- **Automatic Profile Creation**: No manual sync required - handled server-side
- **Profile Completion Flow**: Guided setup for essential user information (height, weight, BMI)
- **Smart Redirects**: Incomplete profiles automatically directed to setup page
- **Dashboard Integration**: Complete user overview with profile, dosha results, and health tracking
- **Assessment Integration**: Clear calls-to-action for dosha assessment with results display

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
  doshaProfile = `${topTwo[0].name}-${topTwo[1].name}`; // "Vata-Pitta"
} else {
  doshaProfile = topTwo[0].name; // "Vata"
}
```

### **🌱 Prakriti vs Vikriti - Constitutional Types**

**Prakriti**: Your **birth constitution** (what you were born with)

- Fixed throughout life
- Determines your natural tendencies and optimal lifestyle
- **Database**: Stored with `is_prakriti: true` in `dosha_scores` table
- **Recommendation**: Take once, ideally in early adulthood

**Vikriti**: Your **current state** (how you are right now)

- Changes based on lifestyle, stress, seasons, age
- Shows imbalances that need correction
- **Database**: Stored with `is_prakriti: false` in `dosha_scores` table
- **Recommendation**: Take periodically to track changes

### **🔍 Database Implementation of `is_prakriti`**

The `dosha_scores` table uses the `is_prakriti` boolean field to distinguish assessment types:

```sql
-- Prakriti Assessment (Birth Constitution)
INSERT INTO dosha_scores (user_id, vata_score, pitta_score, kapha_score, is_prakriti)
VALUES ('user-id', 45, 35, 20, true);

-- Vikriti Assessment (Current State)
INSERT INTO dosha_scores (user_id, vata_score, pitta_score, kapha_score, is_prakriti)
VALUES ('user-id', 40, 45, 15, false);
```

**Current API Behavior**:

- `/api/assessment/submit` sets `is_prakriti: true` (constitutional assessment)
- Future enhancement: Add parameter to specify assessment type
- Dashboard can show both types with proper labeling

---

## � **TESTING ENDPOINTS**

**Base URL**: `http://localhost:3000` (development)

```bash
# Authentication required for all endpoints
Authorization: Bearer <supabase_jwt_token>

# User Management
GET    /api/users/{userId}
PUT    /api/users/{userId}
GET    /api/profile

# Profile Setup (Frontend Pages)
GET    /profile-setup    # Profile completion form
GET    /dashboard        # Auto-creates user & checks profile completeness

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
