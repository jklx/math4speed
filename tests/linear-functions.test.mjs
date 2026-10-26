import test from 'node:test'
import assert from 'node:assert/strict'
import { generateProblems } from '../src/problems/generators.js'
import { LINEAR_TERM, LINEAR_GRAPH, LINEAR_READING_LIMIT, isGridPoint, validateLinearInput, formatLinearTerm, parseLinearNumber, parseLinearTerm, snapLinearGridPoint } from '../src/problems/linearFunctions.js'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { normalizePracticeAnswers } = require('../server/practiceAnswers.js')
const { formatProblem } = require('../server/pdfReport.js')

test('both categories generate visible half-grid intersections and exact solutions', () => {
  for (const type of [LINEAR_TERM, LINEAR_GRAPH]) {
    const problems = generateProblems(3000, type)
    assert.equal(problems.length, 3000)
    assert.deepEqual([...new Set(problems.map(p => p.run))].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9])
    assert.deepEqual(generateProblems(0, type), [])
    for (const p of problems) {
      assert.ok(Number.isInteger(p.intercept * 2))
      assert.ok(p.solutionPoints.every(isGridPoint))
      assert.ok(p.solutionPoints.every(point => Math.abs(point.x) <= LINEAR_READING_LIMIT && Math.abs(point.y) <= LINEAR_READING_LIMIT))
      for (const direction of [-1, 1]) {
        assert.ok(Math.abs(direction * p.run / 2) <= LINEAR_READING_LIMIT)
        assert.ok(Math.abs(p.intercept + direction * p.rise / 2) <= LINEAR_READING_LIMIT, p.correct)
      }
      assert.notEqual(p.solutionPoints[0].x, p.solutionPoints[1].x)
      assert.equal(p.solutionPoints[0].x, 0)
      assert.equal(p.solutionPoints[0].y, p.intercept)
      const input = type === LINEAR_TERM ? { term: p.correct } : { points: p.solutionPoints }
      assert.ok(validateLinearInput(JSON.stringify(input), p).isCorrect)
      assert.equal(p.correct, formatLinearTerm(p))
    }
  }
})

test('decimal commas, negative fractions and equivalent fractions are accepted', () => {
  const p = { type: LINEAR_TERM, slope: -0.5, intercept: 1.5 }
  assert.ok(validateLinearInput({ slope: '−2/4', intercept: '1,5' }, p).isCorrect)
  assert.ok(validateLinearInput({ slope: '0,5', intercept: '1,5' }, p).valid)
  assert.ok(!validateLinearInput({ slope: '0,5', intercept: '1,5' }, p).isCorrect)
  for (const value of ['', '1/0', 'Infinity', '1abc', '1/2/3', '2x', null]) assert.ok(!Number.isFinite(parseLinearNumber(value)))
  assert.ok(!validateLinearInput({ slope: '', intercept: '1' }, p).valid)
})

test('drawing accepts any two points on the line and rejects vertical or off-grid submissions', () => {
  const p = { type: LINEAR_GRAPH, slope: 0.5, intercept: 0.5 }
  assert.ok(validateLinearInput({ points: [{ x: -2, y: -0.5 }, { x: 2, y: 1.5 }] }, p).isCorrect)
  assert.ok(!validateLinearInput({ points: [{ x: -2, y: -0.5 }, { x: 2, y: 2 }] }, p).isCorrect)
  for (const points of [[], [{ x: 0, y: 0.5 }], [{ x: 0, y: 0.5 }, { x: 0, y: 1 }], [{ x: 0, y: 0.5 }, { x: 6, y: 3.5 }], [{ x: 0, y: 0.5 }, { x: 0.1, y: 0.55 }]]) assert.ok(!validateLinearInput({ points }, p).valid)
})

test('submitted points and construction survive persistence and reports remain readable', () => {
  for (const type of [LINEAR_TERM, LINEAR_GRAPH]) {
    const p = generateProblems(1, type)[0]
    const input = { term: p.correct, points: p.solutionPoints, triangle: p.solutionPoints }
    const user = JSON.stringify(input)
    const saved = normalizePracticeAnswers([{ ...p, user, isCorrect: true }]).answers[0]
    assert.deepEqual(JSON.parse(saved.submittedAnswer.value), input)
    assert.ok(!formatProblem({ ...p, user }).includes('{'))
  }
})

