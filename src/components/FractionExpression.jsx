import React from 'react'
import { getFractionInputRanges } from '../utils/fractionInput'

// Source positions stay intact: typing, deleting and clicking edit the original a/b text.
export default function FractionExpression({ value, cursorIndex = 0, showCursor = false, cursorOutside = false }) {
  const text = String(value ?? '')
  const cursor = Math.max(0, Math.min(cursorIndex, text.length))
  let cursorRendered = false
  const caret = index => {
    if (!showCursor || cursor !== index || cursorRendered) return null
    cursorRendered = true
    return <span key={`cursor-${index}`} className="root-input-cursor" aria-hidden="true" />
  }
  const anchor = (index, affinity = 'inside') => <span key={`anchor-${index}`} data-caret-start={index} data-caret-end={index} data-caret-affinity={affinity} className="fraction-expression__anchor" aria-hidden="true" />
  const fragment = (start, end, includeEnd = false, affinity = 'outside') => {
    const result = []
    for (let i = start; i < end; i++) {
      result.push(caret(i))
      const binaryOperator = /[+−-]/.test(text[i]) && /[\da-zA-Z)\]]/.test(text.slice(0, i).trimEnd().at(-1) ?? '')
      result.push(<span key={i} data-caret-start={i} data-caret-end={i + 1} data-caret-affinity={affinity}
        className={binaryOperator ? 'fraction-expression__operator' : undefined}
        style={binaryOperator ? { paddingLeft: /\s/.test(text[i - 1] ?? '') ? 0 : undefined, paddingRight: /\s/.test(text[i + 1] ?? '') ? 0 : undefined } : undefined}
      >{text[i] === '□' ? '\u200b' : text[i].replace('-', '−')}</span>)
    }
    if (includeEnd) result.push(caret(end))
    return result
  }
  const parts = []
  let position = 0
  for (const { start, end, numeratorEnd, slash, denominatorStart } of getFractionInputRanges(text)) {
    parts.push(...fragment(position, start))
    // Render numerator before denominator so a cursor at the slash stays above the bar.
    const numerator = <span className="fraction-expression__numerator">
      {fragment(start, numeratorEnd, false, 'inside')}{anchor(numeratorEnd)}
      {cursor >= numeratorEnd && cursor <= slash && caret(cursor)}
    </span>
    let contentStart = denominatorStart, contentEnd = end
    if (text[denominatorStart] === '(') {
      contentStart++
      let depth = 0
      for (let i = denominatorStart; i < end; i++) depth += text[i] === '(' ? 1 : text[i] === ')' ? -1 : 0
      if (depth === 0 && text[end - 1] === ')') contentEnd--
    }
    const denominator = <span className="fraction-expression__denominator">
      {anchor(contentStart)}{cursor > slash && cursor < contentStart && caret(cursor)}
      {fragment(contentStart, contentEnd, !cursorOutside, 'inside')}{anchor(contentEnd)}
      {!cursorOutside && cursor > contentEnd && cursor <= end && caret(cursor)}
    </span>
    parts.push(<span key={`fraction-${start}`} className="fraction-expression__fraction">{numerator}{denominator}</span>)
    parts.push(anchor(end, 'outside'))
    if (cursorOutside) parts.push(caret(end))
    position = end
  }
  parts.push(...fragment(position, text.length, true))
  return <span className="fraction-expression" role="math" aria-label={text.replace(/□/g, 'leeres Feld')}>{parts}</span>
}
