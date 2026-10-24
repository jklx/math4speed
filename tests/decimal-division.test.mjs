import assert from 'node:assert/strict'
import { before, after, test } from 'node:test'
import { createRequire } from 'node:module'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { createDecimalDivisionProblem, validateDecimalDivision, DECIMAL_DIVISORS } from '../src/problems/decimalDivision.js'
import { generateDezimalbruecheProblems, generateDecimalDivisionProblems, generateProblems } from '../src/problems/generators.js'
import { reduceDecimalFraction } from '../src/problems/decimalFractions.js'

const require = createRequire(import.meta.url)
const { sanitizeActivitySettings } = require('../server/activitySettings.js')
const { normalizePracticeAnswers } = require('../server/practiceAnswers.js')
const { formatProblem } = require('../server/pdfReport.js')

test('kurze Perioden werden exakt dargestellt, einschließlich Vorperiode und Nullen', () => {
  for (const [n, d, correct] of [[1, 11, '0,(09)'], [1, 12, '0,08(3)'], [5, 12, '0,41(6)'], [1, 37, '0,(027)'], [13, 12, '1,08(3)']]) {
    const problem = createDecimalDivisionProblem(n, d)
    assert.equal(problem.correct, correct)
    assert.equal(problem.roundingPlaces, null)
    const snapshot = { digits: problem.correctDigits.map(String), quotientDecimalIndex: problem.quotientDecimalIndex }
    assert.equal(validateDecimalDivision(snapshot, correct, problem).isCorrect, true)
    assert.equal(validateDecimalDivision(snapshot, '', problem).valid, false)
    assert.equal(validateDecimalDivision(snapshot, '0,(1)', problem).isCorrect, false)
  }
})

test('lange Perioden werden mit einer zusätzlichen Nachkommastelle berechnet und korrekt gerundet', () => {
  for (const [n, d, places, correct] of [[1, 7, 2, '0,14'], [1, 7, 3, '0,143'], [1, 13, 3, '0,077'], [1, 17, 2, '0,06'], [18, 19, 2, '0,95'], [15, 7, 3, '2,143']]) {
    const problem = createDecimalDivisionProblem(n, d, places)
    assert.equal(problem.correct, correct)
    assert.equal(problem.workPlaces, places + 1)
    assert.equal(problem.correctDigits.length, problem.quotientDecimalIndex + places + 1)
    const snapshot = { digits: problem.correctDigits.map(String), quotientDecimalIndex: problem.quotientDecimalIndex }
    assert.equal(validateDecimalDivision(snapshot, correct, problem).isCorrect, true)
    assert.equal(validateDecimalDivision(snapshot, '9,99', problem).isCorrect, false)
    assert.equal(validateDecimalDivision({ digits: [] }, correct, problem).isCorrect, false)
  }
})

test('leere Quotientenziffern können insbesondere bei führenden Nullen keine richtige Antwort ergeben', () => {
  const problem = createDecimalDivisionProblem(1, 11)
  const digits = problem.correctDigits.map(String)
  digits[0] = ''
  assert.equal(validateDecimalDivision({ digits }, '0,(09)', problem).isCorrect, false)
  assert.equal(validateDecimalDivision({ digits: [] }, '', problem).valid, false)
})

test('das Komma muss im Rechenraster selbst an der richtigen Stelle gesetzt werden', () => {
  const problem = createDecimalDivisionProblem(1, 12)
  const snapshot = { digits: problem.correctDigits.map(String) }
  for (const quotientDecimalIndex of [undefined, null, 2, 3, 4]) {
    assert.equal(validateDecimalDivision({ ...snapshot, quotientDecimalIndex }, problem.correct, problem).isCorrect, false)
  }
  assert.equal(validateDecimalDivision({ ...snapshot, quotientDecimalIndex: 1 }, problem.correct, problem).isCorrect, true)
})

test('Runden über den Rest ist ohne zusätzliche Nachkommastelle möglich', () => {
  const problem = createDecimalDivisionProblem(1, 7, 2)
  const digits = problem.correctDigits.map(String)
  digits[digits.length - 1] = ''
  const snapshot = { digits, quotientDecimalIndex: problem.quotientDecimalIndex }
  assert.equal(validateDecimalDivision(snapshot, '0,14', problem).isCorrect, true)
  assert.equal(validateDecimalDivision(snapshot, '0,15', problem).isCorrect, false)
  digits[digits.length - 1] = '9'
  assert.equal(validateDecimalDivision(snapshot, '0,14', problem).isCorrect, false)
  digits[digits.length - 1] = ''
  digits[digits.length - 2] = ''
  assert.equal(validateDecimalDivision(snapshot, '0,14', problem).isCorrect, false)
})

