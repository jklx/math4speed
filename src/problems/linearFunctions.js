export const LINEAR_CATEGORY = 'lineare-funktionen'
export const LINEAR_TERM = 'lineare-funktionen-term'
export const LINEAR_GRAPH = 'lineare-funktionen-graph'
export const GRID_LIMIT = 5
export const LINEAR_READING_LIMIT = GRID_LIMIT
export const isLinearProblem = problem => [LINEAR_TERM, LINEAR_GRAPH].includes(problem?.type)

export const formatCoordinate = n => String(n).replace('.', ',').replace('-', '−')
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a)
export function formatSlope(numerator, denominator = 1) {
  const divisor = gcd(numerator, denominator)
  return denominator / divisor === 1 ? formatCoordinate(numerator / divisor) : `${formatCoordinate(numerator / divisor)}/${denominator / divisor}`
}
export function formatLinearTerm(problem) {
  const m = problem.slope
  const coefficient = formatSlope(problem.rise, problem.run)
  const term = m === 0 ? '' : m === 1 ? 'x' : m === -1 ? '−x' : `${coefficient}x`
  const constant = problem.intercept === 0 && term ? '' : `${term ? problem.intercept < 0 ? ' − ' : ' + ' : problem.intercept < 0 ? '−' : ''}${formatCoordinate(Math.abs(problem.intercept))}`
  return `f(x) = ${term}${constant}`
}

// The nearest grid crossing on either side of the y-axis stays within ±5.
const slopes = [[0, 1], [1, 1], [3, 2], [2, 1], [3, 1]]
for (let run = 2; run <= 9; run++) {
  for (let rise = 1; rise < run; rise++) {
    if (gcd(rise, run) === 1) slopes.push([rise, run])
  }
}
const candidates = []
for (const [rise, run] of slopes) {
  for (const sign of rise === 0 ? [1] : [-1, 1]) {
    for (let twiceB = -6; twiceB <= 6; twiceB++) {
      const slope = sign * rise / run
      const intercept = twiceB / 2
      const readingPoints = [-1, 1].map(direction => ({ x: direction * run / 2, y: intercept + direction * sign * rise / 2 }))
      if (!readingPoints.every(point => Math.abs(point.x) <= LINEAR_READING_LIMIT && Math.abs(point.y) <= LINEAR_READING_LIMIT)) continue
      candidates.push({ slope, intercept, rise: sign * rise, run, solutionPoints: [{ x: 0, y: intercept }, readingPoints[1]] })
    }
  }
}
export function generateLinearProblems(count, category, settings = {}) {
  let variants = [category]
  if (category === LINEAR_CATEGORY) {
    variants = []
    if (settings.linearDetermineTerm !== false) variants.push(LINEAR_TERM)
    if (settings.linearDrawGraph !== false) variants.push(LINEAR_GRAPH)
    if (!variants.length) variants = [LINEAR_TERM, LINEAR_GRAPH]
    if (Math.random() < 0.5) variants.reverse()
  }
  return Array.from({ length: count }, (_, i) => {
    const candidate = candidates[Math.floor(Math.random() * candidates.length)]
    const problem = { ...candidate, type: variants[i % variants.length], id: i + 1 }
    return { ...problem, correct: formatLinearTerm(problem) }
  })
}
export function parseLinearInput(input) {
  try {
    const data = typeof input === 'string' ? JSON.parse(input) : input
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {}
  } catch { return {} }
}
export function parseLinearNumber(value) {
  if (typeof value !== 'string') return NaN
  const normalized = value.replace(/\s/g, '').replace(/−/g, '-').replace(/,/g, '.')
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:\/[+-]?(?:\d+(?:\.\d+)?|\.\d+))?$/.test(normalized)) return NaN
  const [n, d = '1'] = normalized.split('/').map(Number)
  return d === 0 ? NaN : n / d
}
// Parse arithmetic as pairs [coefficient of x, constant], without executing input.
export function parseLinearTerm(input) {
  if (typeof input !== 'string' || input.length > 300) return null
  const source = input.replace(/\s/g, '').replace(/−/g, '-').replace(/,/g, '.')
    .replace(/[·⋅×]/g, '*').replace(/^(?:f\(x\)|y)=/i, '').toLowerCase()
  let pos = 0
  const add = (a, b, sign = 1) => [a[0] + sign * b[0], a[1] + sign * b[1]]
  const atom = () => {
    if (source[pos] === '+' || source[pos] === '-') {
      const sign = source[pos++] === '-' ? -1 : 1
      return atom().map(n => n * sign)
    }
    if (source[pos] === '(') {
      pos++
      const value = sum()
      if (source[pos++] !== ')') throw new Error('Missing parenthesis')
      return value
    }
    if (source[pos] === 'x') { pos++; return [1, 0] }
    const number = source.slice(pos).match(/^(?:\d+(?:\.\d+)?|\.\d+)/)
    if (!number) throw new Error('Expected number or x')
    pos += number[0].length
    return [0, Number(number[0])]
  }
  const product = () => {
    let value = atom()
    while (pos < source.length) {
      const op = source[pos]
      const implicit = op === 'x' || op === '('
      if (op !== '*' && op !== '/' && !implicit) break
      if (!implicit) pos++
      const rhs = atom()
      if (op === '/') {
        if (rhs[0] !== 0 || rhs[1] === 0) throw new Error('Invalid divisor')
        value = value.map(n => n / rhs[1])
      } else {
        if (value[0] !== 0 && rhs[0] !== 0) throw new Error('Nonlinear term')
        value = [value[0] * rhs[1] + value[1] * rhs[0], value[1] * rhs[1]]
      }
    }
    return value
  }
  const sum = () => {
    let value = product()
    while (source[pos] === '+' || source[pos] === '-') {
      const sign = source[pos++] === '-' ? -1 : 1
      value = add(value, product(), sign)
    }
    return value
  }
  try {
    const [slope, intercept] = sum()
    return pos === source.length && [slope, intercept].every(Number.isFinite) ? { slope: slope || 0, intercept: intercept || 0 } : null
  } catch { return null }
}
export const isGridPoint = p => p && Number.isFinite(p.x) && Number.isFinite(p.y) &&
  Math.abs(p.x) <= GRID_LIMIT && Math.abs(p.y) <= GRID_LIMIT &&
  Number.isInteger(p.x * 2) && Number.isInteger(p.y * 2)
