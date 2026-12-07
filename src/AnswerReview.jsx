import React from 'react'
import Hauptnenner from './Hauptnenner'
import Einmaleins from './Einmaleins'
import Negative from './Negative'
import Binomische from './Binomische'
import LineareFunktionen from './LineareFunktionen'
import GebrochenRationaleFunktionen from './GebrochenRationaleFunktionen'
import Wurzeln from './Wurzeln'
import WurzelnSolution from './components/WurzelnSolution'
import Primfaktorisierung from './Primfaktorisierung'
import GemischteZahlen from './GemischteZahlen'
import Dezimalbrueche from './Dezimalbrueche'
import DecimalCalculation from './DecimalCalculation'
import DecimalDivision from './DecimalDivision'
import ProzentGleichung from './ProzentGleichung'
import Schriftlich from './Schriftlich'
import SchriftlicheDivision from './SchriftlicheDivision'
import AnteileBruchteile from './AnteileBruchteile'
import { getSingleTaskRating } from './utils/singleTaskRating'

const displayValue = value => value == null || value === '' ? '' : String(value).replace(/(\d)\.(?=\d)/g, '$1,').replace(/-/g, '−')

// Reuse the actual pupil components, with editing and autofocus disabled.
function ReviewedProblem({ answer, solution }) {
  const value = displayValue(solution ? answer.correct : answer.equationSnapshot?.resultValue ?? (answer.user === '(Gleichung falsch)' ? '' : answer.user))
  const props = { value, readOnly: true }
  switch (answer.type) {
    case 'hauptnenner': return <Hauptnenner problem={answer} readOnly value={JSON.stringify(solution ? { first: answer.factorsA.join(' '), second: answer.factorsB.join(' '), ...(answer.c ? { third: answer.factorsC.join(' ') } : {}), lcm: answer.lcmFactors.join(' '), result: String(answer.correct) } : answer.hauptnennerSnapshot ?? { result: String(answer.user ?? '') })} />
    case 'multiplication': return <Einmaleins {...props} a={answer.a} b={answer.b} />
    case 'negative': return <Negative {...props} a={answer.a} b={answer.b} operator={answer.operator} explicitPlus={answer.explicitPlus} />
    case 'wurzeln': return <><Wurzeln {...props} problem={answer} />{solution && !answer.isCorrect && <WurzelnSolution problem={answer} />}</>
    case 'gebrochen-rationale-funktionen': return <GebrochenRationaleFunktionen problem={answer} value={answer.user ?? ''} readOnly showSolution={solution} />
    case 'lineare-funktionen-term':
    case 'lineare-funktionen-graph': return <LineareFunktionen problem={answer} value={answer.user ?? ''} readOnly showSolution={solution} />
    case 'binomische': return <Binomische {...props} expression={answer.expression} />
    case 'primfaktorisierung': return <Primfaktorisierung {...props} number={answer.number} />
    case 'gemischte-zahlen': return <GemischteZahlen {...props} problem={answer} />
    case 'dezimalbrueche': return answer.variant === 'written-division'
      ? <DecimalDivision {...props} problem={answer} initialState={answer.schriftlichSnapshot} showCorrect={solution} />
      : <Dezimalbrueche {...props} problem={answer} />
    case 'dezimalrechnen': return <DecimalCalculation {...props} problem={answer} />
    case 'anteile-bruchteile': return <AnteileBruchteile {...props} problem={answer} />
    case 'prozent-gleichung': return <>
      <ProzentGleichung problem={answer} readOnly reviewValue={value} reviewEquation={solution ? answer.exampleEquation : answer.equationSnapshot?.equationValue} />
      {!solution && !answer.equationSnapshot && <p className="review-note">Der eingegebene Rechenansatz wurde nicht gespeichert.</p>}
    </>
    case 'schriftlich': {
      const shared = { review: true, showCorrect: solution, initialState: answer.schriftlichSnapshot }
      // Never invent intermediate calculations when only the final answer was stored.
      if (!solution && !answer.schriftlichSnapshot) return <>
        <div className="review-final-answer">Gespeichertes Ergebnis: <strong>{value || 'Keine Eingabe'}</strong></div>
        <p className="review-note">Zu dieser Antwort wurden keine Zwischenschritte gespeichert.</p>
      </>
      return answer.operation === 'divide'
        ? <SchriftlicheDivision {...shared} dividend={answer.a} divisor={answer.b} correctDigits={answer.correctDigits} divisionSteps={answer.divisionSteps} />
        : <Schriftlich {...shared} aDigits={answer.aDigits} bDigits={answer.bDigits} summandsDigits={answer.summandsDigits} correctDigits={answer.correctDigits} partialProducts={answer.partialProducts} operation={answer.operation} />
    }
    default: return <p>{answer.expression || answer.text || 'Aufgabe'} = {value || 'Keine Eingabe'}</p>
  }
}

export default function AnswerReview({ answer, inputLabel = 'Eingabe', showSolution = true, ratingThresholds = null }) {
  const taskRating = (answer.variant === 'written-division' || answer.type === 'schriftlich') && Number.isFinite(answer.elapsedSeconds)
    ? getSingleTaskRating({ answers: [answer] }, ratingThresholds) : null
  return <div className={`answer-review-grid${!showSolution || answer.type === 'schriftlich' || answer.variant === 'written-division' ? ' answer-review-grid--written' : ''}`}>
    <section className={`answer-review-panel ${answer.assisted ? 'answer-review-panel--assisted' : answer.isCorrect ? 'answer-review-panel--correct' : 'answer-review-panel--wrong'}`}>
      <h3>{inputLabel}</h3>
      {taskRating && <p className="answer-review-verdict">{Math.floor(answer.elapsedSeconds / 60)}:{String(answer.elapsedSeconds % 60).padStart(2, '0')} Min. · {taskRating.stars} von 5 Sternen{taskRating.correctionUsed ? ' · ein Stern Abzug für die Korrektur' : ''}</p>}
      <p className="answer-review-verdict">{answer.assisted ? (taskRating ? 'Nach einmaliger Korrektur gelöst' : answer.type === 'hauptnenner' || answer.type === 'schriftlich' ? 'Teilweise gelöst – nach Verbesserung' : 'Mit Hilfe gelöst') : answer.isCorrect ? '✓ Richtig gelöst' : '✗ Falsch gelöst'}</p>
      <div className="question answer-review-question"><ReviewedProblem answer={answer} solution={false} /></div>
    </section>
    {showSolution && <section className="answer-review-panel">
      <h3>Richtige Lösung</h3><p className="answer-review-verdict" aria-hidden="true">Zum Vergleich</p>
      <div className="question answer-review-question"><ReviewedProblem answer={answer} solution /></div>
    </section>}
  </div>
}
