import { createClient } from '@/lib/supabase/server'

/**
 * MAIN DATABASE UTILITY CLASS
 * 
 * This file replaces Prisma with direct PostgreSQL queries using Supabase.
 * It acts as a "middleman" between your API routes and the database.
 * 
 * WORKFLOW:
 * Frontend → API Route → database.ts methods → Supabase → PostgreSQL → Results back
 * 
 * WHY THIS APPROACH?
 * - No Prisma dependency issues
 * - Direct SQL for better performance
 * - Custom methods for Ayurvedic operations
 * - Easy to modify for ML model integration
 */

/**
 * BASE DATABASE CLASS
 * 
 * Provides basic CRUD operations (Create, Read, Update, Delete)
 * Think of this as creating "Prisma-like" methods but with direct SQL
 */
export class Database {
  /**
   * Get Supabase client for database operations
   * This connects to your PostgreSQL database through Supabase
   */
  protected static async getClient() {
    return await createClient()
  }

  /**
   * EXECUTE RAW SQL QUERIES
   * 
   * Use this when you need custom SQL that doesn't fit the basic CRUD operations
   * Example: Complex joins, aggregations, ML model data preparation
   * 
   * @param sql - The SQL query string
   * @param params - Parameters for the query (prevents SQL injection)
   */
  static async query(sql: string, params?: any[]) {
    const supabase = await this.getClient()
    
    try {
      // This executes any SQL query you write
      const { data, error } = await supabase.rpc('execute_sql', {
        query: sql,
        params: params || []
      })
      
      if (error) {
        console.error('Database query error:', error)
        throw new Error(`Database query failed: ${error.message}`)
      }
      
      return data
    } catch (err) {
      console.error('Database connection error:', err)
      throw err
    }
  }

  /**
   * INSERT NEW RECORD
   * 
   * Like Prisma's: prisma.tableName.create({ data: {...} })
   * Our version: Database.insert('tableName', {...})
   * 
   * @param table - Name of the table (e.g., 'users', 'foods')
   * @param data - Object with column names and values
   */
  static async insert(table: string, data: Record<string, any>) {
    const supabase = await this.getClient()
    
    const { data: result, error } = await supabase
      .from(table)           // SELECT table
      .insert(data)          // INSERT the data
      .select()              // RETURN the inserted record
      .single()              // GET only one record back
    
    if (error) {
      console.error(`Insert error in ${table}:`, error)
      throw new Error(`Failed to insert into ${table}: ${error.message}`)
    }
    
    return result
  }

  /**
   * UPDATE EXISTING RECORDS
   * 
   * Like Prisma's: prisma.tableName.update({ where: {...}, data: {...} })
   * Our version: Database.update('tableName', {...data}, {...where})
   * 
   * @param table - Name of the table
   * @param data - New values to set
   * @param where - Conditions to find the record to update
   */
  static async update(table: string, data: Record<string, any>, where: Record<string, any>) {
    const supabase = await this.getClient()
    
    let query = supabase.from(table).update(data)
    
    // Apply WHERE conditions (e.g., user_id = "123")
    Object.entries(where).forEach(([key, value]) => {
      query = query.eq(key, value)  // .eq means "equals"
    })
    
    const { data: result, error } = await query.select().single()
    
    if (error) {
      console.error(`Update error in ${table}:`, error)
      throw new Error(`Failed to update ${table}: ${error.message}`)
    }
    
    return result
  }

  /**
   * DELETE RECORDS
   * 
   * Like Prisma's: prisma.tableName.delete({ where: {...} })
   * Our version: Database.delete('tableName', {...where})
   */
  static async delete(table: string, where: Record<string, any>) {
    const supabase = await this.getClient()
    
    let query = supabase.from(table).delete()
    
    // Apply WHERE conditions
    Object.entries(where).forEach(([key, value]) => {
      query = query.eq(key, value)
    })
    
    const { error } = await query
    
    if (error) {
      console.error(`Delete error in ${table}:`, error)
      throw new Error(`Failed to delete from ${table}: ${error.message}`)
    }
    
    return true
  }

