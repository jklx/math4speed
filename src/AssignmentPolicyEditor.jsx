import React from 'react'
import ActivityTimingInfo, { formatTaskAllowance } from './ActivityTimingInfo'
import { getCategoryDuration, getCategoryRatingThresholds, isTimeRatedCategory } from './utils/categories'

export default function AssignmentPolicyEditor({ category, value = {}, onChange }) {
  const timeRated = isTimeRatedCategory(category)
  const goal = value.goal
  const thresholds = value.ratingThresholds || getCategoryRatingThresholds(category)
  return <section className="assignment-policy-editor">
    <h3>Übungsziel und Bewertung</h3>
    <label>Optionales Ziel<select value={goal?.type || 'none'} onChange={event => onChange({ ...value, goal: event.target.value === 'none' ? null : event.target.value === 'either' ? { type: 'either', attempts: goal?.type === 'attempts' ? goal.value : 3, rating: goal?.type === 'rating' ? goal.value : 3 } : { type: event.target.value, value: goal?.type === 'either' ? goal[event.target.value] : 3 } })}>
      <option value="none">Kein Ziel</option><option value="attempts">Mindestens X Versuche</option><option value="rating">Mindestens X von 5 Sternen</option>
      <option value="either">Versuche oder Sterne – eine Bedingung genügt</option>
    </select></label>
    {goal?.type === 'either' ? <>
      <label>Mindestens so viele abgeschlossene Versuche<input className="app-input" type="number" min="1" max="1000" step="1" required value={goal.attempts} onChange={event => onChange({ ...value, goal: { ...goal, attempts: event.target.value === '' ? '' : Number(event.target.value) } })} /></label>
      <strong>ODER</strong>
      <label>Mindestens so viele Sterne in einem Versuch<input className="app-input" type="number" min="1" max="5" step="1" required value={goal.rating} onChange={event => onChange({ ...value, goal: { ...goal, rating: event.target.value === '' ? '' : Number(event.target.value) } })} /></label>
    </> : goal && <label>{goal.type === 'attempts' ? 'Abgeschlossene Versuche' : 'Sterne in mindestens einem Versuch'}<input className="app-input" type="number" min="1" max={goal.type === 'rating' ? 5 : 1000} step="1" required value={goal.value} onChange={event => onChange({ ...value, goal: { ...goal, value: event.target.value === '' ? '' : Number(event.target.value) } })} /></label>}
    <h4>Bewertungsgrenzen</h4>
    <ActivityTimingInfo category={category} />
    <div className="assignment-rating-inputs">
      {thresholds.map((threshold, index) => {
        const stars = timeRated ? 5 - index : index + 2
        return <label key={index} className="assignment-rating-field">
          <span className="assignment-rating-stars" role="img" aria-label={`${stars} von 5 Sternen`}><span aria-hidden="true">{'★'.repeat(stars)}<span className="assignment-rating-stars-empty">{'☆'.repeat(5 - stars)}</span></span></span>
          <span className="assignment-rating-unit">{timeRated ? 'bis · Sekunden' : 'ab · richtige Antworten'}</span>
          <input className="app-input" aria-label={`${stars} Sterne ${timeRated ? 'bis Sekunden' : 'ab richtigen Antworten'}`} type="number" min={index === 0 ? 1 : Number(thresholds[index - 1]) + 1} max={index === thresholds.length - 1 ? 10000 : Number(thresholds[index + 1]) - 1} step="1" required value={threshold} onChange={event => onChange({ ...value, ratingThresholds: thresholds.map((current, position) => position === index ? (event.target.value === '' ? '' : Number(event.target.value)) : current) })} />
          {!timeRated && Number.isFinite(threshold) && threshold > 0 && <span className="assignment-rating-allowance">Ø {formatTaskAllowance(getCategoryDuration(category) / threshold)} pro Aufgabe</span>}
        </label>
      })}
    </div>
    {timeRated && <p className="management-stat">Eine Korrektur zieht einen Stern ab; eine ungelöste Aufgabe erhält 0 Sterne.</p>}
    <button type="button" className="management-link-button" onClick={() => onChange({ ...value, ratingThresholds: null })}>Standardwerte wiederherstellen</button>
  </section>
}
