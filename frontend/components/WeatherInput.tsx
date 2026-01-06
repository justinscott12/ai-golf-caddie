'use client'

import { Wind, Thermometer } from 'lucide-react'

interface WeatherInputProps {
  weather: {
    windSpeed?: number
    windDirection?: string
    temperature?: number
  }
  onChange: (weather: any) => void
}

export function WeatherInput({ weather, onChange }: WeatherInputProps) {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Wind className="w-5 h-5 text-primary-400" />
        <h3 className="text-lg font-semibold">Weather Conditions</h3>
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Wind Speed (mph)
        </label>
        <input
          type="number"
          value={weather.windSpeed || ''}
          onChange={(e) => onChange({ ...weather, windSpeed: parseInt(e.target.value) || 0 })}
          className="input-field"
          placeholder="e.g., 15"
          min="0"
          max="50"
        />
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Wind Direction
        </label>
        <select
          value={weather.windDirection || ''}
          onChange={(e) => onChange({ ...weather, windDirection: e.target.value })}
          className="input-field"
        >
          <option value="">Select direction</option>
          {directions.map(dir => (
            <option key={dir} value={dir}>{dir}</option>
          ))}
        </select>
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Temperature (°F)
        </label>
        <input
          type="number"
          value={weather.temperature || ''}
          onChange={(e) => onChange({ ...weather, temperature: parseInt(e.target.value) || 0 })}
          className="input-field"
          placeholder="e.g., 72"
        />
      </div>
    </div>
  )
}