test('full functions accept equivalent notation and reject wrong or nonlinear expressions', () => {
  const p = { type: LINEAR_TERM, slope: -0.5, intercept: 1.5 }
  for (const term of ['f(x) = −0,5x + 1,5', 'y=-2/4*x+3/2', '1,5-x/2', 'f(x)=(-1/2)x+1.5', 'f(x) = (3-x)/2']) {
    assert.ok(validateLinearInput({ term }, p).isCorrect, term)
  }
  for (const term of ['f(x)=0,5x+1,5', 'f(x)=-0,5x-1,5', 'f(x)=x^2', 'f(x)=x*x', 'f(x)=1/0', 'f(x)=1/(x+1)', 'f(x)=2x+', 'Math.random()', 'f(x)=', 'f(x)=1.2.3x']) {
    assert.ok(validateLinearInput({ term }, p).valid)
    assert.ok(!validateLinearInput({ term }, p).isCorrect, term)
  }
  assert.ok(!validateLinearInput({ term: ' ' }, p).valid)
  assert.deepEqual(parseLinearTerm('f(x)=−x'), { slope: -1, intercept: 0 })
  assert.deepEqual(parseLinearTerm('y=0'), { slope: 0, intercept: 0 })
  const user = JSON.stringify({ term: 'f(x)=-1/2x+1,5', triangle: [{ x: 0, y: 1.5 }] })
  assert.ok(formatProblem({ ...p, correct: 'f(x) = −1/2x + 1,5', user }).includes('f(x)=-1/2x+1,5'))
})

test('one visible category offers both variants as saved settings', () => {
  const categories = require('../shared/categories.json')
  const { sanitizeActivitySettings } = require('../server/activitySettings.js')
  const visible = Object.entries(categories).filter(([key, config]) => key.startsWith('lineare-funktionen') && !config.hidden)
  assert.deepEqual(visible.map(([key]) => key), ['lineare-funktionen'])
  assert.deepEqual(sanitizeActivitySettings('lineare-funktionen', {}), { linearDetermineTerm: true, linearDrawGraph: true })
  const settings = { linearDetermineTerm: false, linearDrawGraph: true }
  assert.deepEqual(sanitizeActivitySettings('lineare-funktionen', settings), settings)
})

test('linear settings generate either selected variant or a balanced mix', () => {
  for (const [settings, expected] of [
    [{ linearDetermineTerm: true, linearDrawGraph: false }, [LINEAR_TERM]],
    [{ linearDetermineTerm: false, linearDrawGraph: true }, [LINEAR_GRAPH]],
    [{}, [LINEAR_TERM, LINEAR_GRAPH]],
    [{ linearDetermineTerm: false, linearDrawGraph: false }, [LINEAR_TERM, LINEAR_GRAPH]],
  ]) {
    const problems = generateProblems(100, 'lineare-funktionen', settings)
    assert.deepEqual([...new Set(problems.map(p => p.type))].sort(), [...expected].sort())
    if (expected.length === 2) assert.equal(problems.filter(p => p.type === LINEAR_TERM).length, 50)
  }
  assert.deepEqual(generateProblems(0, 'lineare-funktionen'), [])
})

test('the whole border square selects the last permitted grid points', () => {
  for (const sign of [-1, 1]) {
    for (const outer of [5, 5.2, 5.35, 5.49, 5.5]) {
      assert.deepEqual(snapLinearGridPoint(sign * outer, 2), { x: sign * 5, y: 2 })
      assert.deepEqual(snapLinearGridPoint(2, sign * outer), { x: 2, y: sign * 5 })
      assert.deepEqual(snapLinearGridPoint(sign * outer, -sign * outer), { x: sign * 5, y: -sign * 5 })
    }
    assert.equal(snapLinearGridPoint(sign * 5.51, 2), null)
  }
  assert.deepEqual(snapLinearGridPoint(4.7, -1.2), { x: 4.5, y: -1 })
  assert.deepEqual(snapLinearGridPoint(4.8, -1.3), { x: 5, y: -1.5 })
  assert.equal(snapLinearGridPoint(NaN, 0), null)
})

test('the -6/7 slope excludes intercepts whose next grid crossing is on the outer border', () => {
  const random = Math.random
  let index = 0
  try {
    Math.random = () => (index++ + 0.5) / 2000
    const tasks = generateProblems(2000, LINEAR_TERM).filter(p => p.rise === -6 && p.run === 7)
    assert.ok(tasks.length > 0)
    assert.ok(tasks.some(p => p.intercept === -2))
    assert.ok(tasks.every(p => Math.abs(p.intercept) <= 2))
    assert.ok(!tasks.some(p => p.intercept === -2.5))
  } finally { Math.random = random }
})