test('alle schriftlichen Rechenschritte sind arithmetisch und positionsgetreu', () => {
  for (const denominator of DECIMAL_DIVISORS) for (let numerator = 1; numerator < denominator * 2; numerator++) {
    const problem = createDecimalDivisionProblem(numerator, denominator, 3)
    assert.equal(problem.divisionSteps.length, problem.correctDigits.length)
    problem.divisionSteps.forEach((step, index) => {
      assert.equal(step.product, problem.correctDigits[index] * denominator)
      assert.equal(step.partial - step.product, step.remainder)
      assert.ok(step.remainder >= 0 && step.remainder < denominator)
      if (index > 0) {
        const previous = problem.divisionSteps[index - 1]
        const dividendText = `${numerator}${'0'.repeat(problem.workPlaces)}`
        assert.equal(step.partial, previous.remainder * 10 + Number(dividendText[step.endIndex]))
      }
    })
  }
})

test('neue Aufgaben sind separat auswählbar und enthalten keine bekannten oder endlichen Brüche', () => {
  const problems = generateDecimalDivisionProblems(200)
  assert.equal(problems.length, 200)
  assert.ok(problems.some(problem => problem.roundingPlaces === 2))
  assert.ok(problems.some(problem => problem.roundingPlaces === 3))
  assert.ok(problems.some(problem => problem.roundingPlaces === null))
  for (const problem of problems) {
    assert.equal(problem.variant, 'written-division')
    assert.equal(problem.direction, 'fraction-to-decimal')
    assert.ok(DECIMAL_DIVISORS.includes(problem.denominator))
    assert.equal(reduceDecimalFraction(problem.numerator, problem.denominator), `${problem.numerator}/${problem.denominator}`)
    assert.ok(![2, 3, 4, 5, 6, 8, 9].includes(problem.denominator))
    let remaining = problem.denominator
    while (remaining % 2 === 0) remaining /= 2
    while (remaining % 5 === 0) remaining /= 5
    assert.notEqual(remaining, 1)
  }
  assert.ok(generateDezimalbruecheProblems(50).every(problem => problem.variant !== 'written-division'))
  assert.equal(generateProblems(100, 'dezimaldivision').length, 1)
  assert.equal(generateProblems(0, 'dezimaldivision').length, 0)
  assert.deepEqual(sanitizeActivitySettings('dezimaldivision', {}), {})
  assert.equal(sanitizeActivitySettings('dezimalbrueche', {}).decimalWrittenDivision, undefined)
  assert.ok(generateDezimalbruecheProblems(50, { decimalWrittenDivision: true }).every(problem => problem.variant !== 'written-division'))
})

test('Rechenraster und Rundungsvorgabe bleiben in gespeicherten Antworten und PDF erhalten', () => {
  const task = createDecimalDivisionProblem(1, 7, 2)
  const schriftlichSnapshot = { digits: task.correctDigits.map(String), quotientDecimalIndex: task.quotientDecimalIndex, divisionProducts: [['0']], divisionPartials: [['1', '0']] }
  const entry = { ...task, user: '0,14', isCorrect: true, schriftlichSnapshot, elapsedSeconds: 180, correctionUsed: true, firstAttempt: { user: '0,15', schriftlichSnapshot } }
  const stored = normalizePracticeAnswers([entry]).answers[0]
  assert.deepEqual(stored.task.divisionSteps, task.divisionSteps)
  assert.deepEqual(stored.submittedAnswer.schriftlichSnapshot, schriftlichSnapshot)
  assert.equal(stored.task.elapsedSeconds, 180)
  assert.equal(stored.task.correctionUsed, true)
  assert.equal(stored.task.firstAttempt.user, '0,15')
  assert.match(formatProblem(entry), /1\/7 ≈ 0,14/)
  assert.match(formatProblem(entry), /Hundertstel/)
})

let server, DecimalDivision, SchriftlicheDivision, AnswerReview
before(async () => {
  server = await createServer({ configLoader: 'runner', optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true } })
  DecimalDivision = (await server.ssrLoadModule('/src/DecimalDivision.jsx')).default
  SchriftlicheDivision = (await server.ssrLoadModule('/src/SchriftlicheDivision.jsx')).default
  AnswerReview = (await server.ssrLoadModule('/src/AnswerReview.jsx')).default
})
after(async () => { await server?.close() })

