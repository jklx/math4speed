import React, { useEffect, useLayoutEffect, useRef } from 'react'

const PERIOD_MARKER = '\u2063'

function normalizePeriodicNotation(value) {
  return String(value).replace(/\((\d+)\)/g, (_, period) => (
    `${PERIOD_MARKER}${period}`
  ))
}

function readDecimalEditorValue(editor) {
  return Array.from(editor.childNodes).map(node => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent || ''
    const text = node.textContent || ''
    return node.classList.contains('decimal-period-digit') ? `${PERIOD_MARKER}${text}` : text
  }).join('')
}

function renderDecimalEditor(editor, rawValue) {
  editor.replaceChildren()
  const markerIndex = rawValue.indexOf(PERIOD_MARKER)
  if (markerIndex < 0) {
    editor.append(document.createTextNode(rawValue))
    return
  }
  const base = rawValue.slice(0, markerIndex)
  const period = rawValue.slice(markerIndex + 1)
  editor.append(document.createTextNode(base))
  const periodSpan = document.createElement('span')
  periodSpan.className = 'decimal-period-digit'
  periodSpan.textContent = period
  editor.append(periodSpan)
}

function getEditorSelection(editor) {
  const selection = window.getSelection()
  if (!selection?.rangeCount || !editor.contains(selection.anchorNode)) return null
  const range = selection.getRangeAt(0)
  const startRange = range.cloneRange()
  startRange.selectNodeContents(editor)
  startRange.setEnd(range.startContainer, range.startOffset)
  const endRange = range.cloneRange()
  endRange.selectNodeContents(editor)
  endRange.setEnd(range.endContainer, range.endOffset)
  return { start: startRange.toString().length, end: endRange.toString().length }
}

function setEditorCaret(editor, offset) {
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT)
  let remaining = offset
  let node = walker.nextNode()
  while (node) {
    if (remaining <= node.textContent.length) {
      const range = document.createRange()
      range.setStart(node, remaining)
      range.collapse(true)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      return
    }
    remaining -= node.textContent.length
    node = walker.nextNode()
  }
}

export default function DecimalInput({ value = '', onChange, onEnter, readOnly = false, disabled = false, autoFocus = true, label = 'Dezimalbruch' }) {
  value = normalizePeriodicNotation(value)
  const blocked = readOnly || disabled
  const decimalRef = useRef(null)
  const pendingCursorRef = useRef(null)

  useLayoutEffect(() => {
    if (!decimalRef.current) return
    const editor = decimalRef.current
    if (readDecimalEditorValue(editor) === value) return
    renderDecimalEditor(editor, value)
    const cursor = pendingCursorRef.current
    if (cursor != null && document.activeElement === editor) {
      setEditorCaret(editor, Math.min(cursor, value.replaceAll(PERIOD_MARKER, '').length))
    }
    pendingCursorRef.current = null
  }, [value])

  useEffect(() => {
    if (autoFocus && !blocked) decimalRef.current?.focus()
  }, [autoFocus, blocked])

  const commitDecimalValue = (nextValue, cursor) => {
    const normalized = normalizePeriodicNotation(nextValue)
    pendingCursorRef.current = cursor
    onChange?.(normalized)
  }
  const decimalKey = event => {
    if (blocked) { event.preventDefault(); return }
    if (event.key === 'Enter') { event.preventDefault(); onEnter?.(); return }
    if (event.isTrusted) return
    const selection = getEditorSelection(event.currentTarget)
    if (!selection) return
    const rawIndex = position => {
      let visible = 0
      for (let i = 0; i < value.length; i++) {
        if (value[i] === PERIOD_MARKER) continue
        if (visible === position) return i
        visible++
      }
      return value.length
    }
    const start = rawIndex(selection.start)
    const end = rawIndex(selection.end)
    if (/^[0-9,().]$/.test(event.key)) {
      event.preventDefault()
      commitDecimalValue(value.slice(0, start) + event.key + value.slice(end), selection.start + 1)
    }
    if (event.key === 'Backspace') {
      event.preventDefault()
      const deleteFrom = start === end ? Math.max(0, start - 1) : start
      commitDecimalValue(value.slice(0, deleteFrom) + value.slice(end), Math.max(0, selection.start - 1))
    }
  }
  const handleDecimalInput = event => {
    const selection = getEditorSelection(event.currentTarget)
    commitDecimalValue(readDecimalEditorValue(event.currentTarget), selection?.start ?? value.length)
  }

  return <div ref={decimalRef} className={`math-input fake-input answer-input decimal-rich-input${disabled ? ' fake-input--disabled' : ''}`} contentEditable={!blocked} inputMode="none" suppressContentEditableWarning onInput={handleDecimalInput} onKeyDown={decimalKey} role="textbox" aria-label={label} aria-readonly={blocked} />
}
