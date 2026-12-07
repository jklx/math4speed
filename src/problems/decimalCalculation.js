const SYMBOLS = { add: '+', subtract: '−', multiply: '·', divide: ':' }
const SETTINGS = { add: 'decimalCalcAdd', subtract: 'decimalCalcSubtract', multiply: 'decimalCalcMultiply', divide: 'decimalCalcDivide' }
const shuffle = values => {
  const result = [...values]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
const text = value => String(value).replace('.', ',')

// Store operands in hundredths and calculate with integers throughout.
function makeProblem(operation, left, right) {
  const result = operation === 'add' ? left + right
    : operation === 'subtract' ? left - right
      : operation === 'multiply' ? left * right / 100 : left * 100 / right
  const a = left / 100
  const b = right / 100
  return { type: 'dezimalrechnen', operation, a, b, correct: Math.round(result) / 100,
    expression: `${text(a)} ${SYMBOLS[operation]} ${text(b)}` }
}

function createPools(operation) {
  const groups = new Map()
  const seen = new Set()
  const add = (group, left, right) => {
    const key = `${left}:${right}`
    if (seen.has(key)) return
    seen.add(key)
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group).push(makeProblem(operation, left, right))
  }
  if (operation === 'add' || operation === 'subtract') {
    const operands = [
      Array.from({ length: 9 }, (_, i) => (i + 1) * 100),
      Array.from({ length: 99 }, (_, i) => (i + 1) * 10).filter(n => n % 100 !== 0),
      // Include hundredths that require carrying or borrowing, with small numbers.
      [5, 12, 15, 24, 25, 36, 45, 48, 55, 65, 75, 85, 95, 105, 125, 235, 345, 475, 585, 695, 805, 925],
    ]
    operands.forEach((lefts, leftPlaces) => operands.forEach((rights, rightPlaces) => {
      if (leftPlaces === 0 && rightPlaces === 0) return
      // Subtrahends always have decimal places; either operand can have more places.
      if (operation === 'subtract' && rightPlaces === 0) return
      for (const left of lefts) for (const right of rights) {
        if (operation === 'subtract' && left <= right) continue
        // Addition has four equally weighted patterns: one whole operand,
        // equal decimal places, more places on the left, or more on the right.
        const group = operation === 'add'
          ? leftPlaces === 0 || rightPlaces === 0 ? 'whole'
            : leftPlaces === rightPlaces ? 'same-decimal' : `${leftPlaces}:${rightPlaces}`
          : `${leftPlaces}:${rightPlaces}`
        add(group, left, right)
      }
    }))
  } else {
    const tenths = [20, 30, 40, 50, 60, 80]
    if (operation === 'multiply') {
      for (const left of tenths) for (const right of tenths) add('decimal', left, right)
      for (const right of [20, 25, 40, 50, 75, 120, 150, 250]) {
        const factors = right === 25 || right === 75 ? [4, 8] : [2, 3, 4, 5, 6, 7, 8, 9, 10]
        for (const factor of factors) add('whole', factor * 100, right)
      }
    } else {
      // Inverse multiplication facts give easy integer and decimal quotients.
      for (const divisor of [20, 25, 40, 50, 250]) {
        for (let quotient = 2; quotient <= 10; quotient++) add('whole-result', divisor * quotient, divisor)
      }
      for (const divisor of [2, 3, 4, 5]) {
        for (const quotient of tenths) add('decimal-result', divisor * quotient, divisor * 100)
      }
      for (const divisor of tenths) {
        for (const quotient of [20, 40, 50, 60, 80]) add('both-decimal', divisor * quotient / 100, divisor)
      }
    }
  }
  return [...groups.values()]
}

export function generateDecimalCalculationProblems(count, settings = {}) {
  let operations = Object.keys(SETTINGS).filter(operation => settings[SETTINGS[operation]] !== false)
  // Match the other categories' fallback when all options are deselected.
  if (!operations.length) operations = Object.keys(SETTINGS)
  const states = Object.fromEntries(operations.map(operation => {
    const pools = shuffle(createPools(operation)).map(pool => ({ source: pool, remaining: shuffle(pool) }))
    return [operation, { pools, index: 0 }]
  }))
  const problems = []
  while (problems.length < count) {
    for (const operation of shuffle(operations)) {
      if (problems.length >= count) break
      const state = states[operation]
      // Use every available task before allowing repetition.
      if (state.pools.every(pool => !pool.remaining.length)) {
        state.pools.forEach(pool => { pool.remaining = shuffle(pool.source) })
      }
      let pool
      do { pool = state.pools[state.index++ % state.pools.length] } while (!pool.remaining.length)
      problems.push({ ...pool.remaining.pop(), id: problems.length + 1 })
    }
  }
  return problems
}
