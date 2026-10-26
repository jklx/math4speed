import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { generateProblems } from '../src/problems/generators.js'
import { RATIONAL_CATEGORY, RATIONAL_DRAW, isRationalDrawingPoint, snapRationalDrawingPoint, getRationalSolutionPoints, formatRationalAnswer, formatRationalTerm, parseRationalTerm, validateRationalInput, getRationalBranches } from '../src/problems/rationalFunctions.js'
const require = createRequire(import.meta.url)
const { normalizePracticeAnswers } = require('../server/practiceAnswers.js')
const { formatProblem } = require('../server/pdfReport.js')

test('shifted reciprocal tasks have exact solutions and half-unit shifts inside the graph', () => {
  assert.deepEqual(generateProblems(0, RATIONAL_CATEGORY), [])
  for (const problem of generateProblems(3000, RATIONAL_CATEGORY, { rationalDrawGraph: false })) {
    assert.equal(problem.type, RATIONAL_CATEGORY)
    assert.ok(Math.abs(problem.b) <= 3 && Math.abs(problem.c) <= 3)
    assert.ok(Number.isInteger(problem.b * 2) && Number.isInteger(problem.c * 2))
    assert.equal(problem.correct, formatRationalTerm(problem))
    assert.ok(validateRationalInput(JSON.stringify({ term: problem.correct }), problem).isCorrect, problem.correct)
  }
})

test('equivalent reciprocal terms accept signs, decimals, fractions and reordered constants', () => {
  const p = { b: -1.5, c: 0.5 }
  for (const term of ['f(x)=1/(x−1,5)+0,5', '1/(x-1.5)+1/2', 'y=0,5+1/(x-1,5)', '2/(2x-3)+0.5', '-1/(-x+1.5)+0.5', '1/(x-1.5)+2-1.5']) {
    assert.ok(validateRationalInput({ term }, p).isCorrect, term)
  }
  assert.deepEqual(parseRationalTerm('1/x'), { b: 0, c: 0 })
  for (const term of ['1/(x+1.5)+0.5', '-1/(x-1.5)+0.5', '1/x-1.5+0.5', '1/(x-1.5)-0.5', '2/(x-1.5)+0.5', '1/(x-1.5', '1/0', '1/(x*x)+0.5', '1/□x', 'alert(1)']) {
    assert.ok(!validateRationalInput({ term }, p).isCorrect, term)
  }
  assert.ok(!validateRationalInput({ term: ' ' }, p).valid)
})

test('both hyperbola branches stay inside the viewport and never cross their pole', () => {
  for (let b = -3; b <= 3; b += 0.5) for (let c = -3; c <= 3; c += 0.5) {
    const [left, right] = getRationalBranches({ b, c })
    assert.ok(Math.abs(left[0].x + 5.5) < 1e-9)
    assert.ok(Math.abs(left.at(-1).y + 5.5) < 1e-9)
    assert.ok(Math.abs(right[0].y - 5.5) < 1e-9)
    assert.ok(Math.abs(right.at(-1).x - 5.5) < 1e-9)
    for (const [branch, sign] of [[left, -1], [right, 1]]) for (const point of branch) {
      assert.ok((point.x + b) * sign > 0)
      assert.ok(Math.abs(point.x) <= 5.5 + 1e-9 && Math.abs(point.y) <= 5.5 + 1e-9)
      assert.ok(Math.abs(point.y - (1 / (point.x + b) + c)) < 1e-9)
    }
  }
})

test('rational answers survive persistence and use readable reports', () => {
  const p = { ...generateProblems(1, RATIONAL_CATEGORY)[0], user: JSON.stringify({ term: '1/(x+2)-1' }), isCorrect: false }
  assert.equal(normalizePracticeAnswers([p]).answers[0].submittedAnswer.value, p.user)
  const report = formatProblem(p)
  assert.ok(report.includes('1/(x+2)-1'))
  assert.ok(!report.includes('{'))
  assert.equal(require('../shared/categories.json')[RATIONAL_CATEGORY].grade, '8. Klasse')
})

test('settings select either rational variant or a balanced mix', () => {
  for (const [settings, expected] of [
    [{ rationalDrawGraph: false }, ['reciprocal-shift']],
    [{ rationalDetermineTerm: false }, [RATIONAL_DRAW]],
    [{}, ['reciprocal-shift', RATIONAL_DRAW]],
    [{ rationalDetermineTerm: false, rationalDrawGraph: false }, ['reciprocal-shift', RATIONAL_DRAW]],
  ]) {
    const tasks = generateProblems(100, RATIONAL_CATEGORY, settings)
    assert.deepEqual([...new Set(tasks.map(p => p.variant))].sort(), [...expected].sort())
    if (expected.length === 2) assert.equal(tasks.filter(p => p.variant === RATIONAL_DRAW).length, 50)
  }
  const { sanitizeActivitySettings } = require('../server/activitySettings.js')
  assert.deepEqual(sanitizeActivitySettings(RATIONAL_CATEGORY, {}), { rationalDetermineTerm: true, rationalDrawGraph: true })
})

