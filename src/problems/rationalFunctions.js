import { formatCoordinate, parseLinearInput, parseLinearNumber, parseLinearTerm } from './linearFunctions.js'

export const RATIONAL_CATEGORY = 'gebrochen-rationale-funktionen'
export const RATIONAL_DRAW = 'draw-graph'
export const RATIONAL_POINTS_PER_SIDE = 4
export const isRationalDrawingPoint = p => p && Number.isFinite(p.x) && Number.isFinite(p.y) &&
  Math.abs(p.x) <= 5.5 && Math.abs(p.y) <= 5.5 && Number.isInteger(p.x * 4) && Number.isInteger(p.y * 4)
export function snapRationalDrawingPoint(x, y) {
  if (![x, y].every(Number.isFinite) || Math.abs(x) > 5.625 + 1e-9 || Math.abs(y) > 5.625 + 1e-9) return null
  const snap = n => Math.max(-5.5, Math.min(5.5, Math.round(n * 4) / 4))
  return { x: snap(x), y: snap(y) }
}
const shifts = Array.from({ length: 13 }, (_, i) => (i - 6) / 2)
const allShifts = shifts.flatMap(b => shifts.map(c => ({ b, c })))
// Quarter-unit intersections provide four points per branch only for suitable shifts.
const drawingShifts = allShifts.filter(p => getRationalSolutionPoints(p).length === 2 * RATIONAL_POINTS_PER_SIDE)
export function formatRationalTerm({ b, c }) {
  const denominator = b === 0 ? 'x' : `(x ${b < 0 ? '−' : '+'} ${formatCoordinate(Math.abs(b))})`
  return `f(x) = 1/${denominator}${c === 0 ? '' : ` ${c < 0 ? '−' : '+'} ${formatCoordinate(Math.abs(c))}`}`
}
export function generateRationalProblems(count, settings = {}) {
  const variants = []
  if (settings.rationalDetermineTerm !== false) variants.push('reciprocal-shift')
  if (settings.rationalDrawGraph !== false) variants.push(RATIONAL_DRAW)
  if (!variants.length) variants.push('reciprocal-shift', RATIONAL_DRAW)
  if (Math.random() < 0.5) variants.reverse()
  return Array.from({ length: count }, (_, index) => {
    const variant = variants[index % variants.length]
    const pool = variant === RATIONAL_DRAW ? drawingShifts : allShifts
    const problem = { id: index + 1, type: RATIONAL_CATEGORY, variant, ...pool[Math.floor(Math.random() * pool.length)] }
    return { ...problem, correct: formatRationalTerm(problem) }
  })
}
function unwrap(text) {
  while (text.startsWith('(') && text.endsWith(')')) {
    let depth = 0, wrapsAll = true
    for (let i = 0; i < text.length - 1; i++) {
      depth += text[i] === '(' ? 1 : text[i] === ')' ? -1 : 0
      if (depth === 0) { wrapsAll = false; break }
    }
    if (!wrapsAll) break
    text = text.slice(1, -1)
  }
  return text
}
export function parseRationalTerm(input) {
  if (typeof input !== 'string' || input.length > 300) return null
  const text = unwrap(input.replace(/\s/g, '').replace(/−/g, '-').replace(/,/g, '.').replace(/[·⋅×]/g, '*').replace(/^(?:f\(x\)|y)=/i, ''))
  const terms = []
  let depth = 0, start = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++
    if (text[i] === ')') depth--
    if (depth < 0) return null
    if (depth === 0 && i > start && /[+-]/.test(text[i]) && !/[+*/-]/.test(text[i - 1])) { terms.push(text.slice(start, i)); start = i }
  }
  if (depth !== 0) return null
  terms.push(text.slice(start))
  let b = null, c = 0
  for (let term of terms) {
    let sign = 1
    while (/^[+-]/.test(term)) { if (term[0] === '-') sign *= -1; term = term.slice(1) }
    term = unwrap(term)
    const constant = parseLinearNumber(term)
    if (Number.isFinite(constant)) { c += sign * constant; continue }
    let slash = -1, level = 0
    for (let i = 0; i < term.length; i++) {
      if (term[i] === '(') level++
      if (term[i] === ')') level--
      if (term[i] === '/' && level === 0) { if (slash !== -1) return null; slash = i }
    }
    if (slash === -1 || b !== null) return null
    const numerator = parseLinearNumber(unwrap(term.slice(0, slash)))
    const denominator = parseLinearTerm(unwrap(term.slice(slash + 1)))
    if (!Number.isFinite(numerator) || !denominator || denominator.slope === 0 || Math.abs(sign * numerator / denominator.slope - 1) > 1e-9) return null
    b = denominator.intercept / denominator.slope
  }
  return b !== null && Number.isFinite(c) ? { b: b || 0, c: c || 0 } : null
}
export function validateRationalInput(input, problem) {
  const data = parseLinearInput(input)
  if (problem.variant === RATIONAL_DRAW) {
    const asymptotes = data.asymptotes ?? {}
    const points = Array.isArray(data.points) ? data.points : []
    const asymptotesValid = [asymptotes.vertical, asymptotes.horizontal].every(n => Number.isFinite(n) && Number.isInteger(n * 2) && Math.abs(n) <= 5)
    const unique = new Set(points.map(p => `${p?.x},${p?.y}`)).size === points.length
    const valid = asymptotesValid && points.length >= 2 * RATIONAL_POINTS_PER_SIDE && points.every(p => isRationalDrawingPoint(p) && p.x !== asymptotes.vertical) && unique &&
      points.filter(p => p.x < asymptotes.vertical).length >= RATIONAL_POINTS_PER_SIDE && points.filter(p => p.x > asymptotes.vertical).length >= RATIONAL_POINTS_PER_SIDE
    const isCorrect = valid && Math.abs(asymptotes.vertical + problem.b) < 1e-9 && Math.abs(asymptotes.horizontal - problem.c) < 1e-9 &&
      points.every(p => p.x !== -problem.b && Math.abs(p.y - (1 / (p.x + problem.b) + problem.c)) < 1e-9)
    return { valid, isCorrect, parsed: JSON.stringify(data) }
  }
  const valid = typeof data.term === 'string' && data.term.trim().length > 0
  const parsed = parseRationalTerm(data.term)
  return { valid, isCorrect: Boolean(parsed && Math.abs(parsed.b - problem.b) < 1e-9 && Math.abs(parsed.c - problem.c) < 1e-9), parsed: JSON.stringify(data) }
}
export function formatRationalAnswer(input) {
  const data = parseLinearInput(input)
  if (data.asymptotes) {
    const coordinate = n => Number.isFinite(n) ? formatCoordinate(n) : '–'
    const points = Array.isArray(data.points) ? data.points.filter(isRationalDrawingPoint).map(p => `(${coordinate(p.x)} | ${coordinate(p.y)})`).join(', ') : ''
    return `Asymptoten: x = ${coordinate(data.asymptotes.vertical)}; y = ${coordinate(data.asymptotes.horizontal)}${points ? `; Punkte: ${points}` : ''}`
  }
  return data.term || 'Keine Eingabe'
}
// Geometric sampling resolves both branches near the pole without ever joining them.
export function getRationalBranches({ b, c }, limit = 5.5) {
  const pole = -b
  return [-1, 1].map(sign => {
    const near = 1 / (limit - sign * c)
    const far = limit - sign * pole
    return Array.from({ length: 181 }, (_, index) => {
      const t = sign < 0 ? 1 - index / 180 : index / 180
      const distance = Math.exp(Math.log(near) + t * (Math.log(far) - Math.log(near)))
      return { x: pole + sign * distance, y: c + sign / distance }
    })
  })
}

export function getRationalSolutionPoints({ b, c }) {
  return [-1, 1].flatMap(sign => [1, 0.5, 2, 4, 0.25]
    .map(distance => ({ x: -b + sign * distance, y: c + sign / distance }))
    .filter(p => isRationalDrawingPoint(p) && Math.abs(p.x) <= 5 && Math.abs(p.y) <= 5).slice(0, RATIONAL_POINTS_PER_SIDE))
}
