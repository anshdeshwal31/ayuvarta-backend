-- Updated Ayurvedic Diet Management Database Schema
-- Run this script in Supabase SQL Editor to update the existing schema

-- First, add new columns to the existing users table for user_profile data
ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS primary_dosha text,
ADD COLUMN IF NOT EXISTS secondary_dosha text,
ADD COLUMN IF NOT EXISTS allergies jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS dietary_preferences text CHECK (dietary_preferences IN ('vegetarian', 'non-vegetarian', 'vegan')),
ADD COLUMN IF NOT EXISTS cuisine_preference text,
ADD COLUMN IF NOT EXISTS location text;

-- Create new diet_recommendations table to store LLM responses
CREATE TABLE IF NOT EXISTS public.diet_recommendations (
  recommendation_id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  
  -- Food Guidelines (from LLM response)
  grains jsonb DEFAULT '{}'::jsonb,
  vegetables jsonb DEFAULT '{}'::jsonb,
  fruits jsonb DEFAULT '{}'::jsonb,
  proteins jsonb DEFAULT '{}'::jsonb,
  dairy jsonb DEFAULT '{}'::jsonb,
  spices jsonb DEFAULT '{}'::jsonb,
  beverages jsonb DEFAULT '{}'::jsonb,
  
  -- Nutrient Guidelines
  nutrient_guidelines jsonb DEFAULT '{}'::jsonb,
  
  -- Meal Timing
  meal_timing jsonb DEFAULT '{}'::jsonb,
  
  -- Portion Guidelines
  portion_guidelines jsonb DEFAULT '{}'::jsonb,
  
  -- Lifestyle Recommendations
  lifestyle_recommendations jsonb DEFAULT '{}'::jsonb,
  
  -- Flexibility Options
  flexibility_options jsonb DEFAULT '{}'::jsonb,
  
  -- Metadata
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  is_active boolean DEFAULT true,
  
  CONSTRAINT diet_recommendations_pkey PRIMARY KEY (recommendation_id),
  CONSTRAINT diet_recommendations_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_diet_recommendations_user_id ON public.diet_recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_diet_recommendations_active ON public.diet_recommendations(user_id, is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_users_primary_dosha ON public.users(primary_dosha);
CREATE INDEX IF NOT EXISTS idx_users_dietary_preferences ON public.users(dietary_preferences);

-- Enable RLS for diet_recommendations table
ALTER TABLE public.diet_recommendations ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for diet_recommendations
CREATE POLICY "Users can view own diet recommendations" ON public.diet_recommendations
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own diet recommendations" ON public.diet_recommendations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own diet recommendations" ON public.diet_recommendations
  FOR UPDATE USING (auth.uid() = user_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_diet_recommendations_updated_at
  BEFORE UPDATE ON public.diet_recommendations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Update the handle_new_user function to include new fields
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (user_id, email, name, allergies)
  VALUES (new.id, new.email, new.raw_user_meta_data->>'full_name', '[]'::jsonb);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comments for documentation
COMMENT ON TABLE public.diet_recommendations IS 'AI-generated personalized diet recommendations based on user profile and dosha assessment';
COMMENT ON COLUMN public.users.primary_dosha IS 'Primary dosha type: Vata-dominant, Pitta-dominant, or Kapha-dominant';
COMMENT ON COLUMN public.users.secondary_dosha IS 'Secondary dosha influence: Vata, Pitta, or Kapha';
COMMENT ON COLUMN public.users.allergies IS 'JSON array of food allergies and intolerances';
COMMENT ON COLUMN public.users.dietary_preferences IS 'Dietary preference: vegetarian, non-vegetarian, or vegan';
COMMENT ON COLUMN public.users.cuisine_preference IS 'Preferred cuisine type';

-- Example of how the diet_recommendations data structure will look:
/*
grains: {
  "can_eat": ["Oats", "Pearl Millet (Bajra)", "Corn", "Puffed Rice (Murmura)"],
  "avoid": ["Rice (in excess)", "refined grains"],
  "notes": "Choose warm, cooked grains. Avoid cold or raw grains, especially in larger quantities."
}

vegetables: {
  "can_eat": ["Pumpkin", "Carrot", "Bottle Gourd (Lauki)", "Pointed Gourd (Parwal)"],
  "avoid": ["Raw, cold salads", "wind-producing vegetables like cabbage in excess"],
  "notes": "Prioritize cooked, warm, and well-seasoned vegetables."
}

nutrient_guidelines: {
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
}
*/