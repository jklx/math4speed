import assert from 'node:assert/strict'
import test from 'node:test'
import { nearestMathCursor, mathCursorFromPoint } from '../src/utils/mathInputCursor.js'

test('mouse position chooses character boundaries and handles empty inputs', () => {
  const points = [0, 1, 2, 3].map(index => ({ index, x: 10 + index * 12, top: 20, bottom: 40 }))
  assert.equal(nearestMathCursor(points, 0, 30), 0)
  assert.equal(nearestMathCursor(points, 23, 30), 1)
  assert.equal(nearestMathCursor(points, 34, 30), 2)
  assert.equal(nearestMathCursor(points, 100, 30), 3)
  assert.equal(nearestMathCursor([], 100, 30), 0)
})

test('raised exponents and root insertion points retain their actual source positions', () => {
  const points = [
    { index: 1, x: 20, top: 30, bottom: 50 },
    { index: 2, x: 20, top: 10, bottom: 26 },
    { index: 3, x: 30, top: 10, bottom: 26 },
  ]
  assert.equal(nearestMathCursor(points, 20, 40), 1)
  assert.equal(nearestMathCursor(points, 20, 15), 2)
  assert.equal(nearestMathCursor(points, 31, 15), 3)
  assert.equal(nearestMathCursor([
    { index: 0, x: 10, top: 20, bottom: 40 },
    { index: 2, x: 25, top: 20, bottom: 40 },
    { index: 3, x: 40, top: 20, bottom: 40 },
    { index: 4, x: 43, top: 20, bottom: 40 },
  ], 25, 30), 2) // inside √(2), not on its hidden opening parenthesis
})

test('DOM positions map to source indexes even when displayed symbols hide delimiters', () => {
  const element = (start, end, left, width) => ({
    dataset: { caretStart: String(start), caretEnd: String(end) },
    getBoundingClientRect: () => ({ left, width, top: 20, bottom: 40 }),
  })
  const container = { querySelectorAll: () => [element(0, 0, 10, 0), element(2, 3, 25, 10), element(4, 4, 38, 0)] }
  assert.equal(mathCursorFromPoint(container, 10, 30), 0)
  assert.equal(mathCursorFromPoint(container, 26, 30), 2)
  assert.equal(mathCursorFromPoint(container, 35, 30), 3)
  assert.equal(mathCursorFromPoint(container, 50, 30), 4)
})

test('fraction boundary has separate denominator and baseline positions', async () => {
  const { getFractionInputRanges, moveFractionCursor } = await import('../src/utils/fractionInput.js')
  assert.deepEqual(getFractionInputRanges('1/24x')[0], { start: 0, end: 4, numeratorEnd: 1, slash: 1, denominatorStart: 2, hasDenominator: true })
  assert.deepEqual(moveFractionCursor('1/24x', 4, false, 1), { index: 4, outside: true })
  assert.deepEqual(moveFractionCursor('1/24x', 4, true, -1), { index: 4, outside: false })
  assert.deepEqual(moveFractionCursor('1/24x', 4, true, 1), { index: 5, outside: false })
  assert.deepEqual(moveFractionCursor('1/24x', 5, false, -1), { index: 4, outside: true })
  assert.deepEqual(moveFractionCursor('1/24', 4, true, 1), { index: 4, outside: true })
})

test('deleting a fraction digit leaves an empty slot and keeps the trailing x outside', async () => {
  const { deleteFractionAtCursor, insertFractionAtCursor, getFractionInputRanges } = await import('../src/utils/fractionInput.js')
  for (const [cursor, key] of [[2, 'Delete'], [3, 'Backspace']]) {
    const empty = deleteFractionAtCursor('1/2x+1', cursor, key)
    assert.deepEqual(empty, { value: '1/□x+1', cursor: 2 })
    assert.equal(getFractionInputRanges(empty.value)[0].end, 3)
    assert.equal(getFractionInputRanges(empty.value)[0].hasDenominator, false)
    assert.deepEqual(insertFractionAtCursor(empty.value, empty.cursor, '5'), { value: '1/5x+1', cursor: 3 })
  }
  assert.deepEqual(deleteFractionAtCursor('1/-2x', 4, 'Backspace'), { value: '1/-□x', cursor: 3 })
  assert.deepEqual(insertFractionAtCursor('1/□x', 2, '-'), { value: '1/-□x', cursor: 3 })
  assert.deepEqual(insertFractionAtCursor('1/-□x', 3, '3'), { value: '1/-3x', cursor: 4 })
  assert.deepEqual(deleteFractionAtCursor('1/2x', 1, 'Backspace'), { value: '□/2x', cursor: 0 })
  assert.equal(deleteFractionAtCursor('1/24x', 4, 'Backspace'), null)
})

