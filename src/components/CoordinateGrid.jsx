import React, { useId } from 'react'
import { GRID_LIMIT, formatCoordinate } from '../problems/linearFunctions'

export const GRAPH_SIZE = 500, GRAPH_UNIT = 44
const SIZE = GRAPH_SIZE, UNIT = GRAPH_UNIT, PAD = 30
const CELL = UNIT / 2
const GRID_TOP = PAD - CELL, GRID_LEFT = PAD - CELL
const GRID_RIGHT = SIZE - PAD + CELL, GRID_BOTTOM = SIZE - PAD + CELL
const GRID_SPAN = GRID_RIGHT - GRID_LEFT
export const graphX = x => SIZE / 2 + x * UNIT
export const graphY = y => SIZE / 2 - y * UNIT
const px = graphX, py = graphY

export default function CoordinateGrid({ children, onClick, interactive = false, ariaLabel = 'Koordinatensystem mit Funktionsgraph', title = 'Funktionsgraph', className = '', overlay, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onPointerLeave }) {
  const id = useId()
  const ticks = Array.from({ length: 23 }, (_, i) => i / 2 - GRID_LIMIT - 0.5)
  return (
    <svg className={`linear-grid${interactive ? ' linear-grid--interactive' : ''} ${className}`} viewBox={`${-CELL} ${-CELL} ${SIZE + 2 * CELL} ${SIZE + 2 * CELL}`} onClick={onClick}
      role={interactive ? 'group' : 'img'} aria-label={ariaLabel}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel} onPointerLeave={onPointerLeave}
      >
      <title>{title}</title>
      <defs><clipPath id={`${id}-clip`}><rect x={GRID_LEFT} y={GRID_TOP} width={GRID_SPAN} height={GRID_SPAN} /></clipPath></defs>
      <rect x={GRID_LEFT} y={GRID_TOP} width={GRID_SPAN} height={GRID_SPAN} fill="white" />
      {ticks.map(t => <g key={t} className={Number.isInteger(t) ? 'linear-grid-major' : 'linear-grid-minor'}>
        <line x1={px(t)} y1={GRID_TOP} x2={px(t)} y2={GRID_BOTTOM} />
        <line x1={GRID_LEFT} y1={py(t)} x2={GRID_RIGHT} y2={py(t)} />
      </g>)}
      <g className="linear-axes">
        <path d={`M ${GRID_LEFT} ${SIZE / 2} H ${GRID_RIGHT - 9} M ${SIZE / 2} ${GRID_BOTTOM} V ${GRID_TOP + 9}`} />
        <path className="linear-axis-arrow" d={`M ${GRID_RIGHT} ${SIZE / 2} l -10 -4 v 8 Z M ${SIZE / 2} ${GRID_TOP} l -4 10 h 8 Z`} />
      </g>
      <g className="linear-axis-ticks">
        {ticks.filter(t => t !== 0 && Number.isInteger(t)).map(t => <g key={t}>
          <line x1={px(t)} y1={SIZE / 2 - 3} x2={px(t)} y2={SIZE / 2 + 3} />
          <line x1={SIZE / 2 - 3} y1={py(t)} x2={SIZE / 2 + 3} y2={py(t)} />
        </g>)}
      </g>
      <g className="linear-axis-labels"><text x={GRID_RIGHT - CELL / 2} y={SIZE / 2 - CELL / 2} textAnchor="middle" dominantBaseline="middle">x</text><text x={SIZE / 2 + CELL / 2} y={GRID_TOP + CELL / 2} textAnchor="middle" dominantBaseline="middle">y</text><text x="238" y="266">0</text>
        {ticks.filter(t => t !== 0 && Number.isInteger(t)).map(t => <g key={t}>
          <text x={px(t)} y="267" textAnchor="middle">{formatCoordinate(t)}</text>
          <text x="240" y={py(t) + 4} textAnchor="end">{formatCoordinate(t)}</text>
        </g>)}
      </g>
      <g clipPath={`url(#${id}-clip)`}>{children}</g>
      {overlay}
    </svg>
  )
}
