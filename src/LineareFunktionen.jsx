import React from 'react'
import CoordinateGrid, { GRAPH_SIZE as SIZE, GRAPH_UNIT as UNIT, graphX as px, graphY as py } from './components/CoordinateGrid'
import AlgebraicInput from './AlgebraicInput'
import FractionExpression from './components/FractionExpression'
import { TickMark } from './components/AnswerControls'
import { LINEAR_TERM, parseLinearInput, isGridPoint, formatLinearTerm, formatLinearAnswer, validateLinearInput, snapLinearGridPoint } from './problems/linearFunctions'

function Line({ points, className }) {
  if (points.length !== 2) return null
  const [a, b] = points
  const dx = b.x - a.x, dy = b.y - a.y
  return <line className={className} x1={px(a.x - 100 * dx)} y1={py(a.y - 100 * dy)} x2={px(a.x + 100 * dx)} y2={py(a.y + 100 * dy)} />
}

export default function LineareFunktionen({ problem, value = '', onChange, onEnter, readOnly = false, showSolution = false, showTick = false, mistakeFeedback = null }) {
  const data = parseLinearInput(value)
  const determine = problem.type === LINEAR_TERM
  const locked = readOnly || Boolean(mistakeFeedback) || showTick
  const solution = showSolution || Boolean(mistakeFeedback)
  const points = (showSolution ? problem.solutionPoints : Array.isArray(data.points) ? data.points : []).filter(isGridPoint).slice(0, 2)
  const triangle = (Array.isArray(data.triangle) ? data.triangle : []).filter(isGridPoint).slice(0, 2)
  const update = patch => onChange?.(JSON.stringify({ ...data, ...patch }))
  const select = point => {
    if (locked) return
    const key = determine ? 'triangle' : 'points'
    const selected = determine ? triangle : points
    if (determine && selected.length === 2) { update({ triangle: [] }); return }
    const same = p => p.x === point.x && p.y === point.y
    update({ [key]: selected.some(same) ? selected.filter(p => !same(p)) : selected.length === 2 ? [point] : [...selected, point] })
  }
  const handleClick = event => {
    if (determine && triangle.length === 2) { select(); return }
    const svg = event.currentTarget
    const matrix = svg.getScreenCTM()
    if (!matrix) return
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    const point = snapLinearGridPoint((p.x - SIZE / 2) / UNIT, (SIZE / 2 - p.y) / UNIT)
    if (point) select(point)
  }
  return <div className={`linear-exercise${readOnly ? ' linear-exercise--review' : ''}`}>
    <div className="linear-intro">
    <h3>{determine ? 'Bestimme den Funktionsterm.' : 'Zeichne den Graphen.'}</h3>
    {!determine && <div className="linear-formula"><FractionExpression value={formatLinearTerm(problem)} /></div>}
    {!readOnly && <p className="linear-instruction">{determine ? 'Optional: Klicke zwei Kästchenkreuze auf der Geraden an, um ein Steigungsdreieck einzuzeichnen.' : 'Klicke zwei Punkte auf Kästchenkreuzen an. Durch die beiden Punkte wird die Gerade gezeichnet.'}</p>}
    </div>
    <div className="linear-diagram">
    <CoordinateGrid onClick={handleClick} interactive={!locked}
      ariaLabel={determine ? 'Koordinatensystem mit Funktionsgraph' : 'Koordinatensystem zum Zeichnen'}
      title={determine ? 'Lies Steigung und y-Achsenabschnitt am Graphen ab.' : `Zeichne ${formatLinearTerm(problem)}`}>
        {determine && <Line points={problem.solutionPoints} className="linear-function" />}
        {!determine && <Line points={points} className={showSolution ? 'linear-solution' : mistakeFeedback ? 'linear-wrong' : 'linear-function'} />}
        {!determine && solution && !showSolution && <Line points={problem.solutionPoints} className="linear-solution" />}
        {determine && triangle.length === 2 && <path className="linear-triangle" d={`M ${px(triangle[0].x)} ${py(triangle[0].y)} H ${px(triangle[1].x)} V ${py(triangle[1].y)} Z`} />}
      {(determine ? triangle : points).map((p, i) => <circle key={i} className={determine ? 'linear-triangle-point' : 'linear-point'} cx={px(p.x)} cy={py(p.y)} r="5" />)}
    </CoordinateGrid>
    {!locked && !determine && <button type="button" className="big secondary" onClick={() => update({ points: [] })}>Punkte löschen</button>}
    </div>
    <div className="linear-answer">
    {!determine && points.length === 2 && points[0].x === points[1].x && <p className="error" role="status">Wähle zwei Punkte mit verschiedenen x-Koordinaten.</p>}
    {determine && <div className="linear-term-entry">
      <span className="linear-formula" aria-hidden="true">f(x) =</span>
      <AlgebraicInput ariaLabel="Funktionsterm eingeben" value={(showSolution ? formatLinearTerm(problem) : data.term ?? (data.slope != null ? formatLinearAnswer(value, problem.type) : '')).replace(/^\s*(?:f\(x\)|y)\s*=\s*/i, '')} enableFractions autoExitFraction onChange={term => update({ term })} onEnter={() => onEnter?.()} readOnly={locked} crossedOut={Boolean(mistakeFeedback)} placeholder="Term eingeben …" className="app-input math-input" />
    </div>}
    {!locked && <button type="button" className="big" disabled={!validateLinearInput(value, problem).valid} onClick={() => onEnter?.()}>Antwort prüfen</button>}
    {mistakeFeedback && <div className="inline-feedback" role="status"><div className="inline-feedback__label">Richtige Lösung{!determine && ' (grün)'}</div><div className="inline-feedback__value"><FractionExpression value={formatLinearTerm(problem)} /></div></div>}
    <TickMark visible={showTick} />
    </div>
  </div>
}