test('schriftliche Dezimaldivision zeigt keine angehängten Nullen oder Periodenstriche und verlangt ein eigenes Ergebnis', () => {
  const exact = createDecimalDivisionProblem(1, 12)
  const html = renderToStaticMarkup(React.createElement(DecimalDivision, { problem: exact, readOnly: true, showCorrect: true }))
  assert.doesNotMatch(html, /division-period|decimal-period-digit/)
  assert.match(html, /<div class="grid-cell digit">1<\/div><div class="grid-cell plus">:<\/div>/)
  assert.match(html, /aria-label="Ergebnis mit Periode"/)
  assert.match(html, /decimal-rich-input/)
  assert.ok(html.indexOf('aria-label="Ergebnis mit Periode"') < html.indexOf('schriftlich-grid division-grid'))
  assert.match(html, /<span class="division-comma">,<\/span>/)
  const empty = renderToStaticMarkup(React.createElement(DecimalDivision, { problem: exact }))
  assert.doesNotMatch(empty, /class="division-comma"/)
  assert.match(empty, /<span>=<\/span><div class="math-input fake-input answer-input decimal-rich-input"/)
  assert.doesNotMatch(html, /Gerundetes Ergebnis/)
  assert.match(html, /Ergebnisziffer 1/)
  const rounded = createDecimalDivisionProblem(1, 7, 3)
  const roundedHtml = renderToStaticMarkup(React.createElement(DecimalDivision, { problem: rounded, readOnly: true, showCorrect: true }))
  assert.match(roundedHtml, /Tausendstel/)
  assert.match(roundedHtml, /<strong>Runde auf Tausendstel\.<\/strong>/)
  assert.match(roundedHtml, /<span>≈<\/span><div class="math-input fake-input answer-input decimal-rich-input"/)
  assert.ok(roundedHtml.indexOf('aria-label="Gerundetes Ergebnis"') < roundedHtml.indexOf('schriftlich-grid division-grid'))
  assert.match(roundedHtml, /contenteditable="false"/)
  assert.doesNotMatch(roundedHtml, /division-period/)
  const review = renderToStaticMarkup(React.createElement(AnswerReview, { answer: { ...rounded, user: '0,143', isCorrect: true } }))
  assert.match(review, /answer-review-grid--written/)
  assert.match(review, /Richtige Lösung/)
})

test('leere Notizkästchen bleiben neutral, nur fehlende erforderliche Ergebnisziffern werden markiert', () => {
  const problem = createDecimalDivisionProblem(1, 7, 2)
  const html = renderToStaticMarkup(React.createElement(SchriftlicheDivision, {
    dividend: problem.numerator, divisor: problem.denominator,
    correctDigits: problem.correctDigits, divisionSteps: problem.divisionSteps,
    quotientDecimalIndex: problem.quotientDecimalIndex,
    requiredQuotientDigits: problem.quotientDecimalIndex + problem.roundingPlaces,
    review: true,
  }))
  const missing = [...html.matchAll(/class="digit-input[^"]* missing"/g)]
  assert.equal(missing.length, problem.quotientDecimalIndex + problem.roundingPlaces)
})

test('rechts vom letzten Rest kann bei der Dezimaldivision eine weitere Null heruntergeholt werden', () => {
  const problem = createDecimalDivisionProblem(1, 7, 2)
  const props = {
    dividend: problem.numerator, divisor: problem.denominator,
    correctDigits: problem.correctDigits, divisionSteps: problem.divisionSteps,
    review: true, showCorrect: true,
  }
  const finalInputs = extraProps => {
    const html = renderToStaticMarkup(React.createElement(SchriftlicheDivision, { ...props, ...extraProps }))
    const cols = Number(html.match(/grid-template-columns:repeat\((\d+),/)[1])
    const cells = [...html.matchAll(/<div class="grid-cell[^"]*">/g)].map(match => match.index)
    assert.equal(cells.length, cols * (problem.divisionSteps.length * 2 + 1))
    return cells.slice(-cols).map((start, index) => ({
      index, content: html.slice(start, cells.slice(-cols)[index + 1] ?? html.length),
    })).filter(cell => cell.content.includes('digit-input'))
  }
  const integerInputs = finalInputs({})
  const decimalInputs = finalInputs({ quotientDecimalIndex: problem.quotientDecimalIndex })
  assert.equal(decimalInputs.length, integerInputs.length + 1)
  assert.equal(decimalInputs[0].index, integerInputs[0].index)
  assert.equal(decimalInputs.at(-1).index, integerInputs.at(-1).index + 1)
  assert.match(decimalInputs.at(-1).content, />0<\/div>/)
})

test('Periodeneingabe prüft die Klammerposition und erhält die tatsächliche Eingabe', () => {
  const problem = createDecimalDivisionProblem(1, 12)
  const snapshot = { digits: problem.correctDigits.map(String), quotientDecimalIndex: problem.quotientDecimalIndex }
  for (const value of ['0,08(3)', ' 0,08(3) ', '0.08(3)']) {
    const result = validateDecimalDivision(snapshot, value, problem)
    assert.equal(result.isCorrect, true)
    assert.equal(result.parsed, value.trim())
  }
  const formatted = validateDecimalDivision(snapshot, '0,08\u20633', problem)
  assert.equal(formatted.isCorrect, true)
  assert.equal(formatted.parsed, '0,08(3)')
  for (const value of ['0,(083)', '0,0(83)', '0,083', '0,08()', '0,08(4)']) {
    assert.equal(validateDecimalDivision(snapshot, value, problem).isCorrect, false)
  }
})

test('ganzzahlige schriftliche Division bleibt ohne Komma und Periodenstrich', () => {
  const html = renderToStaticMarkup(React.createElement(SchriftlicheDivision, { dividend: 84, divisor: 7, correctDigits: [1, 2], divisionSteps: [{ partial: 8, product: 7, remainder: 1, endIndex: 0 }, { partial: 14, product: 14, remainder: 0, endIndex: 1 }], review: true, showCorrect: true }))
  assert.doesNotMatch(html, /division-period/)
  assert.equal((html.match(/aria-label="Ergebnisziffer/g) ?? []).length, 2)
})