// Use the extra border square as a hit area for the last selectable row and column.
export function snapLinearGridPoint(x, y) {
  const frame = GRID_LIMIT + 0.5
  if (![x, y].every(Number.isFinite) || Math.abs(x) > frame + 1e-9 || Math.abs(y) > frame + 1e-9) return null
  const snap = coordinate => Math.max(-GRID_LIMIT, Math.min(GRID_LIMIT, Math.round(coordinate * 2) / 2))
  return { x: snap(x), y: snap(y) }
}
export function validateLinearInput(input, problem) {
  const data = parseLinearInput(input)
  let valid, isCorrect
  if (problem.type === LINEAR_TERM) {
    const parsed = data.term !== undefined ? parseLinearTerm(data.term) : { slope: parseLinearNumber(data.slope), intercept: parseLinearNumber(data.intercept) }
    const m = parsed?.slope, b = parsed?.intercept
    valid = data.term !== undefined ? typeof data.term === 'string' && data.term.trim().length > 0 : Number.isFinite(m) && Number.isFinite(b)
    isCorrect = valid && Math.abs(m - problem.slope) < 1e-9 && Math.abs(b - problem.intercept) < 1e-9
  } else {
    const points = data.points
    valid = Array.isArray(points) && points.length === 2 && points.every(isGridPoint) && points[0].x !== points[1].x
    isCorrect = valid && points.every(p => Math.abs(p.y - (problem.slope * p.x + problem.intercept)) < 1e-9)
  }
  return { valid: Boolean(valid), isCorrect: Boolean(isCorrect), parsed: JSON.stringify(data) }
}
export function formatLinearAnswer(input, type) {
  const data = parseLinearInput(input)
  if (type === LINEAR_TERM && typeof data.term === 'string') return data.term || 'Keine Eingabe'
  if (type === LINEAR_TERM) return data.slope != null && data.intercept != null ? `m = ${data.slope}; b = ${data.intercept}` : 'Keine Eingabe'
  return Array.isArray(data.points) && data.points.length ? data.points.filter(isGridPoint).map(p => `(${formatCoordinate(p.x)} | ${formatCoordinate(p.y)})`).join(', ') : 'Keine Punkte'
}
