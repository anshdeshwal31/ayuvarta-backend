# 🤖 **CUSTOM AI MODEL INTEGRATION**

## 📋 **Model API Integration for Diet Plan Generation**

The diet plan generation API (`/api/diet-plans/generate`) is now configured to call your custom AI model instead of using external services like OpenAI.

## 🔌 **API Call Structure**

### **Your Model Endpoint Should Expect:**

**Method:** `POST`  
**URL:** `DIET_MODEL_API_URL` (configured in environment variables)  
**Headers:**

```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer YOUR_MODEL_API_KEY"
}
```

### **Request Body Format:**

```json
{
  "userProfile": {
    "name": "John Doe",
    "age": 30,
    "height_cm": 175,
    "weight_kg": 70,
    "bmi": 22.86,
    "location": null
  },
  "doshaProfile": {
    "primaryDosha": "Vata",
    "doshaProfile": "Vata-Pitta",
    "latestScores": {
      "vata_score": 45,
      "pitta_score": 35,
      "kapha_score": 20
    }
  },
  "healthLogs": [
    {
      "mood_rating": 4,
      "digestion_rating": 3,
      "notes": "Feeling energetic"
    }
  ],
  "planType": "weekly",
  "durationWeeks": 1
}
```

### **Expected Response Format:**

Your model should return a JSON response with this structure:

```json
{
  "meals": {
    "week1": {
      "monday": {
        "breakfast": ["Warm spiced oatmeal with almonds", "Herbal tea"],
        "lunch": ["Kitchari with vegetables", "Buttermilk"],
        "dinner": ["Steamed vegetables with quinoa", "Warm milk with turmeric"],
        "snacks": ["Soaked almonds", "Ginger tea"]
      },
      "tuesday": {
        "breakfast": ["..."],
        "lunch": ["..."],
        "dinner": ["..."],
        "snacks": ["..."]
      }
      // ... continue for all days of the week
    }
    // If planType is "monthly", include week2, week3, week4
  },
  "guidelines": [
    "Follow Vata balancing principles",
    "Eat meals at regular times",
    "Stay hydrated with warm water"
  ],
  "spicesAndHerbs": ["Ginger", "Turmeric", "Cumin", "Coriander", "Fennel"],
  "mealTiming": {
    "breakfast": "7:00-8:00 AM",
    "lunch": "12:00-1:00 PM",
    "dinner": "6:00-7:00 PM"
  },
  "seasonalNotes": "Include warming foods during winter months",
  "cookingMethods": [
    "Steam vegetables lightly",
    "Use warm spices",
    "Avoid cold/raw foods"
  ],
  "foodsToAvoid": ["Cold drinks", "Raw vegetables", "Processed foods"],
  "hydrationTips": "Drink warm water throughout the day, especially before meals"
}
```

## ⚙️ **Environment Variables Required:**

Add these to your `.env.local` file:

```bash
# Custom Diet Model API Configuration
DIET_MODEL_API_URL=http://your-model-api-endpoint.com/generate-diet-plan
DIET_MODEL_API_KEY=your-model-api-key
```

## 🔄 **How It Works:**

1. **Data Collection**: Backend gathers user profile, dosha scores, and recent health logs
2. **API Call**: Makes POST request to your model with structured data
3. **Fallback**: If model is unavailable, returns a basic default plan
4. **Response**: Merges model response with metadata and returns complete diet plan

## 🛡️ **Error Handling:**

- **Model Unavailable**: Falls back to basic plan structure
- **Invalid Response**: Keeps default plan and logs error
- **Network Issues**: Graceful degradation with fallback plan

## 📝 **Notes for Model Team:**

- **Input Data**: All user context is provided in structured format
- **Dosha Focus**: Primary dosha and dual constitutions are identified
- **Health Context**: Recent mood, digestion, and notes are included
- **Flexibility**: Model can return partial data - backend will merge with defaults
- **Scalability**: API supports both weekly and monthly plan types

## 🧪 **Testing:**

The API will work with a fallback plan even if your model isn't ready yet. Once your model endpoint is deployed, just update the environment variables and the integration will be complete.

---

**Backend is ready for your AI model integration! 🚀**
