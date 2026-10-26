import React from 'react'
import GebrochenRationaleGraph from './GebrochenRationaleGraph'
import AlgebraicInput from './AlgebraicInput'
import CoordinateGrid, { graphX, graphY } from './components/CoordinateGrid'
import FractionExpression from './components/FractionExpression'
import { TickMark } from './components/AnswerControls'
import { parseLinearInput } from './problems/linearFunctions'
import { RATIONAL_DRAW, formatRationalTerm, getRationalBranches, validateRationalInput } from './problems/rationalFunctions'

export default function GebrochenRationaleFunktionen({ problem, value = '', onChange, onEnter, readOnly = false, showSolution = false, showTick = false, mistakeFeedback = null, correctionMode = false, checkedValue = '' }) {
  if (problem.variant === RATIONAL_DRAW) return <GebrochenRationaleGraph {...{ problem, value, onChange, onEnter, readOnly, showSolution, showTick, mistakeFeedback, correctionMode, checkedValue }} />
  const data = parseLinearInput(value)
  const locked = readOnly || Boolean(mistakeFeedback) || showTick
  const term = showSolution ? formatRationalTerm(problem) : data.term ?? ''
  return <div className={`linear-exercise${readOnly ? ' linear-exercise--review' : ''}`}>
    <div className="linear-intro"><h3>Bestimme den Funktionsterm.</h3></div>
    <div className="linear-diagram">
      <CoordinateGrid title="Gebrochen-rationale Funktion: Bestimme den Funktionsterm am Graphen.">
        <g className="rational-asymptotes" aria-hidden="true">
          <line x1={graphX(-problem.b)} y1={graphY(-5.5)} x2={graphX(-problem.b)} y2={graphY(5.5)} />
          <line x1={graphX(-5.5)} y1={graphY(problem.c)} x2={graphX(5.5)} y2={graphY(problem.c)} />
        </g>
        {getRationalBranches(problem).map((points, index) => <path key={index} className="linear-function rational-branch" fill="none" d={points.map((p, i) => `${i ? 'L' : 'M'}${graphX(p.x)} ${graphY(p.y)}`).join(' ')} />)}
      </CoordinateGrid>
    </div>
    <div className="linear-answer">
      <div className="linear-term-entry"><span className="linear-formula" aria-hidden="true">f(x) =</span>
        <AlgebraicInput ariaLabel="Funktionsterm eingeben" value={term.replace(/^\s*(?:f\(x\)|y)\s*=\s*/i, '')} enableFractions
          onChange={term => onChange?.(JSON.stringify({ term }))} onEnter={() => onEnter?.()} readOnly={locked} crossedOut={Boolean(mistakeFeedback)} placeholder="Term eingeben …" className="app-input math-input" />
      </div>
      {!locked && <button type="button" className="big" disabled={!validateRationalInput(value, problem).valid} onClick={() => onEnter?.()}>Antwort prüfen</button>}
      {mistakeFeedback && <div className="inline-feedback" role="status"><div className="inline-feedback__label">Richtige Lösung</div><div className="inline-feedback__value"><FractionExpression value={formatRationalTerm(problem)} /></div></div>}
      <TickMark visible={showTick} />
    </div>
  </div>
}
