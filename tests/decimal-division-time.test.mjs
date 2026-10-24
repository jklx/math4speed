import assert from 'node:assert/strict'
import { before, after, test } from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { createStopwatch } from '../src/utils/countdown.js'
import { getSingleTaskRating } from '../src/utils/singleTaskRating.js'
import { generateProblems } from '../src/problems/generators.js'

test('Zeitbewertung trifft alle Grenzen und zieht bei Korrektur genau einen Stern ab', () => {
  for (const [seconds, expected] of [[0, 5], [180, 5], [181, 4], [220, 4], [221, 3], [260, 3], [261, 2], [300, 2], [301, 1], [900, 1]]) {
    assert.equal(getSingleTaskRating({ correctCount: 1, elapsedSeconds: seconds }).stars, expected)
    assert.equal(getSingleTaskRating({ correctCount: 1, elapsedSeconds: seconds, correctionUsed: true }).stars, expected - 1)
  }
  assert.equal(getSingleTaskRating({ correctCount: 0, elapsedSeconds: 60 }).stars, 0)
  assert.equal(getSingleTaskRating({ correctCount: 1 }).stars, 0)
})

test('Zeitmessung beginnt nach dem Countdown, läuft über fünf Minuten hinaus und stoppt bei Abgabe', () => {
  let now = 1000
  const clock = createStopwatch(() => now, 4000)
  assert.equal(clock.elapsedSeconds(), 0)
  now = 4000
  assert.equal(clock.elapsedSeconds(), 0)
  now += 301001
  assert.equal(clock.elapsedSeconds(), 302)
  assert.equal(clock.remainingSeconds(), 1)
  clock.pause()
  now += 99999
  assert.equal(clock.elapsedSeconds(), 302)
})

let server, categories, AttemptCards, AssignmentPolicyEditor
before(async () => {
  server = await createServer({ configLoader: 'runner', optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true } })
  categories = await server.ssrLoadModule('/src/utils/categories.js')
  AttemptCards = (await server.ssrLoadModule('/src/AssignmentAttempts.jsx')).AttemptCards
  AssignmentPolicyEditor = (await server.ssrLoadModule('/src/AssignmentPolicyEditor.jsx')).default
})
after(async () => { await server?.close() })

test('gespeicherte Versuche und Sterneziele berücksichtigen Zeit und Korrekturabzug', () => {
  const assignment = { category: 'dezimaldivision', policy: { goal: { type: 'rating', value: 5 } } }
  const direct = { correctCount: 1, durationSeconds: 180, correctionUsed: false }
  const corrected = { correctCount: 1, durationSeconds: 180, correctionUsed: true }
  assert.equal(categories.getCategoryAttemptRating(assignment.category, direct).stars, 5)
  assert.equal(categories.getCategoryAttemptRating(assignment.category, corrected).stars, 4)
  assert.equal(categories.getAssignmentGoalProgress(assignment, [corrected]).achieved, false)
  assert.equal(categories.getAssignmentGoalProgress(assignment, [corrected, direct]).achieved, true)
  assert.equal(categories.getAssignmentGoalProgress(assignment, []).achieved, false)
  const teacherAttempt = { correctCount: 1, answers: [{ isCorrect: true, elapsedSeconds: 230, correctionUsed: true }] }
  assert.equal(categories.getCategoryAttemptRating(assignment.category, teacherAttempt).stars, 2)
  assert.equal(categories.getCategoryAttemptRating('einmaleins', { correctCount: 40 }).stars, 5)
})