  /**
   * FIND ONE RECORD
   * 
   * Like Prisma's: prisma.tableName.findUnique({ where: {...} })
   * Our version: Database.findOne('tableName', {...where})
   * 
   * @param table - Name of the table
   * @param where - Conditions to find the record
   * @param select - Which columns to return (default: all)
   */
  static async findOne(table: string, where: Record<string, any>, select?: string) {
    const supabase = await this.getClient()
    
    let query = supabase.from(table).select(select || '*')
    
    // Apply WHERE conditions
    Object.entries(where).forEach(([key, value]) => {
      query = query.eq(key, value)
    })
    
    const { data, error } = await query.single()
    
    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows found (not an error)
      console.error(`Find error in ${table}:`, error)
      throw new Error(`Failed to find in ${table}: ${error.message}`)
    }
    
    return data
  }

  /**
   * FIND MULTIPLE RECORDS
   * 
   * Like Prisma's: prisma.tableName.findMany({ where: {...}, orderBy: {...} })
   * Our version: Database.findMany('tableName', {...where}, '*', {...orderBy})
   * 
   * @param table - Name of the table
   * @param where - Conditions (optional)
   * @param select - Which columns to return
   * @param orderBy - How to sort the results
   */
  static async findMany(table: string, where?: Record<string, any>, select?: string, orderBy?: { column: string, ascending?: boolean }) {
    const supabase = await this.getClient()
    
    let query = supabase.from(table).select(select || '*')
    
    // Apply WHERE conditions if provided
    if (where) {
      Object.entries(where).forEach(([key, value]) => {
        query = query.eq(key, value)
      })
    }
    
    // Apply sorting if provided
    if (orderBy) {
      query = query.order(orderBy.column, { ascending: orderBy.ascending ?? true })
    }
    
    const { data, error } = await query
    
    if (error) {
      console.error(`Find many error in ${table}:`, error)
      throw new Error(`Failed to find records in ${table}: ${error.message}`)
    }
    
    return data || []
  }

  /**
   * COUNT RECORDS
   * 
   * Like Prisma's: prisma.tableName.count({ where: {...} })
   * Our version: Database.count('tableName', {...where})
   */
  static async count(table: string, where?: Record<string, any>) {
    const supabase = await this.getClient()
    
    let query = supabase.from(table).select('*', { count: 'exact', head: true })
    
    if (where) {
      Object.entries(where).forEach(([key, value]) => {
        query = query.eq(key, value)
      })
    }
    
    const { count, error } = await query
    
    if (error) {
      console.error(`Count error in ${table}:`, error)
      throw new Error(`Failed to count records in ${table}: ${error.message}`)
    }
    
    return count || 0
  }
}

/**
 * AYURVEDIC-SPECIFIC DATABASE OPERATIONS
 * 
 * This class extends the basic Database class with specialized methods for:
 * 1. User management (sync with Supabase Auth)
 * 2. Dosha assessment data collection
 * 3. ML model integration (sending/receiving data)
 * 4. Diet plan management
 * 5. Health tracking
 * 
 * YOUR ML MODEL WORKFLOW:
 * Frontend Assessment → API collects scores → Send to ML model → Receive diet plan → Store & return to frontend
 */
export class AyurvedicDB extends Database {
  
  // ========================================
  // USER MANAGEMENT SECTION
  // ========================================
  
  /**
   * SYNC USER WITH SUPABASE AUTH
   * 
   * When a user signs up through Supabase Auth, we need to create a corresponding
   * record in our 'users' table to store Ayurvedic-specific data
   * 
   * Called from: /api/sync-user
   * 
   * @param authUser - User data from Supabase Auth
   */
  static async createUserProfile(authUser: {
    id: string
    email: string
    name?: string
  }) {
    // Check if user already exists in our database
    const existingUser = await this.findOne('users', { user_id: authUser.id })
    
    if (existingUser) {
      return existingUser // User already synced
    }
    
    // Create new user profile in our Ayurvedic system
    const userData = {
      user_id: authUser.id,           // Link to Supabase Auth
      email: authUser.email,
      name: authUser.name || null,
      phone_number: null,             // To be filled later
      height_cm: null,                // To be filled later
      weight_kg: null,                // To be filled later
      bmi: null,                      // To be filled later
      current_treatment_id: null      // To be filled later
      // created_at is auto-generated by DEFAULT now()
    }
    
    return await this.insert('users', userData)
  }

  /**
   * GET USER PROFILE BY AUTH ID
   * 
   * Retrieve complete user profile for the logged-in user
   * Used in dashboard and profile pages
   * 
   * @param userId - Supabase Auth user ID
   */
  static async getUserProfile(userId: string) {
    return await this.findOne('users', { user_id: userId })
  }

