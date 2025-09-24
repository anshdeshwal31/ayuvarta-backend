-- Ayurvedic Diet Management Database Schema
-- This script creates all the necessary tables for the Ayurvedic diet management system

-- Create treatments table first (referenced by users)
CREATE TABLE IF NOT EXISTS public.treatments (
  treatment_id uuid NOT NULL DEFAULT gen_random_uuid(),
  treatment_name text NOT NULL UNIQUE,
  CONSTRAINT treatments_pkey PRIMARY KEY (treatment_id)
);

-- Create users table (inherits from Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  user_id uuid NOT NULL,
  name text,
  email text UNIQUE,
  phone_number text UNIQUE,
  height_cm integer,
  weight_kg integer,
  bmi real,
  current_treatment_id uuid,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT users_pkey PRIMARY KEY (user_id),
  CONSTRAINT users_current_treatment_id_fkey FOREIGN KEY (current_treatment_id) REFERENCES public.treatments(treatment_id),
  CONSTRAINT users_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create practitioners table
CREATE TABLE IF NOT EXISTS public.practitioners (
  practitioner_id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone_number text UNIQUE,
  experience text,
  CONSTRAINT practitioners_pkey PRIMARY KEY (practitioner_id)
);

-- Create questionnaires table
CREATE TABLE IF NOT EXISTS public.questionnaires (
  questionnaire_id uuid NOT NULL DEFAULT gen_random_uuid(),
  title text NOT NULL UNIQUE,
  CONSTRAINT questionnaires_pkey PRIMARY KEY (questionnaire_id)
);

-- Create questions table
CREATE TABLE IF NOT EXISTS public.questions (
  question_id uuid NOT NULL DEFAULT gen_random_uuid(),
  questionnaire_id uuid NOT NULL,
  question_text text NOT NULL,
  CONSTRAINT questions_pkey PRIMARY KEY (question_id),
  CONSTRAINT questions_questionnaire_id_fkey FOREIGN KEY (questionnaire_id) REFERENCES public.questionnaires(questionnaire_id)
);

-- Create answer_options table
CREATE TABLE IF NOT EXISTS public.answer_options (
  option_id uuid NOT NULL DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL,
  option_text text NOT NULL,
  vata_score integer NOT NULL DEFAULT 0,
  pitta_score integer NOT NULL DEFAULT 0,
  kapha_score integer NOT NULL DEFAULT 0,
  CONSTRAINT answer_options_pkey PRIMARY KEY (option_id),
  CONSTRAINT answer_options_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.questions(question_id)
);

-- Create consultations table
CREATE TABLE IF NOT EXISTS public.consultations (
  consultation_id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  practitioner_id uuid NOT NULL,
  appointment_time timestamp with time zone NOT NULL,
  status text NOT NULL,
  CONSTRAINT consultations_pkey PRIMARY KEY (consultation_id),
  CONSTRAINT consultations_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id),
  CONSTRAINT consultations_practitioner_id_fkey FOREIGN KEY (practitioner_id) REFERENCES public.practitioners(practitioner_id)
);

-- Create diet_plans table
CREATE TABLE IF NOT EXISTS public.diet_plans (
  plan_id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT diet_plans_pkey PRIMARY KEY (plan_id),
  CONSTRAINT diet_plans_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id)
);

-- Create dosha_scores table
CREATE TABLE IF NOT EXISTS public.dosha_scores (
  score_id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  vata_score integer NOT NULL,
  pitta_score integer NOT NULL,
  kapha_score integer NOT NULL,
  is_prakriti boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT dosha_scores_pkey PRIMARY KEY (score_id),
  CONSTRAINT dosha_scores_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id)
);

-- Create doshas table
CREATE TABLE IF NOT EXISTS public.doshas (
  dosha_id uuid NOT NULL DEFAULT gen_random_uuid(),
  dosha_name text NOT NULL UNIQUE,
  CONSTRAINT doshas_pkey PRIMARY KEY (dosha_id)
);

-- Create foods table
CREATE TABLE IF NOT EXISTS public.foods (
  food_id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  category text,
  vata_score integer NOT NULL DEFAULT 0,
  pitta_score integer NOT NULL DEFAULT 0,
  kapha_score integer NOT NULL DEFAULT 0,
  CONSTRAINT foods_pkey PRIMARY KEY (food_id)
);

-- Create health_logs table
CREATE TABLE IF NOT EXISTS public.health_logs (
  log_id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  log_date date NOT NULL,
  mood_rating integer,
  digestion_rating integer,
  wearable_data jsonb,
  notes text,
  CONSTRAINT health_logs_pkey PRIMARY KEY (log_id),
  CONSTRAINT health_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id)
);

-- Create plan_items table
CREATE TABLE IF NOT EXISTS public.plan_items (
  plan_item_id uuid NOT NULL DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL,
  food_id uuid NOT NULL,
  day_of_week integer NOT NULL,
  meal_type text NOT NULL,
  CONSTRAINT plan_items_pkey PRIMARY KEY (plan_item_id),
  CONSTRAINT plan_items_plan_id_fkey FOREIGN KEY (plan_id) REFERENCES public.diet_plans(plan_id),
  CONSTRAINT plan_items_food_id_fkey FOREIGN KEY (food_id) REFERENCES public.foods(food_id)
);

