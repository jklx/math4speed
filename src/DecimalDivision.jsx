import React from 'react'
import SchriftlicheDivision from './SchriftlicheDivision'
import { InlineSubmitButton, TickMark } from './components/AnswerControls'
import DecimalInput from './components/DecimalInput'

export default function DecimalDivision({ problem, value = '', onChange, onWorkChange, onEnter, showTick = false, mistakeFeedback = null, readOnly = false, showCorrect = false, initialState, correctionMode = false }) {
  const rounding = problem.roundingPlaces
  const blocked = readOnly || Boolean(mistakeFeedback) || showTick
  const instruction = rounding
    ? 'Entscheide anhand des Rests oder der nächsten Nachkommastelle, ob du auf- oder abrundest.'
    : 'Gib das Ergebnis mit der Periode in Klammern ein, z. B. 0,(09).'
  return <div className="question-centered decimal-division">
    <p className="mixed-number-prompt">Wandle den Bruch durch schriftliche Division in eine Dezimalzahl um.{rounding && <> <strong>Runde auf {rounding === 2 ? 'Hundertstel' : 'Tausendstel'}.</strong></>}</p>
    {correctionMode && <p className="mixed-number-hint" role="status"><strong>Die Lösung stimmt noch nicht. Du hast einen Korrekturversuch. Dafür wird ein Stern abgezogen; die Zeit läuft weiter.</strong></p>}
    <div className="expression decimal-division-fraction">
      <span className="fraction"><span>{problem.numerator}</span><span>{problem.denominator}</span></span>
      <span>{rounding ? '≈' : '='}</span>
      <DecimalInput label={rounding ? 'Gerundetes Ergebnis' : 'Ergebnis mit Periode'} value={showCorrect ? problem.correct : value} onChange={onChange} onEnter={onEnter} readOnly={blocked} autoFocus={false} />
      {!blocked && <InlineSubmitButton onClick={() => onEnter?.()} />}
    </div>
    <p className="mixed-number-hint">{instruction} Setze das Komma in der Rechnung mit der Kommataste hinter die passende Ergebnisziffer.</p>
    <SchriftlicheDivision
      dividend={problem.numerator} divisor={problem.denominator}
      correctDigits={problem.correctDigits} divisionSteps={problem.divisionSteps}
      quotientDecimalIndex={problem.quotientDecimalIndex}
      requiredQuotientDigits={problem.roundingPlaces ? problem.quotientDecimalIndex + problem.roundingPlaces : problem.correctDigits.length}
      onChange={onWorkChange} onEnter={onEnter} initialState={initialState}
      review={blocked} checkMode={Boolean(mistakeFeedback) || correctionMode} showCorrect={showCorrect}
    />
    {mistakeFeedback && <div className="inline-feedback decimal-division-feedback">
      <div className="inline-feedback__label">Richtige Lösung</div>
      <div>{problem.numerator}/{problem.denominator} {rounding ? '≈' : '='} {problem.correct}</div>
      {rounding && <p className="mixed-number-hint">Die {rounding + 1}. Nachkommastelle ist {problem.correctDigits.at(-1)}: {problem.correctDigits.at(-1) >= 5 ? 'aufrunden' : 'abrunden'}.</p>}
      <SchriftlicheDivision dividend={problem.numerator} divisor={problem.denominator} correctDigits={problem.correctDigits} divisionSteps={problem.divisionSteps} quotientDecimalIndex={problem.quotientDecimalIndex} review showCorrect />
    </div>}
    <TickMark visible={showTick} />
  </div>
}