  /**
   * UPDATE USER PROFILE
   * 
   * Update user's personal information (phone, height, weight, etc.)
   * This data is important for accurate dosha assessment
   * 
   * @param userId - Supabase Auth user ID
   * @param updates - Fields to update (must match schema)
   */
  static async updateUserProfile(userId: string, updates: Record<string, any>) {
    // Only allow updates to fields that exist in the schema
    const allowedFields = ['name', 'email', 'phone_number', 'height_cm', 'weight_kg', 'bmi', 'current_treatment_id']
    const filteredUpdates: Record<string, any> = {}
    
    // Filter out any fields that don't exist in the schema
    Object.keys(updates).forEach(key => {
      if (allowedFields.includes(key)) {
        filteredUpdates[key] = updates[key]
      }
    })
    
    return await this.update('users', filteredUpdates, { user_id: userId })
  }

  // ========================================
  // DOSHA ASSESSMENT & ML MODEL INTEGRATION
  // ========================================
  
  /**
   * SAVE ASSESSMENT SCORES (FOR ML MODEL)
   * 
   * This is the key method for your ML workflow!
   * 
   * WORKFLOW:
   * 1. Frontend sends assessment answers
   * 2. This method saves raw scores
   * 3. Sends scores to your ML model
   * 4. Receives diet plan from ML model
   * 5. Saves and returns the diet plan
   * 
   * @param userId - User taking the assessment
   * @param assessmentScores - Raw scores from frontend (kapha, vata, pitta for each question)
   * @param responses - User's actual answers to questions
   */
  static async processAssessmentAndGetDietPlan(
    userId: string, 
    assessmentScores: {
      vata_score: number,
      pitta_score: number,
      kapha_score: number,
      total_questions: number,
      question_responses: any[] // Array of user's answers
    }
  ) {
    try {
      // 1. SAVE ASSESSMENT SCORES
      const doshaRecord = {
        user_id: userId,
        vata_score: assessmentScores.vata_score,
        pitta_score: assessmentScores.pitta_score,
        kapha_score: assessmentScores.kapha_score,
        is_prakriti: false  // Default to false, can be updated later
        // created_at is auto-generated by DEFAULT now()
      }
      
      const savedAssessment = await this.insert('dosha_scores', doshaRecord)
      
      // 2. SEND TO ML MODEL (YOU NEED TO IMPLEMENT THIS)
      const mlModelData = {
        user_id: userId,
        vata_score: assessmentScores.vata_score,
        pitta_score: assessmentScores.pitta_score,
        kapha_score: assessmentScores.kapha_score,
        user_profile: await this.getUserProfile(userId) // Send user data for context
      }
      
      // TODO: Replace this with your actual ML model API call
      const dietPlanFromML = await this.callMLModelForDietPlan(mlModelData)
      
      // 3. SAVE DIET PLAN FROM ML MODEL
      // Note: Current schema only supports basic diet plan fields
      // Additional ML model data needs to be stored separately or schema needs to be updated
      const dietPlanRecord = {
        user_id: userId,
        start_date: new Date().toISOString().split('T')[0], // Today's date
        end_date: new Date(Date.now() + (dietPlanFromML.duration_weeks || 4) * 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] // End date based on duration
        // created_at is auto-generated by DEFAULT now()
      }
      
      const savedDietPlan = await this.insert('diet_plans', dietPlanRecord)
      
      // TODO: Store ML model response data in a separate table or update schema
      // Currently the schema doesn't support storing detailed meal plans, recommendations, etc.
      
      // 4. RETURN COMPLETE RESULT TO FRONTEND
      return {
        assessment: savedAssessment,
        dietPlan: savedDietPlan,
        mlModelResponse: dietPlanFromML  // Return ML data even though we can't store it yet
      }
      
    } catch (error) {
      console.error('Error processing assessment:', error)
      throw new Error('Failed to process assessment and generate diet plan')
    }
  }