-- Create shopping_lists table
CREATE TABLE IF NOT EXISTS public.shopping_lists (
  list_id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  plan_id uuid,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT shopping_lists_pkey PRIMARY KEY (list_id),
  CONSTRAINT shopping_lists_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id),
  CONSTRAINT shopping_lists_plan_id_fkey FOREIGN KEY (plan_id) REFERENCES public.diet_plans(plan_id)
);

-- Create shopping_list_items table
CREATE TABLE IF NOT EXISTS public.shopping_list_items (
  list_item_id uuid NOT NULL DEFAULT gen_random_uuid(),
  list_id uuid NOT NULL,
  food_id uuid NOT NULL,
  quantity text,
  is_checked boolean DEFAULT false,
  CONSTRAINT shopping_list_items_pkey PRIMARY KEY (list_item_id),
  CONSTRAINT shopping_list_items_list_id_fkey FOREIGN KEY (list_id) REFERENCES public.shopping_lists(list_id),
  CONSTRAINT shopping_list_items_food_id_fkey FOREIGN KEY (food_id) REFERENCES public.foods(food_id)
);

-- Insert initial data

-- Insert default doshas
INSERT INTO public.doshas (dosha_name) VALUES 
('Vata'), ('Pitta'), ('Kapha')
ON CONFLICT (dosha_name) DO NOTHING;

-- Insert sample treatments
INSERT INTO public.treatments (treatment_name) VALUES 
('General Wellness'),
('Weight Management'),
('Digestive Health'),
('Stress Management'),
('Joint Health'),
('Respiratory Health'),
('Skin Care'),
('Cardiovascular Health')
ON CONFLICT (treatment_name) DO NOTHING;

-- Insert sample foods with Ayurvedic properties
INSERT INTO public.foods (name, description, category, vata_score, pitta_score, kapha_score) VALUES 
('Rice', 'Basmati rice, cooling and easy to digest', 'Grains', -1, -2, 1),
('Ginger', 'Fresh ginger root, warming digestive aid', 'Spices', -2, 1, -1),
('Coconut', 'Fresh coconut, cooling and nourishing', 'Fruits', -1, -2, 1),
('Turmeric', 'Golden spice with anti-inflammatory properties', 'Spices', 0, -1, -1),
('Almonds', 'Soaked almonds, nourishing and grounding', 'Nuts', -2, 0, 1),
('Cucumber', 'Fresh cucumber, cooling and hydrating', 'Vegetables', 0, -2, 0),
('Ghee', 'Clarified butter, deeply nourishing', 'Dairy', -2, -1, 0),
('Mung Beans', 'Green lentils, easy to digest protein', 'Legumes', -1, -1, 0),
('Spinach', 'Fresh leafy greens, iron-rich', 'Vegetables', 0, -1, -1),
('Cardamom', 'Aromatic spice, digestive and cooling', 'Spices', -1, -1, -1)
ON CONFLICT DO NOTHING;

-- Insert sample questionnaire
INSERT INTO public.questionnaires (title) VALUES 
('Prakriti Assessment - Body Constitution'),
('Vikriti Assessment - Current Imbalance')
ON CONFLICT (title) DO NOTHING;

-- Add Row Level Security (RLS) policies
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diet_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dosha_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shopping_lists ENABLE ROW LEVEL SECURITY;

-- Create policies for users to access their own data
CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own diet plans" ON public.diet_plans
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own dosha scores" ON public.dosha_scores
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own health logs" ON public.health_logs
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own consultations" ON public.consultations
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view own shopping lists" ON public.shopping_lists
  FOR ALL USING (auth.uid() = user_id);

-- Allow public read access to reference tables
CREATE POLICY "Public read access to foods" ON public.foods
  FOR SELECT USING (true);

CREATE POLICY "Public read access to treatments" ON public.treatments
  FOR SELECT USING (true);

CREATE POLICY "Public read access to doshas" ON public.doshas
  FOR SELECT USING (true);

CREATE POLICY "Public read access to questionnaires" ON public.questionnaires
  FOR SELECT USING (true);

CREATE POLICY "Public read access to questions" ON public.questions
  FOR SELECT USING (true);

CREATE POLICY "Public read access to answer options" ON public.answer_options
  FOR SELECT USING (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_diet_plans_user_id ON public.diet_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_dosha_scores_user_id ON public.dosha_scores(user_id);
CREATE INDEX IF NOT EXISTS idx_health_logs_user_id ON public.health_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_health_logs_date ON public.health_logs(log_date);
CREATE INDEX IF NOT EXISTS idx_foods_category ON public.foods(category);
CREATE INDEX IF NOT EXISTS idx_consultations_user_id ON public.consultations(user_id);
CREATE INDEX IF NOT EXISTS idx_shopping_lists_user_id ON public.shopping_lists(user_id);

-- Create function to automatically insert user into public.users when they sign up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (user_id, email, name)
  VALUES (new.id, new.email, new.raw_user_meta_data->>'full_name');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically create user profile
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

COMMENT ON TABLE public.users IS 'User profiles with Ayurvedic health data';
COMMENT ON TABLE public.foods IS 'Food database with Ayurvedic properties and dosha scores';
COMMENT ON TABLE public.diet_plans IS 'Personalized diet plans for users';
COMMENT ON TABLE public.dosha_scores IS 'Prakriti and Vikriti assessments';
COMMENT ON TABLE public.health_logs IS 'Daily health tracking data';