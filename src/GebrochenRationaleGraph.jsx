import React, { useRef, useState } from 'react'
import CoordinateGrid, { GRAPH_SIZE, GRAPH_UNIT, graphX, graphY } from './components/CoordinateGrid'
import FractionExpression from './components/FractionExpression'
import { TickMark } from './components/AnswerControls'
import { parseLinearInput, formatCoordinate } from './problems/linearFunctions'
import { RATIONAL_POINTS_PER_SIDE, isRationalDrawingPoint, snapRationalDrawingPoint, formatRationalTerm, getRationalBranches, getRationalSolutionPoints, validateRationalInput } from './problems/rationalFunctions'

function Asymptotes({ vertical, horizontal, className = '', verticalWrong = false, horizontalWrong = false }) {
  const lines = <>
    {Number.isFinite(vertical) && <line className={verticalWrong ? 'rational-drawing-wrong' : undefined} x1={graphX(vertical)} y1={graphY(-5.5)} x2={graphX(vertical)} y2={graphY(5.5)} />}
    {Number.isFinite(horizontal) && <line className={horizontalWrong ? 'rational-drawing-wrong' : undefined} x1={graphX(-5.5)} y1={graphY(horizontal)} x2={graphX(5.5)} y2={graphY(horizontal)} />}
  </>
  return <>
    <g className="rational-asymptote-backdrop">{lines}</g>
    <g className={`rational-asymptotes ${className}`}>{lines}</g>
  </>
}