  /**
   * CALL YOUR ML MODEL API
   * 
   * This is where you'll integrate with your trained model
   * Replace this with your actual ML model endpoint
   * 
   * @param assessmentData - Dosha scores and user data
   */
  private static async callMLModelForDietPlan(assessmentData: any) {
    // TODO: Replace with your actual ML model API
    
    // EXAMPLE OF WHAT YOUR ML MODEL API CALL MIGHT LOOK LIKE:
    /*
    const response = await fetch('YOUR_ML_MODEL_ENDPOINT', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_MODEL_API_KEY'
      },
      body: JSON.stringify(assessmentData)
    })
    
    if (!response.ok) {
      throw new Error('ML Model API call failed')
    }
    
    return await response.json()
    */
    
    // TEMPORARY MOCK RESPONSE (remove this when you integrate real ML model)
    const primaryDosha = this.determinePrimaryDosha(
      assessmentData.vata_score,
      assessmentData.pitta_score,
      assessmentData.kapha_score
    )
    
    return {
      plan_name: `${primaryDosha} Balancing Diet Plan`,
      primary_dosha: primaryDosha,
      description: `A personalized diet plan to balance your dominant ${primaryDosha} dosha`,
      meal_plan: {
        breakfast: [`${primaryDosha}-friendly breakfast options`],
        lunch: [`${primaryDosha}-friendly lunch options`],
        dinner: [`${primaryDosha}-friendly dinner options`],
        snacks: [`${primaryDosha}-friendly snack options`]
      },
      food_recommendations: [`Foods that balance ${primaryDosha}`],
      foods_to_avoid: [`Foods that aggravate ${primaryDosha}`],
      lifestyle_tips: [`Lifestyle recommendations for ${primaryDosha} types`],
      duration_weeks: 4
    }
  }

  /**
   * DETERMINE PRIMARY DOSHA FROM SCORES
   * 
   * Simple logic to find which dosha has the highest score
   * Your ML model might use more sophisticated algorithms
   */
  private static determinePrimaryDosha(vata: number, pitta: number, kapha: number): string {
    if (vata >= pitta && vata >= kapha) return 'Vata'
    if (pitta >= kapha) return 'Pitta'
    return 'Kapha'
  }

  /**
   * GET USER'S ASSESSMENT HISTORY
   * 
   * Retrieve all past dosha assessments for a user
   * Useful for tracking changes over time
   */
  static async getUserAssessmentHistory(userId: string) {
    return await this.findMany('dosha_scores', 
      { user_id: userId }, 
      '*', 
      { column: 'created_at', ascending: false }  // Order by created_at, not assessment_date
    )
  }

  /**
   * GET LATEST DOSHA SCORES
   * 
   * Get the most recent assessment results for a user
   */
  static async getLatestDoshaScores(userId: string) {
    const history = await this.getUserAssessmentHistory(userId)
    return history.length > 0 ? history[0] : null
  }

  // ========================================
  // DIET PLAN MANAGEMENT
  // ========================================

  /**
   * GET USER'S ACTIVE DIET PLANS
   * 
   * Retrieve all diet plans for a user
   * Note: Current schema doesn't have is_active field, so we get all plans
   */
  static async getActiveDietPlans(userId: string) {
    return await this.findMany('diet_plans', 
      { user_id: userId },
      '*',
      { column: 'created_at', ascending: false }
    )
  }

  /**
   * GET DIET PLAN DETAILS
   * 
   * Get basic information about a specific diet plan
   * Note: Current schema only stores basic plan info (dates)
   */
  static async getDietPlanById(planId: string) {
    return await this.findOne('diet_plans', { plan_id: planId })
  }

  /**
   * DEACTIVATE OLD DIET PLANS
   * 
   * Note: Current schema doesn't support is_active field
   * This method is kept for future schema updates
   */
  static async deactivateOldDietPlans(userId: string) {
    // Current schema doesn't have is_active field
    // This would need schema update to implement
    console.log('Note: deactivateOldDietPlans not implemented - schema lacks is_active field')
    return true
  }

  // ========================================
  // FOOD DATABASE OPERATIONS
  // ========================================

  /**
   * SEARCH FOODS BY NAME OR CATEGORY
   * 
   * Allow users to search the food database
   * Useful for meal planning and food selection
   */
  static async searchFoods(searchTerm: string, category?: string) {
    const supabase = await this.getClient()
    
    let query = supabase
      .from('foods')
      .select('*')
    
    if (searchTerm) {
      query = query.or(`name.ilike.%${searchTerm}%, description.ilike.%${searchTerm}%`)
    }
    
    if (category) {
      query = query.eq('category', category)
    }
    
    const { data, error } = await query.order('name')
    
    if (error) {
      throw new Error(`Failed to search foods: ${error.message}`)
    }
    
    return data || []
  }

