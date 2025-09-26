'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface ProfileCompletionFormProps {
  user: any // TODO: Replace with proper user type
}

export function ProfileCompletionForm({ user }: ProfileCompletionFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: user?.name || '',
    height_cm: user?.height_cm || '',
    weight_kg: user?.weight_kg || '',
    phone_number: user?.phone_number || ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      // Calculate BMI
      const height_m = parseFloat(formData.height_cm) / 100
      const weight = parseFloat(formData.weight_kg)
      const bmi = weight / (height_m * height_m)

      const response = await fetch(`/api/users/${user.user_id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          height_cm: parseInt(formData.height_cm),
          weight_kg: parseFloat(formData.weight_kg),
          phone_number: formData.phone_number,
          bmi: Math.round(bmi * 10) / 10 // Round to 1 decimal place
        }),
      })

      if (response.ok) {
        // Redirect to assessment or dashboard
        router.push('/dashboard')
      } else {
        throw new Error('Failed to update profile')
      }
    } catch (error) {
      console.error('Error updating profile:', error)
      // TODO: Show error message to user
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Personal Information</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Full Name *</Label>
            <Input
              id="name"
              type="text"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              required
              placeholder="Enter your full name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="height">Height (cm) *</Label>
            <Input
              id="height"
              type="number"
              value={formData.height_cm}
              onChange={(e) => handleInputChange('height_cm', e.target.value)}
              required
              placeholder="e.g., 170"
              min="100"
              max="250"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="weight">Weight (kg) *</Label>
            <Input
              id="weight"
              type="number"
              step="0.1"
              value={formData.weight_kg}
              onChange={(e) => handleInputChange('weight_kg', e.target.value)}
              required
              placeholder="e.g., 65.5"
              min="30"
              max="200"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number (Optional)</Label>
            <Input
              id="phone"
              type="tel"
              value={formData.phone_number}
              onChange={(e) => handleInputChange('phone_number', e.target.value)}
              placeholder="e.g., +1234567890"
            />
          </div>

          <Button 
            type="submit" 
            className="w-full" 
            disabled={isLoading || !formData.name || !formData.height_cm || !formData.weight_kg}
          >
            {isLoading ? 'Saving...' : 'Complete Profile'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}