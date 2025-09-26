import { createClient } from '@/lib/supabase/server'
import { AyurvedicDB } from '@/lib/database'
import { redirect } from 'next/navigation'

export default async function DashboardPage() {
  const supabase = await createClient()
  
  const { data: { user }, error } = await supabase.auth.getUser()
  
  if (error || !user) {
    redirect('/auth/login')
  }

  // Fetch user data from our PostgreSQL database
  let userData = await AyurvedicDB.getUserProfile(user.id)
  
  // If user doesn't exist in our database, create them
  if (!userData) {
    userData = await AyurvedicDB.createUserProfile({
      id: user.id,
      email: user.email || '',
      name: user.user_metadata?.full_name || undefined,
    })
  }

  // Check if profile is complete - redirect to setup if not
  const isProfileComplete = userData && 
    (userData as any).name && 
    (userData as any).height_cm && 
    (userData as any).weight_kg

  if (!isProfileComplete) {
    redirect('/profile-setup')
  }

  // Get user's diet plans and dosha scores
  const dietPlans = await AyurvedicDB.getActiveDietPlans(user.id)
  const doshaScores = await AyurvedicDB.getUserAssessmentHistory(user.id)
  const healthLogs = await AyurvedicDB.getHealthHistory(user.id, 5)
  const latestDoshaScores = await AyurvedicDB.getLatestDoshaScores(user.id)

  // Calculate dosha profile from latest scores
  let doshaProfile: { prakriti: string | null, vikriti: string | null } = { prakriti: null, vikriti: null }
  if (latestDoshaScores && typeof latestDoshaScores === 'object' && 'vata_score' in latestDoshaScores) {
    const { vata_score, pitta_score, kapha_score } = latestDoshaScores as any
    
    // Determine primary and secondary doshas
    const scores = [
      { name: 'Vata', score: vata_score },
      { name: 'Pitta', score: pitta_score },
      { name: 'Kapha', score: kapha_score }
    ].sort((a, b) => b.score - a.score)
    
    // If two doshas are close, create a dual constitution
    const scoreDifference = scores[0].score - scores[1].score
    if (scoreDifference <= 2) { // Close scores indicate dual constitution
      doshaProfile.prakriti = `${scores[0].name}-${scores[1].name}`
    } else {
      doshaProfile.prakriti = scores[0].name
    }
    doshaProfile.vikriti = scores[0].name // Simplified for now
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Ayurvedic Diet Dashboard</h1>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* User Profile Card */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Profile</h2>
            <a 
              href="/profile-setup" 
              className="text-blue-600 hover:text-blue-800 text-sm underline"
            >
              Edit Profile
            </a>
          </div>
          <p><strong>Name:</strong> {(userData as any)?.name}</p>
          <p><strong>Email:</strong> {(userData as any)?.email}</p>
          <p><strong>Height:</strong> {(userData as any).height_cm} cm</p>
          <p><strong>Weight:</strong> {(userData as any).weight_kg} kg</p>
          <p><strong>BMI:</strong> {(userData as any).bmi}</p>
          {(userData as any)?.phone_number && (
            <p><strong>Phone:</strong> {(userData as any).phone_number}</p>
          )}
        </div>

        {/* Dosha Profile Card */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Dosha Profile</h2>
            <a 
              href="/assessment/questions" 
              className="text-blue-600 hover:text-blue-800 text-sm underline"
            >
              Take Assessment
            </a>
          </div>
          {doshaProfile.prakriti ? (
            <div className="space-y-2">
              <p><strong>Prakriti (Constitution):</strong> {doshaProfile.prakriti}</p>
              <p><strong>Vikriti (Current State):</strong> {doshaProfile.vikriti}</p>
              {latestDoshaScores && (
                <div className="mt-4 text-sm text-gray-600">
                  <p>Latest Assessment Scores:</p>
                  <ul className="mt-1">
                    <li>Vata: {(latestDoshaScores as any).vata_score}</li>
                    <li>Pitta: {(latestDoshaScores as any).pitta_score}</li>
                    <li>Kapha: {(latestDoshaScores as any).kapha_score}</li>
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center">
              <p className="text-gray-600 mb-4">No assessment completed yet</p>
              <a 
                href="/assessment/questions" 
                className="inline-block bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Take Your First Assessment
              </a>
            </div>
          )}
        </div>
        
        {/* Diet Plans Card */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Diet Plans</h2>
          {dietPlans && dietPlans.length > 0 ? (
            <ul className="space-y-2">
              {dietPlans.slice(0, 3).map((plan: any) => (
                <li key={plan.plan_id} className="border-l-4 border-green-500 pl-4">
                  <p className="font-medium">
                    {new Date(plan.start_date).toLocaleDateString()} - {new Date(plan.end_date).toLocaleDateString()}
                  </p>
                  <p className="text-sm text-gray-600">
                    Created: {new Date(plan.created_at).toLocaleDateString()}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-500">No diet plans yet</p>
          )}
        </div>

        {/* Dosha Scores Card */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Latest Dosha Assessment</h2>
          {doshaScores && doshaScores.length > 0 ? (
            <div className="space-y-2">
              {(() => {
                const latest = doshaScores[0] as any
                return (
                  <div>
                    <p><strong>Vata:</strong> {latest.vata_score}</p>
                    <p><strong>Pitta:</strong> {latest.pitta_score}</p>
                    <p><strong>Kapha:</strong> {latest.kapha_score}</p>
                    <p className="text-sm text-gray-600">
                      Assessment taken on {new Date(latest.created_at).toLocaleDateString()}
                    </p>
                  </div>
                )
              })()}
            </div>
          ) : (
            <p className="text-gray-500">No dosha assessment yet</p>
          )}
        </div>

        {/* Health Logs Card */}
        <div className="bg-white p-6 rounded-lg shadow md:col-span-2 lg:col-span-3">
          <h2 className="text-xl font-semibold mb-4">Recent Health Logs</h2>
          {healthLogs && healthLogs.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {healthLogs.map((log: any) => (
                <div key={log.log_id} className="border-l-4 border-blue-500 pl-4">
                  <p className="font-medium">{new Date(log.log_date).toLocaleDateString()}</p>
                  {log.mood_rating && (
                    <p className="text-sm">Mood: {log.mood_rating}/10</p>
                  )}
                  {log.digestion_rating && (
                    <p className="text-sm">Digestion: {log.digestion_rating}/10</p>
                  )}
                  {log.notes && (
                    <p className="text-sm text-gray-600">{log.notes}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">No health logs yet</p>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8 bg-gray-50 p-6 rounded-lg">
        <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
        <div className="grid gap-4 md:grid-cols-4">
          <button className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">
            Create Diet Plan
          </button>
          <button className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600">
            Log Health Data
          </button>
          <button className="bg-purple-500 text-white px-4 py-2 rounded hover:bg-purple-600">
            Take Dosha Quiz
          </button>
          <button className="bg-orange-500 text-white px-4 py-2 rounded hover:bg-orange-600">
            Browse Foods
          </button>
        </div>
      </div>
    </div>
  )
}