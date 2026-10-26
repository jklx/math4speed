export function getFractionInputRanges(value) {
  const text = String(value)
  const pattern = /(\([^()]+\)|\d+(?:[.,]\d*)?|[a-zA-Z]|□)\s*\/\s*/g
  const ranges = []
  let match
  while ((match = pattern.exec(text))) {
    const start = match.index, denominatorStart = pattern.lastIndex
    let end = denominatorStart
    if (/[+−-]/.test(text[end] ?? '')) end++
    let complete = true
    if (text[end] === '(') {
      let depth = 0
      do {
        if (text[end] === '(') depth++
        if (text[end] === ')') depth--
        end++
      } while (depth > 0 && end < text.length)
      complete = depth === 0
    } else {
      const atom = text.slice(end).match(/^(?:\d+(?:[.,]\d*)?|[a-zA-Z]|□)/)
      if (atom) end += atom[0].length
    }
    const denominator = text.slice(denominatorStart, end)
    ranges.push({ start, end, numeratorEnd: start + match[1].length,
      slash: start + match[0].indexOf('/'), denominatorStart,
      hasDenominator: complete && /[\da-zA-Z]/.test(denominator) && !denominator.includes('□') })
    pattern.lastIndex = end
  }
  return ranges
}
export function fractionEndsAt(value, index) {
  return getFractionInputRanges(value).some(range => range.end === index && range.hasDenominator)
}
function denominatorContentEnd(value, range) {
  const denominator = value.slice(range.denominatorStart, range.end)
  if (!/^[+−-]?\(/.test(denominator) || !denominator.endsWith(')')) return range.end
  let depth = 0
  for (const char of denominator) depth += char === '(' ? 1 : char === ')' ? -1 : 0
  return depth === 0 ? range.end - 1 : range.end
}
export function normalizeFractionCursor(value, index, outside = false) {
  if (outside) return index
  const ranges = getFractionInputRanges(value)
  if (ranges.some(range => range.denominatorStart === index && value[index] === '(')) return index + 1
  const range = ranges.find(range => range.end === index)
  return range ? denominatorContentEnd(value, range) : index
}
export function moveFractionCursor(value, index, outside, direction) {
  const ranges = getFractionInputRanges(value)
  const boundary = ranges.find(range => index === range.end || index === denominatorContentEnd(value, range))
  if (boundary && direction > 0 && !outside) return { index: boundary.end, outside: true }
  if (boundary && direction < 0 && outside) return { index: denominatorContentEnd(value, boundary), outside: false }
  let next = Math.max(0, Math.min(value.length, index + direction))
  if (ranges.some(range => range.denominatorStart === next && value[next] === '(')) next += direction
  if (next === index) return { index, outside }
  return { index: next, outside: direction < 0 && ranges.some(range => range.end === next) }
}

// Empty slots retain the fraction boundary so following variables never become its denominator.
export function deleteFractionAtCursor(value, cursor, key) {
  const target = key === 'Backspace' ? cursor - 1 : cursor
  for (const range of getFractionInputRanges(value)) {
    const part = target >= range.start && target < range.numeratorEnd ? [range.start, range.numeratorEnd]
      : target >= range.denominatorStart && target < range.end ? [range.denominatorStart, range.end] : null
    if (!part) continue
    const [start, end] = part
    const remaining = value.slice(start, target) + value.slice(target + 1, end)
    if (value[target] !== '□' && !/^[+−-]?$/.test(remaining)) return null
    const replacement = value[target] === '□' ? value.slice(start, end) : remaining + '□'
    return { value: value.slice(0, start) + replacement + value.slice(end), cursor: start + replacement.indexOf('□') }
  }
  return null
}
export function insertFractionAtCursor(value, cursor, text, outside = false) {
  cursor = normalizeFractionCursor(value, cursor, outside)
  const slot = value[cursor] === '□' ? cursor : !outside && value[cursor - 1] === '□' ? cursor - 1 : -1
  if (slot < 0) {
    if (!outside) {
      const range = getFractionInputRanges(value).find(range => cursor >= range.denominatorStart && cursor <= range.end)
      if (range) {
        const denominator = value.slice(range.denominatorStart, range.end)
        const next = value.slice(range.denominatorStart, cursor) + text + value.slice(cursor, range.end)
        const simpleAtom = /^[+−-]?(?:\d+(?:[.,]\d*)?|[a-zA-Z]|□)$/.test(next)
        if (!/^[+−-]?\(/.test(denominator) && !simpleAtom && !(denominator === '' && text === '(')) {
          return { value: value.slice(0, range.denominatorStart) + '(' + next + ')' + value.slice(range.end), cursor: cursor + text.length + 1 }
        }
      }
    }
    return { value: value.slice(0, cursor) + text + value.slice(cursor), cursor: cursor + text.length }
  }
  const replacement = /^[+−-]$/.test(text) ? text + '□' : text
  return { value: value.slice(0, slot) + replacement + value.slice(slot + 1), cursor: slot + text.length }
}
