import { RATIONAL_CATEGORY, RATIONAL_DRAW, formatRationalAnswer } from './problems/rationalFunctions'
import { isLinearProblem, formatLinearAnswer } from './problems/linearFunctions'
import NegativeExpression from './components/NegativeExpression'
import React from 'react'
import FractionExpression from './components/FractionExpression'
import { getOperator } from './utils/getOperator'
import { formatFactors } from './utils/formatFactors'
import { formatDecimal } from './utils/formatNumber'
import FormattedFractionText from './components/FormattedFractionText'
import FormattedRootText from './components/FormattedRootText'
import RootExpression from './components/RootExpression'

/**
 * ReviewList displays a list of answers (correct or incorrect).
 * 
 * Props:
 * - answers: array of answer objects
 * - isCorrect: boolean - true for correct answers, false for incorrect
 * - onSelectSchriftlich?: function(answerId) - called when a schriftlich item is clicked, with its global answer id
 */
export default function ReviewList({ answers, isCorrect, onSelectSchriftlich, onSelectAnswer }) {
  const filtered = answers.filter(a => a.isCorrect === isCorrect)
  const className = isCorrect ? 'ok' : 'bad'
  const formatGermanDecimalString = (value) => {
    if (value == null) return '—'
    const n = Number(value)
    if (isFinite(n)) {
      return formatDecimal(n, { maximumFractionDigits: 4 })
    }
    const s = String(value).trim()
    if (!s.length) return '—'
    return s.replace(/\./g, ',').replace(/-/g, '−')
  }
  const normalizeNumberString = (val) => {
    if (val == null) return '—'
    const s = String(val).trim()
    if (!s.length) return '—'
    // Normalize any zero-padded numeric strings like 0000 -> 0
    const n = parseInt(s, 10)
    if (isNaN(n)) return s.replace(/-/g, '−')
    return String(n).replace(/-/g, '−')
  }
  
  return (
    <ul className={`review-list ${className}`}>
      {filtered.map((q) => {
        const handleClick = () => {
          if (onSelectAnswer) { onSelectAnswer(q); return }
          if (q.type === 'schriftlich' && onSelectSchriftlich) {
            onSelectSchriftlich(q.id)
          }
        }

        const selectionProps = onSelectAnswer || (q.type === 'schriftlich' && onSelectSchriftlich) ? {
          role: 'button', tabIndex: 0, onClick: handleClick,
          onKeyDown: event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); handleClick() } },
          title: 'Aufgabe in der Schülerdarstellung ansehen',
          className: q.assisted ? 'review-item--assisted' : undefined
        } : { className: q.assisted ? 'review-item--assisted' : undefined }
        const renderCorrection = (correctValue) => {
          if (isCorrect) return null
          return <span style={{ color: 'var(--ok)', marginLeft: '10px', fontWeight: 'bold' }}>{correctValue}</span>
        }

        if (q.type === RATIONAL_CATEGORY) return <li key={q.id} {...selectionProps}>{q.variant === RATIONAL_DRAW ? <>Graph zeichnen: <FractionExpression value={q.correct} /> · </> : 'Funktionsterm bestimmen: '}<FractionExpression value={formatRationalAnswer(q.user)} />{renderCorrection(<FractionExpression value={q.correct} />)}</li>
        if (isLinearProblem(q)) return <li key={q.id} {...selectionProps}>{q.type.endsWith('-term') ? 'Funktionsterm bestimmen' : <FractionExpression value={q.correct} />}: <FractionExpression value={formatLinearAnswer(q.user, q.type)} />{renderCorrection(<FractionExpression value={q.correct} />)}</li>
        if (q.type === 'hauptnenner') return <li key={q.id} {...selectionProps}>Hauptnenner von {[q.a, q.b, ...(q.c ? [q.c] : [])].join(' und ')}: {q.user || '—'}{renderCorrection(q.correct)}</li>
        if (q.type === 'anteile-bruchteile') {
          const answerUnit = q.answerUnit || q.unit
          return <li key={q.id} {...selectionProps}><FormattedFractionText>{q.expression}</FormattedFractionText>: {q.user ?? '—'}{q.variant !== 'anteil' && q.user != null ? ` ${answerUnit}` : ''}{renderCorrection(`${q.correct}${q.variant === 'anteil' ? '' : ` ${answerUnit}`}`)}</li>
        }
        if (q.type === 'primfaktorisierung') {
          const displayValue = isCorrect ? formatFactors(q.correct) : formatFactors(q.user)
          return (
            <li key={q.id} {...selectionProps} onClick={handleClick}>
              Primfaktoren von {q.number} = {displayValue}
              {renderCorrection(formatFactors(q.correct))}
            </li>
          )
        }
        if (q.type === 'negative') {
          const displayValue = isCorrect ? q.correct : (isNaN(q.user) ? '—' : normalizeNumberString(q.user))
          return (
            <li key={q.id} {...selectionProps} onClick={handleClick} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <math display="inline">
                <mrow>
                  <NegativeExpression a={q.a} b={q.b} operator={q.operator} explicitPlus={q.explicitPlus} />
                  <mo style={{ margin: '0 0.2em' }}>=</mo>
                  <mn>{displayValue}</mn>
                </mrow>
              </math>
              {renderCorrection(q.correct)}
            </li>
          )
        }
        if (q.type === 'wurzeln') return <li key={q.id} {...selectionProps}><RootExpression nodes={q.nodes ?? q.expression} />{q.variable ? ` (${q.variableDomain ?? 'x > 0'})` : ''} = <FormattedRootText>{isCorrect ? q.correct : q.user || '—'}</FormattedRootText>{renderCorrection(<FormattedRootText>{q.correct}</FormattedRootText>)}</li>
        if (q.type === 'binomische') {
          const displayValue = isCorrect ? formatGermanDecimalString(q.correct) : formatGermanDecimalString(q.user)
          return (
            <li key={q.id} {...selectionProps} onClick={handleClick}>
              {q.expression} = {displayValue}
              {renderCorrection(formatGermanDecimalString(q.correct))}
            </li>
          )
        }
        if (q.type === 'prozent-gleichung') {
          const displayResult = isCorrect ? String(q.correct) : (isNaN(q.user) ? '—' : String(q.user))
          const shortText = q.text.length > 55 ? q.text.slice(0, 55) + '…' : q.text
          return (
            <li key={q.id} {...selectionProps} style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
              <span style={{ fontSize: '0.8em', color: 'var(--text-secondary, #888)', lineHeight: 1.3 }}>{shortText}</span>
              <span>x = {displayResult}{q.unit ? ' ' + q.unit : ''}{renderCorrection(`x = ${q.correct}${q.unit ? ' ' + q.unit : ''}`)}</span>
            </li>
          )
        }
        if (q.type === 'gemischte-zahlen') {
          const displayValue = isCorrect ? q.correct : (q.user || '—')
          return (
            <li key={q.id} {...selectionProps} onClick={handleClick}>
              {q.direction === 'mixed-to-improper'
                ? `${q.whole} ${q.numerator}/${q.denominator} = ${displayValue}`
                : `${q.improperNumerator}/${q.denominator} = ${displayValue}`}
              {renderCorrection(q.correct)}
            </li>
          )
        }
        if (q.type === 'dezimalbrueche') {
          const displayValue = isCorrect ? q.correct : (q.user || '—')
          return (
            <li key={q.id} {...selectionProps} onClick={handleClick}>
              {q.direction === 'decimal-to-fraction'
                ? `${q.decimalDisplay} = ${displayValue}`
                : `${q.numerator}/${q.denominator} ${q.roundingPlaces ? '≈' : '='} ${displayValue}`}
              {renderCorrection(q.correct)}
            </li>
          )
        }
        if (q.type === 'dezimalrechnen') {
          const correct = formatGermanDecimalString(String(q.correct))
          const answer = isCorrect ? correct : (q.user === '' || q.user == null ? '—' : formatGermanDecimalString(String(q.user)))
          return <li key={q.id} {...selectionProps} onClick={handleClick}>
            {q.expression} = {answer}{renderCorrection(correct)}
          </li>
        }
        const op = getOperator(q)
        const displayOperator = op === '-' ? '−' : op
        // For schriftlich, normalize padded zero strings to a compact number
        if (q.type === 'schriftlich') {
          const shown = normalizeNumberString(q.user)
          const displayValue = isCorrect ? q.correct : shown
          return (
            <li key={q.id} {...selectionProps} onClick={handleClick}>
              {q.a} {displayOperator} {q.b} = {displayValue}
              {renderCorrection(q.correct)}
            </li>
          )
        }
        // Default numeric display for Einmaleins
        const displayValue = isCorrect ? q.correct : (isNaN(q.user) ? '—' : normalizeNumberString(q.user))
        return (
          <li key={q.id} {...selectionProps} onClick={handleClick}>
            {q.a} {displayOperator} {q.b} = {displayValue}
            {renderCorrection(q.correct)}
          </li>
        )
      })}
    </ul>
  )
}
