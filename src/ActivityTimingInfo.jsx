import React from 'react'
import { getCategoryDuration, isTimeRatedCategory } from './utils/categories'

export function formatTaskAllowance(seconds) {
  return `${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(seconds)} Sek.`
}

export default function ActivityTimingInfo({ category, durationSeconds = getCategoryDuration(category), targetCount = null }) {
  if (isTimeRatedCategory(category) || !Number.isFinite(durationSeconds) || durationSeconds <= 0) return null
  const minutes = Math.floor(durationSeconds / 60)
  const seconds = durationSeconds % 60
  const duration = minutes > 0 ? `${minutes} Min.${seconds ? ` ${seconds} Sek.` : ''}` : `${seconds} Sek.`
  return <div className="activity-timing-info" role="status">
    <span>Zeitbegrenzung <strong>{duration}</strong></span>
    {Number.isFinite(targetCount) && targetCount > 0 && <span>Für {targetCount} richtige Antworten: <strong>Ø {formatTaskAllowance(durationSeconds / targetCount)} pro Aufgabe</strong></span>}
  </div>
}
