import React, { useState, useRef, useEffect } from 'react'
import { moveRootCursor, deleteRootAtCursor } from './utils/rootInput'
import { mathCursorPlacementFromPoint } from './utils/mathInputCursor'
import { fractionEndsAt, moveFractionCursor, deleteFractionAtCursor, insertFractionAtCursor, normalizeFractionCursor } from './utils/fractionInput'
import FractionExpression from './components/FractionExpression'

export default function AlgebraicInput({ value, onChange, onEnter, autoFocus, placeholder, className, style, readOnly, crossedOut, renderValue, ariaLabel, enableRoots = false, enableFractions = false, autoExitFraction = false }) {
  const inputRef = useRef(null)
  const [cursorPos, setCursorPos] = useState(String(value).length)
  const showError = crossedOut && String(value).trim().length > 0
  const [isFocused, setIsFocused] = useState(false)
  const [fractionOutside, setFractionOutside] = useState(false)
  const cursorPosRef = useRef(cursorPos)
  cursorPosRef.current = cursorPos
  // Stores the character for a pending dead key (e.g. '^' on German keyboard)
  const deadCharRef = useRef(null)
  // KeyboardLayoutMap for resolving dead key characters (Chrome/Edge only)
  const layoutMapRef = useRef(null)
  // Prevents keypress from double-inserting when keydown already handled a char
  const keydownInsertedRef = useRef(false)

  useEffect(() => {
    if (navigator.keyboard?.getLayoutMap) {
      navigator.keyboard.getLayoutMap().then(map => {
        layoutMapRef.current = map
      }).catch(() => {})
    }
  }, [])

  const insertRoot = () => {
    const cp = Math.min(cursorPosRef.current, value.length)
    onChange(value.slice(0, cp) + '√()' + value.slice(cp))
    setCursorPos(cp + 2)
    deadCharRef.current = null
    inputRef.current?.focus()
  }

  const insertChar = (char) => {
    if (enableRoots && char === '√') { insertRoot(); return }
    const mapped = char === '*' ? '·' : char
    const cp = cursorPosRef.current
    if (enableRoots && mapped === ')' && value[cp] === ')') {
      setCursorPos(cp + 1)
      return
    }
    // Convert the typed shortcut as soon as its opening parenthesis is entered.
    if (enableRoots && mapped === '(' && value.slice(Math.max(0, cp - 4), cp).toLowerCase() === 'sqrt') {
      const start = cp - 4
      onChange(value.slice(0, start) + '√(' + (value[cp] === ')' ? '' : ')') + value.slice(cp))
      setCursorPos(start + 2)
      return
    }
    const edit = enableFractions ? insertFractionAtCursor(value, cp, mapped, fractionOutside)
      : { value: value.slice(0, cp) + mapped + value.slice(cp), cursor: cp + mapped.length }
    const outside = enableFractions && autoExitFraction && fractionEndsAt(edit.value, edit.cursor)
    onChange(edit.value)
    setCursorPos(enableFractions ? normalizeFractionCursor(edit.value, edit.cursor, outside) : edit.cursor)
    setFractionOutside(outside)
  }

  const handleKeyDown = (e) => {
    keydownInsertedRef.current = false

    // If the browser is doing IME composition (e.g. Firefox with dead keys on
    // contenteditable), let compositionend handle it and clear our manual tracking.
    if (e.isComposing) {
      deadCharRef.current = null
      return
    }

    // Resolve a pending dead key: the next printable keydown carries the follow-up char.
    // On plain <div> elements browsers do NOT start composition for dead keys,
    // so we must stitch the dead char + the next char together here.
    if (deadCharRef.current !== null && e.key !== 'Dead') {
      const dead = deadCharRef.current
      deadCharRef.current = null
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
        insertChar(dead + e.key)
        keydownInsertedRef.current = true
        e.preventDefault()
        return
      }
      // Non-printable key after dead key (Enter, Arrow…): insert the dead char alone
      // then fall through to handle the non-printable key normally.
      insertChar(dead)
    }

    // Intercept dead keys (e.g. ^ on German keyboard fires key='Dead').
    // Use KeyboardLayoutMap if available, otherwise fall back to a code table.
    if (e.key === 'Dead') {
      const FALLBACK = { BracketLeft: '^', Backquote: '`', Equal: '´', Slash: '/' }
      const fromMap = layoutMapRef.current?.get(e.code)
      const char = (fromMap && fromMap !== 'Dead') ? fromMap : (FALLBACK[e.code] ?? null)
      deadCharRef.current = char
      e.preventDefault()
      return
    }

    if (e.key === 'Enter') { onEnter?.(); e.preventDefault(); return }
    if (enableFractions && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const next = moveFractionCursor(value, cursorPos, fractionOutside, e.key === 'ArrowLeft' ? -1 : 1)
      setCursorPos(next.index)
      setFractionOutside(next.outside)
      e.preventDefault(); return
    }
    if (e.key === 'ArrowLeft') {
      setCursorPos(p => enableRoots ? moveRootCursor(value, p, -1) : Math.max(0, p - 1))
      e.preventDefault(); return
    }
    if (e.key === 'ArrowRight') {
      setCursorPos(p => enableRoots ? moveRootCursor(value, p, 1) : Math.min(value.length, p + 1))
      e.preventDefault(); return
    }
    if (e.key === 'Home' || e.key === 'End') {
      setCursorPos(e.key === 'Home' ? 0 : value.length)
      setFractionOutside(e.key === 'End')
      e.preventDefault(); return
    }
    if (enableRoots && (e.key === 'Backspace' || e.key === 'Delete')) {
      const edit = deleteRootAtCursor(value, cursorPos, e.key)
      if (edit) {
        onChange(edit.value)
        setCursorPos(edit.cursor)
        e.preventDefault(); return
      }
    }
    if (enableFractions && (e.key === 'Backspace' || e.key === 'Delete')) {
      const edit = deleteFractionAtCursor(value, cursorPos, e.key)
      if (edit) {
        onChange(edit.value)
        setCursorPos(edit.cursor)
        setFractionOutside(false)
        e.preventDefault(); return
      }
    }
    if (e.key === 'Backspace') {
      setFractionOutside(false)
      if (cursorPos > 0) {
        onChange(value.slice(0, cursorPos - 1) + value.slice(cursorPos))
        setCursorPos(cursorPos - 1)
      }
      e.preventDefault(); return
    }
    if (e.key === 'Delete') {
      setFractionOutside(false)
      if (cursorPos < value.length) {
        onChange(value.slice(0, cursorPos) + value.slice(cursorPos + 1))
      }
      e.preventDefault(); return
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      insertChar(e.key)
      e.preventDefault()
      keydownInsertedRef.current = true
    }
  }

  // Safety net for browsers where keydown's preventDefault() doesn't suppress keypress.
  const handleKeyPress = (e) => {
    if (e.isComposing) return
    if (keydownInsertedRef.current) return
    if (deadCharRef.current !== null) return
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      insertChar(e.key)
      e.preventDefault()
    }
  }

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus()
  }, [autoFocus])

  useEffect(() => {
    if (readOnly) return
    const activeElement = document.activeElement
    if (!inputRef.current) return
    if (activeElement === document.body || activeElement === null) {
      const frame = requestAnimationFrame(() => inputRef.current?.focus())
      return () => cancelAnimationFrame(frame)
    }
  }, [value, readOnly])

  // --- Rendering Logic ---

  const CURSOR_MARKER = '│' // Thin vertical line or similar

  const renderTokens = (str, cursorIndex, showCursor) => {
    // Insert cursor marker into string
    const chars = str.split('')
    if (showCursor) {
      chars.splice(cursorIndex, 0, CURSOR_MARKER)
    }
    const textWithCursor = chars.join('')

    // Tokenize: 
    // 1. Operators: +, -, =, (, )
    // 2. Caret: ^
    // 3. Cursor: │
    // 4. Numbers: 0-9 (sequences)
    // 5. Variables: a-z (sequences? usually single chars but let's allow words)
    // We want to keep the cursor associated with its surrounding context if possible, 
    // but treating it as a standalone token is easiest for rendering.
    
    // Regex to split but keep delimiters. 
    // We match:
    // - The cursor marker
    // - Operators and special chars
    // - Single digits (for strict exponent control)
    // - Sequences of letters
    // - Superscripts ² and ³
    const regex = /(│|\^|[+\-=−()·*/%|]|[0-9]+(?:[.,][0-9]*)?|[a-zA-Z]+|[²³])/g
    const rawTokens = textWithCursor.split(regex).filter(t => t && t.trim() !== '')

    // First pass: Convert strings to MathML elements (or intermediate objects)
    let tokenOffset = 0
    const elements = rawTokens.flatMap((t, i) => {
      const position = textWithCursor.indexOf(t, tokenOffset)
      tokenOffset = position + t.length
      const start = position - (showCursor && position > cursorIndex ? 1 : 0)
      const span = { start, end: start + t.length }
      if (t === CURSOR_MARKER) return [{ type: 'cursor', key: `c-${i}` }]
      if (t === '^') return [{ type: 'caret', key: `op-${i}`, ...span }]
      if (t === '²') return [{ type: 'caret', key: `op-sq-${i}`, ...span }, { type: 'mn', val: '2', key: `mn-sq-${i}`, ...span }]
      if (t === '³') return [{ type: 'caret', key: `op-cb-${i}`, ...span }, { type: 'mn', val: '3', key: `mn-cb-${i}`, ...span }]
      if (t === '·' || t === '*') return [{ type: 'mo', val: '·', key: `mo-${i}`, ...span }]
      if (t === '/') return [{ type: 'mo', val: '/', key: `mo-${i}`, ...span }]
      if (t === '%') return [{ type: 'mo', val: '%', key: `mo-${i}`, ...span }]

      if (['+', '-', '−', '=', '(', ')', '|'].includes(t)) {
        return [{ type: 'mo', val: t.replace('-', '−'), key: `mo-${i}`, ...span }]
      }
      if (/^[0-9]+(?:[.,][0-9]*)?$/.test(t)) return [{ type: 'mn', val: t, key: `mn-${i}`, ...span }]
      return [{ type: 'mi', val: t, key: `mi-${i}`, ...span }]
    })

    // Second pass: Handle Superscripts (^)
    // We iterate and when we find a caret, we try to combine previous and next.
    // Right-associativity for x^y^z? usually x^(y^z). 
    // But simple iteration from left handles x^2 + y correctly.
    // We need to handle multiple tokens in exponent? 
    // "x^2" -> x, ^, 2. 
    // "x^12" -> x, ^, 12.
    // "x^2a" -> x, ^, 2, a. -> x^2 * a. (Standard math notation usually requires braces for complex exponents x^{2a})
    // We will assume ^ only grabs the *immediately following* token (atom).
    
    const processed = []
    for (let i = 0; i < elements.length; i++) {
      const el = elements[i]
      
      if (el.type === 'caret') {
        // We need a base (previous element)
        let base = processed.pop()
        const baseCursor = base?.type === 'cursor' ? base : null
        if (baseCursor) base = processed.pop()
        
        // If base is already an msup, we don't want nested exponents (x^2^3)
        // We treat the caret as ignored or just skip it, effectively appending next tokens to the main level
        // But wait, if we skip caret, the next token (3) will be appended to processed.
        // So x^2^3 -> x^2 3. This seems correct per user request.
        if (base && base.type === 'msup') {
          processed.push(base)
          if (baseCursor) processed.push(baseCursor)
          continue
        }
        
        // Keep the exponent raised when its leading insertion point is selected.
        
        let nextIdx = i + 1
        let exponentAtom = null
        let exponentCursor = null
        const exponentTail = []
        
        if (nextIdx < elements.length) {
          if (elements[nextIdx].type === 'cursor') exponentCursor = elements[nextIdx++]
          const candidate = elements[nextIdx]
          if (candidate?.type === 'mn' || candidate?.type === 'mi') {
            exponentAtom = candidate
            nextIdx++
            // A cursor between exponent digits must not split the exponent.
            if (candidate.type === 'mn') {
              while (nextIdx < elements.length) {
                if (elements[nextIdx].type === 'cursor' && elements[nextIdx + 1]?.type === 'mn') {
                  exponentTail.push(elements[nextIdx++])
                } else if (elements[nextIdx].type === 'mn') {
                  exponentTail.push(elements[nextIdx++])
                } else break
              }
            }
          }
        }
        
        if (exponentAtom) {
          // Create the superscript, preserving the cursor's source position.
          if (!base) {
             processed.push(
              <msup key={el.key}>
                <mrow><mo>□</mo></mrow>
                <mrow>{renderNode(exponentCursor)}{renderNode(exponentAtom)}{renderNodes(exponentTail)}</mrow>
              </msup>
            )
          } else {
            processed.push(
              <msup key={el.key}>
                <mrow>{renderNode(base)}{renderNode(baseCursor)}</mrow>
                <mrow>{renderNode(exponentCursor)}{renderNode(exponentAtom)}{renderNodes(exponentTail)}</mrow>
              </msup>
            )
          }
          i = nextIdx - 1
        } else {
          // No valid exponent found, or cursor blocked it.
          // Render base (if any) then caret literally
          if (base) processed.push(base)
          if (baseCursor) processed.push(baseCursor)
          // Render caret as small raised operator to look nice but not be structural
          processed.push(<mo key={el.key} data-caret-start={el.start} data-caret-end={el.end} style={{ fontSize: '0.8em', verticalAlign: '0.3em' }}>^</mo>)
        }
      } else {
        processed.push(el)
      }
    }

    return renderNodes(processed)
  }

  const renderNode = (node) => {
    if (!node) return null
    if (React.isValidElement(node)) return node
    if (node.type === 'cursor') {
      return (
        <mpadded width="0" key={node.key}>
           <mo className="blinking-cursor">|</mo>
        </mpadded>
      )
    }
    const caretProps = { 'data-caret-start': node.start, 'data-caret-end': node.end }
    if (node.type === 'mo') return <mo key={node.key} {...caretProps}>{node.val}</mo>
    if (node.type === 'mn') return <mn key={node.key} {...caretProps}>{node.val}</mn>
    if (node.type === 'mi') return /^[a-zA-Z]+$/.test(node.val)
      ? <mi key={node.key} className="math-variable" {...caretProps}>{node.val}</mi>
      : <mtext key={node.key} {...caretProps}>{node.val}</mtext>
    return null
  }

  const renderNodes = (nodes) => nodes.map(renderNode)

  return (
    <div 
      ref={inputRef}
      role={ariaLabel ? 'textbox' : undefined}
      aria-label={ariaLabel}
      aria-readonly={ariaLabel ? readOnly : undefined}
      tabIndex={readOnly ? -1 : 0}
      className={`algebraic-input-container ${enableRoots ? 'algebraic-input-container--roots' : ''} ${className || ''}`}
      onMouseDown={readOnly ? undefined : (e => {
        if (e.button !== 0) return
        e.preventDefault()
        const display = inputRef.current.querySelector('.algebraic-display')
        const placement = mathCursorPlacementFromPoint(display, e.clientX, e.clientY)
        const position = enableFractions ? normalizeFractionCursor(value, placement.index, placement.outside) : placement.index
        setFractionOutside(Boolean(placement.outside))
        cursorPosRef.current = position
        setCursorPos(position)
        deadCharRef.current = null
        inputRef.current.focus()
      })}
      onKeyDown={readOnly ? undefined : handleKeyDown}
      onKeyPress={readOnly ? undefined : handleKeyPress}
      onFocus={readOnly ? undefined : () => setIsFocused(true)}
      onBlur={readOnly ? undefined : () => { setIsFocused(false); deadCharRef.current = null }}
      style={{ 
        position: 'relative', 
        display: 'inline-block',
        cursor: readOnly ? 'default' : 'text',
        outline: (!readOnly && isFocused) ? '2px solid var(--accent)' : 'none',
        outlineOffset: '2px',
        borderRadius: '4px',
        ...style,
        ...(enableRoots && !readOnly ? { paddingRight: '2.4rem' } : {})
      }}
    >
      {/* Visual MathML Rendering */}
      <div className="algebraic-display" style={{ pointerEvents: 'none', display: 'flex', alignItems: 'center', height: '100%', minHeight: '2.5rem', color: showError ? 'var(--bad)' : undefined }}>
        {renderValue || enableFractions ? (
          String(value).length === 0 && !isFocused && placeholder
            ? <span style={{ color: '#ccc', fontSize: '1rem' }}>{placeholder}</span>
            : renderValue ? renderValue(value, cursorPos, isFocused && !readOnly)
              : <FractionExpression value={value} cursorIndex={cursorPos} showCursor={isFocused && !readOnly} cursorOutside={fractionOutside} />
        ) : <math display="inline">
          <mrow>
            {String(value).length === 0 && !isFocused && placeholder ? (
              <mtext style={{ color: '#ccc', fontSize: '1rem' }}>{placeholder}</mtext>
            ) : (
              renderTokens(value, cursorPos, isFocused)
            )}
          </mrow>
        </math>}
      </div>
      {enableRoots && !readOnly && <button type="button" className="root-insert-button"
        title="Wurzel einfügen" aria-label="Wurzel einfügen"
        onMouseDown={event => { event.preventDefault(); event.stopPropagation() }}
        onKeyDown={event => event.stopPropagation()}
        onClick={event => { event.stopPropagation(); insertRoot() }}>√</button>}
      
      <style>{`
        .blinking-cursor {
          border-left: 2px solid var(--accent);
          margin-left: -1px; /* Center the 2px border on the 0-width point */
          color: transparent; /* Hide the pipe char, use border */
          animation: blink 1s step-end infinite;
          height: 1.2em;
          display: inline-block;
          vertical-align: middle;
        }
        @keyframes blink {
          0%, 100% { border-color: var(--accent); }
          50% { border-color: transparent; }
        }
      `}</style>
    </div>
  )
}
