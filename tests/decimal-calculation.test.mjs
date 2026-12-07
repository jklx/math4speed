import assert from 'node:assert/strict'
import test from 'node:test'
import { generateProblems, generateDecimalCalculationProblems } from '../src/problems/generators.js'

const keys = ['decimalCalcAdd', 'decimalCalcSubtract', 'decimalCalcMultiply', 'decimalCalcDivide']
const operations = ['add', 'subtract', 'multiply', 'divide']
const only = operation => Object.fromEntries(keys.map((key, index) => [key, operations[index] === operation]))
function seeded(t) {
  let seed = 20261206
  t.mock.method(Math, 'random', () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  })
}
const places = number => String(number).split('.')[1]?.length ?? 0

test('all 16 settings combinations respect the selection and balance operations', t => {
  seeded(t)
  for (let mask = 0; mask < 16; mask++) {
    const settings = Object.fromEntries(keys.map((key, index) => [key, Boolean(mask & (1 << index))]))
    const expected = mask ? operations.filter((_, index) => settings[keys[index]]) : operations
    const problems = generateProblems(101, 'dezimalrechnen', settings)
    assert.equal(problems.length, 101)
    assert.deepEqual([...new Set(problems.map(p => p.operation))].sort(), [...expected].sort())
    const counts = expected.map(op => problems.filter(p => p.operation === op).length)
    assert.ok(Math.max(...counts) - Math.min(...counts) <= 1)
  }
})

test('20,000 generated tasks have exact hundredth results matching displayed operands', t => {
  seeded(t)
  const problems = generateDecimalCalculationProblems(20000)
  problems.forEach((p, index) => {
    assert.equal(p.id, index + 1)
    const left = Math.round(p.a * 100)
    const right = Math.round(p.b * 100)
    const result = Math.round(p.correct * 100)
    assert.ok(p.a > 0 && p.b > 0)
    assert.ok(places(p.a) <= 2 && places(p.b) <= 2 && places(p.correct) <= 2)
    if (p.operation === 'add') assert.equal(left + right, result)
    if (p.operation === 'subtract') { assert.equal(left - right, result); assert.ok(result > 0) }
    if (p.operation === 'multiply') assert.equal(left * right, result * 100)
    if (p.operation === 'divide') assert.equal(left * 100, result * right)
    const [a, , b] = p.expression.split(' ')
    assert.equal(Number(a.replace(',', '.')), p.a)
    assert.equal(Number(b.replace(',', '.')), p.b)
  })
})

test('addition and subtraction cover different precisions without whole-only tasks', t => {
  seeded(t)
  for (const operation of ['add', 'subtract']) {
    const problems = generateDecimalCalculationProblems(40, only(operation))
    assert.ok(problems.every(p => places(p.a) > 0 || places(p.b) > 0))
    assert.ok(problems.some(p => places(p.a) > places(p.b)))
    assert.ok(problems.some(p => places(p.a) < places(p.b)))
    assert.ok(problems.some(p => places(p.a) === places(p.b)))
    if (operation === 'subtract') {
      assert.ok(problems.every(p => places(p.b) > 0))
      assert.ok(problems.filter(p => places(p.a) > 0).length >= 25)
      assert.ok(problems.some(p => Math.round(p.a * 100) % 100 < Math.round(p.b * 100) % 100))
    }
  }
})

test('only a quarter of addition tasks have a whole operand, in either position', t => {
  seeded(t)
  for (let round = 0; round < 20; round++) {
    const problems = generateDecimalCalculationProblems(20, only('add'))
    assert.equal(problems.filter(p => Number.isInteger(p.a) || Number.isInteger(p.b)).length, 5)
    assert.equal(problems.filter(p => places(p.a) > 0 && places(p.b) > 0).length, 15)
  }
})

test('multiplication includes 0.6 × 0.4 and restricts quarter factors to 4 or 8', t => {
  seeded(t)
  const problems = generateDecimalCalculationProblems(94, only('multiply'))
  assert.ok(problems.some(p => p.a === 0.6 && p.b === 0.4 && p.correct === 0.24))
  assert.ok(problems.every(p => ![0.25, 0.75].includes(p.b) || [4, 8].includes(p.a)))
  assert.ok(problems.every(p => p.a <= 10 && p.b <= 2.5))
  assert.equal(new Set(problems.map(p => p.expression)).size, problems.length)
})

test('division mixes whole and decimal results and small decimal divisors', t => {
  seeded(t)
  const problems = generateDecimalCalculationProblems(20, only('divide'))
  assert.ok(problems.some(p => Number.isInteger(p.correct)))
  assert.ok(problems.some(p => p.correct < 1 && Number.isInteger(p.b)))
  assert.ok(problems.some(p => p.correct < 1 && p.b < 1))
  assert.equal(new Set(problems.map(p => p.expression)).size, problems.length)
})

test('regular rounds do not repeat tasks and large requests still finish', t => {
  seeded(t)
  for (const operation of operations) {
    const problems = generateDecimalCalculationProblems(20, only(operation))
    assert.equal(new Set(problems.map(p => p.expression)).size, 20)
    assert.equal(generateDecimalCalculationProblems(500, only(operation)).length, 500)
  }
  assert.deepEqual(generateDecimalCalculationProblems(0), [])
})