test('Lehrer- und Schülerdarstellung verwenden die Zeitbewertung statt Anzahlgrenzen', () => {
  for (const category of ['dezimaldivision', 'schriftlich-multiply', 'schriftlich-divide']) {
  const html = renderToStaticMarkup(React.createElement(AttemptCards, {
    assignment: { category }, attempts: [{ id: 1, completedAt: '2026-10-23T10:00:00Z', correctCount: 1, wrongCount: 0, durationSeconds: 180, correctionUsed: true }],
  }))
  assert.match(html, /4 von 5 Sternen/)
  assert.match(html, /3:00 Min/)
  assert.match(html, /einmal korrigiert/)
  const policy = renderToStaticMarkup(React.createElement(AssignmentPolicyEditor, { category, value: {}, onChange() {} }))
  assert.match(policy, /aria-label="5 Sterne bis Sekunden"[^>]*value="180"/)
  assert.match(policy, /aria-label="2 Sterne bis Sekunden"[^>]*value="300"/)
  assert.match(policy, /★★★★★/)
  assert.doesNotMatch(policy, /Vorgaben der Kategorie|Gelöschte Versuche/)
  assert.doesNotMatch(policy, /Richtige Antworten pro Versuch/)
  }
})

test('Mal und Geteilt erzeugen eine Aufgabe und bewerten Zeit und Korrektur wie die Dezimaldivision', () => {
  for (const category of ['schriftlich-multiply', 'schriftlich-divide']) {
    assert.equal(generateProblems(50, category).length, 1)
    assert.equal(generateProblems(0, category).length, 0)
    assert.equal(categories.getCategoryProblemCount(category), 1)
    assert.equal(categories.getCategoryAttemptRating(category, { correctCount: 1, elapsedSeconds: 180 }).stars, 5)
    assert.equal(categories.getCategoryAttemptRating(category, { correctCount: 1, elapsedSeconds: 300, correctionUsed: true }).stars, 1)
    assert.equal(categories.getCategoryAttemptRating(category, { correctCount: 0, elapsedSeconds: 30 }).stars, 0)
  }
  for (const category of ['schriftlich-add', 'schriftlich-subtract']) {
    assert.equal(generateProblems(10, category).length, 10)
    assert.equal(categories.isTimeRatedCategory(category), false)
    assert.equal(categories.getCategoryAttemptRating(category, 8).stars, 5)
  }
})


test('eigene Zeitgrenzen gelten an allen Grenzen einschließlich Korrekturabzug', () => {
  const limits = [60, 90, 120, 150]
  for (const [seconds, stars] of [[0, 5], [60, 5], [61, 4], [90, 4], [91, 3], [120, 3], [121, 2], [150, 2], [151, 1]]) {
    assert.equal(getSingleTaskRating({ correctCount: 1, elapsedSeconds: seconds }, limits).stars, stars)
    assert.equal(getSingleTaskRating({ correctCount: 1, elapsedSeconds: seconds, correctionUsed: true }, limits).stars, stars - 1)
  }
  assert.equal(getSingleTaskRating({ correctCount: 0, elapsedSeconds: 30 }, limits).stars, 0)
})

test('eigene Zeitgrenzen gelten für gespeicherte Versuche, Ziele und alle Zeitkategorien', () => {
  for (const category of ['dezimaldivision', 'schriftlich-multiply', 'schriftlich-divide']) {
    const assignment = { category, policy: { goal: { type: 'rating', value: 5 }, ratingThresholds: [60, 90, 120, 150] } }
    const attempt = { id: 1, completedAt: '2026-10-23T10:00:00Z', correctCount: 1, durationSeconds: 100 }
    assert.deepEqual(categories.getCategoryRatingThresholds(category), [180, 220, 260, 300])
    assert.equal(categories.getCategoryAttemptRating(category, attempt, assignment.policy.ratingThresholds).stars, 3)
    assert.equal(categories.getAssignmentGoalProgress(assignment, [attempt]).achieved, false)
    assert.equal(categories.getAssignmentGoalProgress(assignment, [{ ...attempt, durationSeconds: 60 }]).achieved, true)
    const html = renderToStaticMarkup(React.createElement(AttemptCards, { assignment, attempts: [attempt] }))
    assert.match(html, /3 von 5 Sternen/)
    const policy = renderToStaticMarkup(React.createElement(AssignmentPolicyEditor, { category, value: assignment.policy, onChange() {} }))
    assert.match(policy, /aria-label="5 Sterne bis Sekunden"[^>]*value="60"/)
  }
})