test('a parenthesized denominator stays together while typing and after its closing parenthesis', async () => {
  const { getFractionInputRanges, moveFractionCursor } = await import('../src/utils/fractionInput.js')
  const range = getFractionInputRanges('1/(x+2)-3')[0]
  assert.equal(range.end, 7)
  assert.equal(range.denominatorStart, 2)
  assert.equal(range.hasDenominator, true)
  assert.deepEqual(moveFractionCursor('1/(x+2)-3', 7, false, 1), { index: 7, outside: true })
  const incomplete = getFractionInputRanges('1/(x+2')[0]
  assert.equal(incomplete.end, 6)
  assert.equal(incomplete.hasDenominator, false)
  const nested = getFractionInputRanges('1/(2*(x+1))+3')[0]
  assert.equal(nested.end, 11)
  assert.equal(nested.hasDenominator, true)
})

test('inserting at the visual end of a denominator stays inside its parentheses', async () => {
  const { insertFractionAtCursor, normalizeFractionCursor, moveFractionCursor } = await import('../src/utils/fractionInput.js')
  assert.equal(normalizeFractionCursor('1/(x+2)+5', 7, false), 6)
  assert.deepEqual(insertFractionAtCursor('1/(x+2)+5', 7, '+3', false), { value: '1/(x+2+3)+5', cursor: 8 })
  assert.deepEqual(insertFractionAtCursor('1/(x+2)+5', 7, '+3', true), { value: '1/(x+2)+3+5', cursor: 9 })
  assert.deepEqual(moveFractionCursor('1/(x+2)+5', 6, false, 1), { index: 7, outside: true })
  assert.deepEqual(moveFractionCursor('1/(x+2)+5', 7, true, -1), { index: 6, outside: false })
  assert.deepEqual(insertFractionAtCursor('1/(2*(x+1))+5', 11, '+3', false), { value: '1/(2*(x+1)+3)+5', cursor: 12 })
  assert.equal(normalizeFractionCursor('1/(x+(2)', 8, false), 8)
})

test('extending a bare denominator keeps operators and variables below the fraction bar', async () => {
  const { insertFractionAtCursor } = await import('../src/utils/fractionInput.js')
  assert.deepEqual(insertFractionAtCursor('1/x+5', 3, '+2', false), { value: '1/(x+2)+5', cursor: 6 })
  assert.deepEqual(insertFractionAtCursor('1/x+5', 3, '+2', true), { value: '1/x+2+5', cursor: 5 })
  assert.deepEqual(insertFractionAtCursor('1/24x', 3, '+', false), { value: '1/(2+4)x', cursor: 5 })
  assert.deepEqual(insertFractionAtCursor('1/2', 3, 'x', false), { value: '1/(2x)', cursor: 5 })
  assert.deepEqual(insertFractionAtCursor('1/2', 3, '4', false), { value: '1/24', cursor: 4 })
  assert.deepEqual(insertFractionAtCursor('1/', 2, '(', false), { value: '1/(', cursor: 3 })
})

test('arrow navigation skips the hidden denominator grouping parentheses', async () => {
  const { normalizeFractionCursor, moveFractionCursor } = await import('../src/utils/fractionInput.js')
  assert.equal(normalizeFractionCursor('1/(x+2)', 2, false), 3)
  assert.deepEqual(moveFractionCursor('1/(x+2)', 1, false, 1), { index: 3, outside: false })
  assert.deepEqual(moveFractionCursor('1/(x+2)', 3, false, -1), { index: 1, outside: false })
})
