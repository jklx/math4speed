import React from 'react'
import { InlineSubmitButton, TickMark } from './components/AnswerControls'
import DecimalInput from './components/DecimalInput'

const SYMBOLS = { add: '+', subtract: '−', multiply: '·', divide: ':' }
const display = value => String(Number(value.toFixed(3))).replace('.', ',')

export default function DecimalCalculation({ problem, value = '', onChange, onEnter, showTick = false, mistakeFeedback = null, readOnly = false }) {
  return <div className="question-centered">
    <p className="mixed-number-prompt">Berechne das Ergebnis. Achte auf die Kommas.</p>
    <div className="einmaleins-row decimal-answer-row">
      <div className="expression">{display(problem.a)} {SYMBOLS[problem.operation]} {display(problem.b)} =</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <DecimalInput value={value} onChange={onChange} onEnter={onEnter} label="Ergebnis" disabled={Boolean(mistakeFeedback)} readOnly={readOnly} />
        {!readOnly && !mistakeFeedback && <InlineSubmitButton onClick={() => onEnter?.()} />}
      </div>
    </div>
    {mistakeFeedback?.correctAnswerDisplay && <div className="inline-feedback">
      <div className="inline-feedback__label">Richtige Lösung</div>
      <div className="inline-feedback__value">{mistakeFeedback.correctAnswerDisplay}</div>
    </div>}
    <TickMark visible={showTick} />
  </div>
}