test('drawing tasks always provide four visible quarter-grid points per side', () => {
  const random = Math.random
  let index = 0
  let tasks
  try {
    Math.random = () => (index++ % 169) / 169
    tasks = generateProblems(169, RATIONAL_CATEGORY, { rationalDetermineTerm: false })
  } finally { Math.random = random }
  const generated = new Set(tasks.map(p => `${p.b},${p.c}`))
  for (let b = -3; b <= 3; b += 0.5) for (let c = -3; c <= 3; c += 0.5) {
    const p = { type: RATIONAL_CATEGORY, variant: RATIONAL_DRAW, b, c }
    const points = getRationalSolutionPoints(p)
    assert.equal(generated.has(`${b},${c}`), points.length === 8)
  }
  for (const p of tasks) {
    const snapshot = { stage: 'points', asymptotes: { vertical: -p.b, horizontal: p.c }, points: getRationalSolutionPoints(p) }
    assert.equal(snapshot.points.length, 8)
    assert.ok(snapshot.points.every(isRationalDrawingPoint))
    assert.ok(validateRationalInput(JSON.stringify(snapshot), p).valid)
    assert.ok(validateRationalInput(snapshot, p).isCorrect)
  }
})

test('rational drawing snaps to quarter units and keeps boundary points selectable', () => {
  assert.deepEqual(snapRationalDrawingPoint(1.24, -0.76), { x: 1.25, y: -0.75 })
  assert.deepEqual(snapRationalDrawingPoint(5.5, -5.5), { x: 5.5, y: -5.5 })
  assert.deepEqual(snapRationalDrawingPoint(5.6, -5.6), { x: 5.5, y: -5.5 })
  for (const x of [-5.5, 5.5]) for (const y of [-5.5, 5.5]) assert.ok(isRationalDrawingPoint({ x, y }))
  for (const [x, y] of [[5.64, 0], [0, -5.64], [NaN, 1], [1, Infinity]]) assert.equal(snapRationalDrawingPoint(x, y), null)
})

test('drawing grades asymptotes and any distinct four points per branch', () => {
  const p = { type: RATIONAL_CATEGORY, variant: RATIONAL_DRAW, b: 0, c: 0 }
  const good = { stage: 'points', asymptotes: { vertical: 0, horizontal: 0 }, points: [-4, -2, -1, -0.5, 0.5, 1, 2, 4].map(x => ({ x, y: 1 / x })) }
  assert.ok(validateRationalInput(good, p).isCorrect)
  for (const asymptotes of [{ vertical: -0.5, horizontal: 0 }, { vertical: 0, horizontal: -0.5 }]) {
    const result = validateRationalInput({ ...good, asymptotes, points: good.points.map(point => point.x === -0.5 ? { ...point, x: -0.75 } : point) }, p)
    assert.ok(result.valid)
    assert.ok(!result.isCorrect)
  }
  const wrongPoint = { ...good, points: good.points.map((point, i) => i === 0 ? { ...point, y: 0 } : point) }
  assert.ok(validateRationalInput(wrongPoint, p).valid)
  assert.ok(!validateRationalInput(wrongPoint, p).isCorrect)
  for (const points of [[], good.points.slice(0, 7), [good.points[0], good.points[0], ...good.points.slice(2)], [{ x: -3, y: -0.5 }, ...good.points.slice(0, 7)], [...good.points.slice(0, 7), { x: 5.75, y: 0.5 }]]) {
    assert.ok(!validateRationalInput({ ...good, points }, p).valid)
  }
  const saved = normalizePracticeAnswers([{ ...p, correct: formatRationalTerm(p), user: JSON.stringify(good), isCorrect: true }]).answers[0]
  assert.deepEqual(JSON.parse(saved.submittedAnswer.value), good)
  assert.ok(formatRationalAnswer(saved.submittedAnswer.value).includes('Asymptoten: x = 0; y = 0'))
  assert.ok(formatRationalAnswer(saved.submittedAnswer.value).includes('(4 | 0,25)'))
  assert.ok(formatProblem({ ...p, correct: formatRationalTerm(p), user: saved.submittedAnswer.value }).includes('Punkte:'))
})


test('drawing accepts extra points on either side and grades every submitted point', () => {
  const p = { type: RATIONAL_CATEGORY, variant: RATIONAL_DRAW, b: 0, c: 0 }
  const points = [-4, -2, -1, -0.5, -0.25, 0.5, 1, 2, 4].map(x => ({ x, y: 1 / x }))
  const input = { asymptotes: { vertical: 0, horizontal: 0 }, points }
  assert.ok(validateRationalInput(input, p).isCorrect)
  input.points = [...points, { x: 0.25, y: 4 }]
  assert.ok(validateRationalInput(input, p).isCorrect)
  input.points = [...points, { x: 0.25, y: 3 }]
  assert.ok(validateRationalInput(input, p).valid)
  assert.ok(!validateRationalInput(input, p).isCorrect)
  input.points = [...points, { x: 0, y: 3 }]
  assert.ok(!validateRationalInput(input, p).valid)
})


test('drawing accepts and reports points on the outer border', () => {
  const p = { variant: RATIONAL_DRAW, b: -1.5, c: 0 }
  const points = getRationalSolutionPoints(p)
  const input = { asymptotes: { vertical: 1.5, horizontal: 0 }, points: [...points.filter(p => p.x !== 5.5), { x: 5.5, y: 0.25 }] }
  assert.ok(validateRationalInput(input, p).isCorrect)
  assert.ok(formatRationalAnswer(input).includes('(5,5 | 0,25)'))
})