export default function GebrochenRationaleGraph({ problem, value = '', onChange, onEnter, readOnly = false, showSolution = false, showTick = false, mistakeFeedback = null, correctionMode = false, checkedValue = '' }) {
  const data = parseLinearInput(value)
  const dragRef = useRef(null)
  const suppressClickRef = useRef(false)
  const [draggingAxis, setDraggingAxis] = useState(null)
  const [preview, setPreview] = useState(null)
  const [editedErrors, setEditedErrors] = useState({ axes: [], points: [] })
  const locked = readOnly || showTick || Boolean(mistakeFeedback)
  const asymptotes = showSolution ? { vertical: -problem.b, horizontal: problem.c } : { ...(!readOnly ? { vertical: 0, horizontal: 0 } : {}), ...data.asymptotes }
  const points = showSolution ? getRationalSolutionPoints(problem) : (Array.isArray(data.points) ? data.points : []).filter(isRationalDrawingPoint)
  const leftCount = points.filter(p => p.x < asymptotes.vertical).length
  const rightCount = points.filter(p => p.x > asymptotes.vertical).length
  const revealSolution = Boolean(mistakeFeedback) && !mistakeFeedback.canRetry
  const checked = parseLinearInput(checkedValue)
  const pointKey = p => `${p.x},${p.y}`
  const pointIncorrect = p => p.x === -problem.b || Math.abs(p.y - (1 / (p.x + problem.b) + problem.c)) > 1e-9
  const pointWrong = p => pointIncorrect(p) && (revealSolution || (correctionMode && !editedErrors.points.includes(pointKey(p)) && checked.points?.some(old => old.x === p.x && old.y === p.y)))
  const axisWrong = axis => Math.abs(asymptotes[axis] - (axis === 'vertical' ? -problem.b : problem.c)) > 1e-9 &&
    (revealSolution || (correctionMode && !editedErrors.axes.includes(axis) && checked.asymptotes?.[axis] === asymptotes[axis]))
  const showCurve = showSolution || showTick || (readOnly && problem.isCorrect) || revealSolution
  const update = patch => onChange?.(JSON.stringify({ ...data, asymptotes, ...patch }))
  const eventPoint = event => {
    const matrix = event.currentTarget.getScreenCTM()
    if (!matrix) return null
    const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    return snapRationalDrawingPoint((local.x - GRAPH_SIZE / 2) / GRAPH_UNIT, (GRAPH_SIZE / 2 - local.y) / GRAPH_UNIT)
  }
  const previewPoint = event => {
    if (locked || dragRef.current || event.target.closest('.rational-asymptote-handle')) { setPreview(null); return }
    const point = eventPoint(event)
    setPreview(point && point.x !== asymptotes.vertical && !points.some(p => p.x === point.x && p.y === point.y) ? point : null)
  }
  const handleClick = event => {
    if (locked) return
    if (suppressClickRef.current) { suppressClickRef.current = false; return }
    if (event.target.closest('.rational-asymptote-handle')) return
    const point = eventPoint(event)
    if (!point) return
    setPreview(null)
    const existing = points.find(p => p.x === point.x && p.y === point.y)
    if (existing) { if (correctionMode) setEditedErrors(previous => ({ ...previous, points: [...previous.points, pointKey(existing)] })); update({ points: points.filter(p => p !== existing) }); return }
    if (point.x === asymptotes.vertical) return
    update({ points: [...points, point] })
  }
  const beginDrag = (event, axis) => {
    if (locked || dragRef.current || (event.pointerType === 'mouse' && event.button !== 0)) return
    const svg = event.currentTarget.ownerSVGElement
    const matrix = svg?.getScreenCTM()
    if (!matrix) return
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    suppressClickRef.current = false
    setPreview(null)
    dragRef.current = { axis, pointerId: event.pointerId, initial: asymptotes[axis], start: axis === 'vertical' ? point.x : point.y }
    svg.setPointerCapture(event.pointerId)
    setDraggingAxis(axis)
    event.preventDefault()
    event.stopPropagation()
  }
  const moveDrag = event => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId || locked) return
    const matrix = event.currentTarget.getScreenCTM()
    if (!matrix) return
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    const delta = drag.axis === 'vertical' ? (point.x - drag.start) / GRAPH_UNIT : (drag.start - point.y) / GRAPH_UNIT
    if (Math.abs(delta * GRAPH_UNIT) > 3) suppressClickRef.current = true
    const position = Math.max(-5, Math.min(5, Math.round((drag.initial + delta) * 2) / 2))
    if (position !== asymptotes[drag.axis]) {
      if (correctionMode) setEditedErrors(previous => ({ ...previous, axes: [...previous.axes, drag.axis] }))
      update({ asymptotes: { ...asymptotes, [drag.axis]: position } })
    }
    event.preventDefault()
  }
  const endDrag = event => {
    if (!dragRef.current || dragRef.current.pointerId !== event.pointerId) return
    if (event.type === 'pointerup') moveDrag(event)
    dragRef.current = null
    setDraggingAxis(null)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }
  return <div className={`linear-exercise${readOnly ? ' linear-exercise--review' : ''}`}>
    <div className="linear-intro">
      <h3>Zeichne den Graphen.</h3>
      <div className="linear-formula"><FractionExpression value={formatRationalTerm(problem)} /></div>
      {!locked && <p className="linear-instruction">Verschiebe die Asymptoten und setze mindestens vier Punkte auf jeder Seite.</p>}
    </div>
    <div className="linear-diagram">
      <CoordinateGrid onClick={handleClick} interactive={!locked} title="Verschiebe die Asymptoten und zeichne die Punkte des Hyperbelgraphen ein."
        className={!locked ? 'rational-grid--asymptotes' : ''}
        overlay={<>{!locked && ['vertical', 'horizontal'].map(axis => {
          const vertical = axis === 'vertical'
          const x = graphX(vertical ? asymptotes.vertical : 5.8), y = graphY(vertical ? 5.8 : asymptotes.horizontal)
          return <g key={axis} className={`rational-asymptote-drag${draggingAxis === axis ? ' rational-asymptote-drag--active' : ''}${axisWrong(axis) ? ' rational-asymptote-drag--wrong' : ''}`} data-axis={axis}>
            <g className="rational-asymptote-handle" transform={`translate(${x} ${y})`} onPointerDown={event => beginDrag(event, axis)} aria-label={vertical ? 'Senkrechte Asymptote verschieben' : 'Waagerechte Asymptote verschieben'}>
              <circle r="9" />
              <path transform={vertical ? undefined : 'rotate(90)'} d="M -5 0 H 5 M -2 -3 L -5 0 L -2 3 M 2 -3 L 5 0 L 2 3" />
            </g>
          </g>
        })}
        {!locked && preview && <circle className="linear-point rational-point-preview" cx={graphX(preview.x)} cy={graphY(preview.y)} r="5" />}
        {points.map((point, index) => <circle key={index} className={`linear-point${pointWrong(point) ? ' rational-drawing-wrong' : showSolution ? ' rational-drawing-solution' : ''}`} cx={graphX(point.x)} cy={graphY(point.y)} r="5" />)}
        {revealSolution && getRationalSolutionPoints(problem).map((point, index) => <circle key={`solution-${index}`} className="linear-point rational-drawing-solution" cx={graphX(point.x)} cy={graphY(point.y)} r="5" />)}
        </>}
        onPointerDown={event => { suppressClickRef.current = false; previewPoint(event) }} onPointerMove={event => { if (dragRef.current) moveDrag(event); else previewPoint(event) }}
        onPointerUp={endDrag} onPointerCancel={event => { endDrag(event); setPreview(null) }} onPointerLeave={() => setPreview(null)}>
        <Asymptotes {...asymptotes} verticalWrong={axisWrong('vertical')} horizontalWrong={axisWrong('horizontal')} className={showSolution ? 'rational-drawing-solution' : 'rational-drawing-asymptotes'} />
        {revealSolution && <Asymptotes vertical={-problem.b} horizontal={problem.c} className="rational-drawing-solution" />}
        {showCurve && getRationalBranches(problem).map((branch, index) => <path key={index} className={`rational-branch ${revealSolution || showSolution ? 'linear-solution' : 'linear-function'}`} fill="none" d={branch.map((p, i) => `${i ? 'L' : 'M'}${graphX(p.x)} ${graphY(p.y)}`).join(' ')} />)}

      </CoordinateGrid>
    </div>
    <div className="linear-answer">
      {(mistakeFeedback?.canRetry || (correctionMode && !revealSolution && !showTick)) && <p className="schriftlich-correction-hint" role="status">Noch nicht ganz richtig. Du kannst deine Zeichnung einmal verbessern.</p>}
      {!locked && <>
        <p className="rational-drawing-progress" aria-live="polite">Links: {leftCount} · Rechts: {rightCount} (je mindestens {RATIONAL_POINTS_PER_SIDE})</p>
        <button type="button" className="big" disabled={!validateRationalInput(value, problem).valid} onClick={() => onEnter?.()}>Antwort prüfen</button>
      </>}
      {revealSolution && <div className="inline-feedback" role="status"><div className="inline-feedback__label">Richtige Lösung (grün)</div><div>Asymptoten: x = {formatCoordinate(-problem.b)}, y = {formatCoordinate(problem.c)}</div></div>}
      <TickMark visible={showTick} />
    </div>
  </div>
}