  /**
   * GET FOODS BY DOSHA EFFECT
   * 
   * Find foods that have specific dosha scores
   * Note: Schema uses vata_score, pitta_score, kapha_score (not vata_effect, etc.)
   */
  static async getFoodsByDoshaEffect(dosha: 'vata' | 'pitta' | 'kapha', minScore: number = 1) {
    const scoreColumn = `${dosha}_score`
    const supabase = await this.getClient()
    
    const { data, error } = await supabase
      .from('foods')
      .select('*')
      .gte(scoreColumn, minScore)
      .order('name')
    
    if (error) {
      throw new Error(`Failed to get foods by ${dosha} effect: ${error.message}`)
    }
    
    return data || []
  }

  /**
   * GET FOOD CATEGORIES
   * 
   * Get list of all available food categories
   * For filtering and organization in the frontend
   */
  static async getFoodCategories() {
    const supabase = await this.getClient()
    
    const { data, error } = await supabase
      .from('foods')
      .select('category')
      .not('category', 'is', null)
    
    if (error) {
      throw new Error(`Failed to get food categories: ${error.message}`)
    }
    
    // Get unique categories
    const categories = [...new Set(data?.map(item => item.category) || [])]
    return categories.sort()
  }

  // ========================================
  // HEALTH TRACKING
  // ========================================

  /**
   * LOG DAILY HEALTH DATA
   * 
   * Allow users to track daily health metrics
   * Useful for monitoring progress on the diet plan
   */
  static async logHealthData(userId: string, healthData: {
    mood_rating?: number      // Matches schema
    digestion_rating?: number // Matches schema
    wearable_data?: any      // Matches schema (jsonb)
    notes?: string           // Matches schema
  }) {
    const logEntry = {
      user_id: userId,
      log_date: new Date().toISOString().split('T')[0], // Today's date
      mood_rating: healthData.mood_rating || null,
      digestion_rating: healthData.digestion_rating || null,
      wearable_data: healthData.wearable_data ? JSON.stringify(healthData.wearable_data) : null,
      notes: healthData.notes || null
      // created_at is auto-generated (not in schema but commonly added)
    }
    
    // Check if entry for today already exists
    const existingLog = await this.findOne('health_logs', {
      user_id: userId,
      log_date: logEntry.log_date
    })
    
    if (existingLog) {
      // Update existing entry (remove log_date and user_id from update data)
      const updateData = {
        mood_rating: logEntry.mood_rating,
        digestion_rating: logEntry.digestion_rating,
        wearable_data: logEntry.wearable_data,
        notes: logEntry.notes
      }
      return await this.update('health_logs', updateData, {
        user_id: userId,
        log_date: logEntry.log_date
      })
    } else {
      // Create new entry
      return await this.insert('health_logs', logEntry)
    }
  }

  /**
   * GET HEALTH HISTORY
   * 
   * Retrieve health tracking data for a user
   * Can be filtered by date range
   */
  static async getHealthHistory(userId: string, days: number = 30) {
    const fromDate = new Date()
    fromDate.setDate(fromDate.getDate() - days)
    
    const supabase = await this.getClient()
    
    const { data, error } = await supabase
      .from('health_logs')
      .select('*')
      .eq('user_id', userId)
      .gte('log_date', fromDate.toISOString().split('T')[0])
      .order('log_date', { ascending: false })
    
    if (error) {
      throw new Error(`Failed to get health history: ${error.message}`)
    }
    
    return data || []
  }

  // ========================================
  // ANALYTICS & REPORTING
  // ========================================

  /**
   * GET USER DASHBOARD STATS
   * 
   * Compile all relevant data for the user dashboard
   * One method to get everything needed for the main page
   */
  static async getDashboardStats(userId: string) {
    try {
      const [
        userProfile,
        latestScores,
        activeDietPlans,
        recentHealthLogs
      ] = await Promise.all([
        this.getUserProfile(userId),
        this.getLatestDoshaScores(userId),
        this.getActiveDietPlans(userId),
        this.getHealthHistory(userId, 7) // Last 7 days
      ])
      
      return {
        user: userProfile,
        doshaScores: latestScores,
        dietPlan: activeDietPlans[0] || null,
        recentHealthLogs,
        stats: {
          totalAssessments: await this.count('dosha_scores', { user_id: userId }),
          totalDietPlans: await this.count('diet_plans', { user_id: userId }),
          healthLogDays: recentHealthLogs.length
        }
      }
    } catch (error) {
      console.error('Error getting dashboard stats:', error)
      throw new Error('Failed to load dashboard data')
    }
  }
}