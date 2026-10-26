import assert from 'node:assert/strict'
import { before, after, test } from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server, Input, FormattedRootText, FractionExpression
before(async () => {
  server = await createServer({ configLoader: 'runner', optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true } })
  Input = (await server.ssrLoadModule('/src/AlgebraicInput.jsx')).default
  FormattedRootText = (await server.ssrLoadModule('/src/components/FormattedRootText.jsx')).default
  FractionExpression = (await server.ssrLoadModule('/src/components/FractionExpression.jsx')).default
})
after(async () => { await server?.close() })

test('multi-digit exponents are entirely inside the superscript', () => {
  const html = renderToStaticMarkup(React.createElement(Input, { value: 'x^12+3x^10', readOnly: true }))
  assert.match(html, /<msup[^>]*><mrow>.*?<\/mrow><mrow><mn[^>]*>12<\/mn><\/mrow><\/msup>/)
  assert.match(html, /<msup[^>]*><mrow>.*?<\/mrow><mrow><mn[^>]*>10<\/mn><\/mrow><\/msup>/)
})

test('decimal numbers, minus and variables use their corresponding math tokens', () => {
  const html = renderToStaticMarkup(React.createElement(Input, { value: '3,5x−2,25', readOnly: true }))
  assert.match(html, /<mn[^>]*>3,5<\/mn>/)
  assert.match(html, /<mn[^>]*>2,25<\/mn>/)
  assert.match(html, /<mo[^>]*>−<\/mo>/)
  assert.match(html, /<mi[^>]*class="math-variable"[^>]*>x<\/mi>/)
})

test('root variables are marked without turning surrounding prose into math', () => {
  const html = renderToStaticMarkup(React.createElement(FormattedRootText, null, 'Text: √(25x^6) = 5|x^3|'))
  assert.ok(html.includes('Text: '))
  assert.equal((html.match(/class="math-variable"/g) ?? []).length, 2)
  assert.equal((html.match(/<sup>/g) ?? []).length, 2)
})

test('fractions stack numerator and denominator while preserving source indexes', () => {
  const html = renderToStaticMarkup(React.createElement(FractionExpression, { value: '-12/34x+1/2' }))
  assert.equal((html.match(/class="fraction-expression__fraction"/g) ?? []).length, 2)
  assert.match(html, /data-caret-start="1" data-caret-end="2"[^>]*>1/)
  assert.match(html, /data-caret-start="4" data-caret-end="5"[^>]*>3/)
  assert.ok(!html.includes('root-input-cursor'))
})

test('fraction cursor stays in its numerator or denominator, including unfinished input', () => {
  for (const [cursorIndex, expectedPart] of [[1, 'numerator'], [3, 'numerator'], [4, 'denominator'], [5, 'denominator'], [6, 'denominator']]) {
    const html = renderToStaticMarkup(React.createElement(FractionExpression, { value: '-12/34x', cursorIndex, showCursor: true }))
    assert.equal((html.match(/class="root-input-cursor"/g) ?? []).length, 1)
    const cursor = html.indexOf('class="root-input-cursor"')
    assert.equal(cursor > html.indexOf('class="fraction-expression__denominator"'), expectedPart === 'denominator')
  }
  const html = renderToStaticMarkup(React.createElement(FractionExpression, { value: '1/', cursorIndex: 2, showCursor: true }))
  assert.ok(!html.includes('□'))
  assert.equal((html.match(/class="root-input-cursor"/g) ?? []).length, 1)
})

test('binary plus and minus get spacing while unary signs stay attached', () => {
  for (const [value, count] of [['-2x-3', 1], ['x+(-2)', 1], ['x/-2 + 1', 1], ['(-x+3)/2', 1], ['f(x)=-x', 0], ['x--2', 1], ['−1/2x+−3', 1]]) {
    const html = renderToStaticMarkup(React.createElement(FractionExpression, { value }))
    assert.equal((html.match(/class="fraction-expression__operator"/g) ?? []).length, count, value)
  }
})

test('fraction cursor can sit on the baseline after the denominator', () => {
  const html = renderToStaticMarkup(React.createElement(FractionExpression, { value: '1/24x', cursorIndex: 4, showCursor: true, cursorOutside: true }))
  assert.equal((html.match(/class="root-input-cursor"/g) ?? []).length, 1)
  assert.ok(html.indexOf('class="root-input-cursor"') > html.indexOf('data-caret-affinity="outside" class="fraction-expression__anchor"'))
})

test('the fraction bar groups the denominator without visible outer parentheses', () => {
  const html = renderToStaticMarkup(React.createElement(FractionExpression, { value: '1/(x+2)-3', cursorIndex: 6, showCursor: true }))
  const denominator = html.slice(html.indexOf('class="fraction-expression__denominator"'), html.indexOf('data-caret-affinity="outside" class="fraction-expression__anchor"'))
  assert.ok(!denominator.includes('>(</span>') && !denominator.includes('>)</span>'))
  assert.ok(denominator.includes('>x</span>') && denominator.includes('>2</span>'))
  assert.equal((denominator.match(/class="root-input-cursor"/g) ?? []).length, 1)
  const nested = renderToStaticMarkup(React.createElement(FractionExpression, { value: '1/(2*(x+1))' }))
  assert.equal((nested.match(/>\(<\/span>/g) ?? []).length, 1)
  assert.equal((nested.match(/>\)<\/span>/g) ?? []).length, 1)
})
