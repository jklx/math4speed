import React, { useEffect, useState, useRef } from 'react'
import { formatDecimal, formatPercent } from './utils/formatNumber'
import HauptnennerExamples from './components/HauptnennerExamples'
import { createCountdown, createStopwatch } from './utils/countdown'

// Animated demo for Primfaktorisierung input explanation
// Shows: type "2", press SPACE → token appears, type "2", SPACE, type "3", ENTER
const DEMO_STEPS = [
  { type: 'type',  char: '2' },
  { type: 'key',   char: 'SPACE' },
  { type: 'type',  char: '2' },
  { type: 'key',   char: 'SPACE' },
  { type: 'type',  char: '3' },
  { type: 'key',   char: 'ENTER' },
  { type: 'pause' },
]

function PrimfaktorDemo() {
  const [step, setStep] = useState(0)
  const [tokens, setTokens] = useState([])
  const [draft, setDraft] = useState('')
  const [activeKey, setActiveKey] = useState(null)

  useEffect(() => {
    const s = DEMO_STEPS[step]
    const delay = s.type === 'pause' ? 1200 : 480

    const t = setTimeout(() => {
      if (s.type === 'type') {
        setDraft(prev => prev + s.char)
        setActiveKey(s.char)
        setTimeout(() => setActiveKey(null), 180)
      } else if (s.type === 'key') {
        setActiveKey(s.char)
        setTimeout(() => setActiveKey(null), 180)
        if (s.char === 'SPACE') {
          setTokens(prev => draft ? [...prev, draft] : prev)
          setDraft('')
        } else if (s.char === 'ENTER') {
          setTokens(prev => draft ? [...prev, draft] : prev)
          setDraft('')
        }
      } else if (s.type === 'pause') {
        setTokens([])
        setDraft('')
      }
      setStep(prev => (prev + 1) % DEMO_STEPS.length)
    }, delay)
    return () => clearTimeout(t)
  }, [step])

  const keys = ['2', '3', 'SPACE', 'ENTER']

  return (
    <div className="primfaktor-demo">
      <div className="primfaktor-demo__display">
        <span className="expression" style={{ whiteSpace: 'nowrap' }}>12 =</span>
        <div className="factor-input" style={{ pointerEvents: 'none', minWidth: 120 }}>
          {tokens.map((tok, i) => (
            <React.Fragment key={i}>
              <span className="factor-token">{tok}</span>
              <span className="factor-sep" aria-hidden>⋅</span>
            </React.Fragment>
          ))}
          <span className="primfaktor-demo__draft">{draft}<span className="primfaktor-demo__cursor" /></span>
        </div>
      </div>
      <div className="primfaktor-demo__keys">
        {keys.map(k => (
          <span key={k} className={`primfaktor-demo__key${activeKey === k ? ' primfaktor-demo__key--active' : ''}`}>
            {k === 'SPACE' ? '␣ Leertaste' : k === 'ENTER' ? '↵ Enter' : k}
          </span>
        ))}
      </div>
    </div>
  )
}

// Animated demo for Binomische input explanation
// Shows: type "x^2+6x+9" for the expression (x+3)², then Enter
const BINOM_DEMO_STEPS = [
  { type: 'type', char: 'x' },
  { type: 'type', char: '^' },
  { type: 'type', char: '2' },
  { type: 'type', char: '+' },
  { type: 'type', char: '6' },
  { type: 'type', char: 'x' },
  { type: 'type', char: '+' },
  { type: 'type', char: '9' },
  { type: 'key',  char: 'ENTER' },
  { type: 'pause' },
]

function BinomischeDemo() {
  const [step, setStep] = useState(0)
  const [text, setText] = useState('')
  const [activeKey, setActiveKey] = useState(null)

  useEffect(() => {
    const s = BINOM_DEMO_STEPS[step]
    const delay = s.type === 'pause' ? 1200 : 460

    const t = setTimeout(() => {
      if (s.type === 'type') {
        setText(prev => prev + s.char)
        setActiveKey(s.char)
        setTimeout(() => setActiveKey(null), 180)
      } else if (s.type === 'key') {
        setActiveKey(s.char)
        setTimeout(() => setActiveKey(null), 180)
        if (s.char === 'ENTER') setText('')
      } else if (s.type === 'pause') {
        setText('')
      }
      setStep(prev => (prev + 1) % BINOM_DEMO_STEPS.length)
    }, delay)
    return () => clearTimeout(t)
  }, [step])

  // Render text: ^X becomes a superscript; lone ^ shown in accent colour
  const renderText = (str) => {
    const parts = []
    let i = 0
    while (i < str.length) {
      if (str[i] === '^') {
        if (i + 1 < str.length) {
          parts.push(<sup key={i}>{str[i + 1]}</sup>)
          i += 2
        } else {
          parts.push(<span key={i} style={{ color: 'var(--accent)' }}>^</span>)
          i++
        }
      } else {
        parts.push(str[i])
        i++
      }
    }
    return parts
  }

  const keys = ['x', '^', '2', '+', '6', '9', 'ENTER']

  return (
    <div className="primfaktor-demo">
      <div className="primfaktor-demo__display">
        <span className="expression" style={{ whiteSpace: 'nowrap' }}>
          (x+3)² =
        </span>
        <span className="primfaktor-demo__draft">
          {renderText(text)}<span className="primfaktor-demo__cursor" />
        </span>
      </div>
      <div className="primfaktor-demo__keys">
        {keys.map(k => (
          <span key={k} className={`primfaktor-demo__key${activeKey === k ? ' primfaktor-demo__key--active' : ''}`}>
            {k === 'ENTER' ? '↵ Enter' : k}
          </span>
        ))}
      </div>
    </div>
  )
}

import Logo from './Logo'
import VirtualKeyboard from './VirtualKeyboard'
import { useParams, useLocation, useSearchParams } from 'react-router-dom'
import { useMultiplayer } from './MultiplayerContext'
import ProgressBar from './ProgressBar'
// Refactored imports
import { generateProblems } from './problems/generators'
import { validateDecimalFraction } from './problems/decimalFractions'
import { validateSchriftlich, validatePrimfaktorisierung, validatePolynomial, validateAnteilFraction } from './problems/validate'
import { getScoreComment } from './utils/performanceFeedback'
import { getCategoryLabel, CATEGORIES, getDefaultSettings, getCategoryPerformanceScore, getCategoryDuration, getCategoryAttemptRating, getCategoryRatingThresholds, getCategoryTrainingErrorLimit, isTimeRatedCategory } from './utils/categories'
import { formatTrainingErrorPoints, getTrainingErrorWeight, isSchriftlichCorrectionAttempt } from './utils/trainingErrors'
import Schriftlich from './Schriftlich'
import SchriftlicheDivision from './SchriftlicheDivision'
import DecimalDivision from './DecimalDivision'
import DecimalCalculation from './DecimalCalculation'
import { validateDecimalDivision } from './problems/decimalDivision'
import Einmaleins from './Einmaleins'
import Primfaktorisierung from './Primfaktorisierung'
import PrimeFactorExamples from './components/PrimeFactorExamples'
import Hauptnenner from './Hauptnenner'
import { validateHauptnenner, parseHauptnennerInput } from './problems/validate'
import Negative from './Negative'
import Binomische from './Binomische'
import LineareFunktionen from './LineareFunktionen'
import GebrochenRationaleFunktionen from './GebrochenRationaleFunktionen'
import { RATIONAL_CATEGORY, RATIONAL_DRAW, validateRationalInput, formatRationalTerm } from './problems/rationalFunctions'
import { isLinearProblem, LINEAR_CATEGORY, LINEAR_TERM, LINEAR_GRAPH, validateLinearInput, formatLinearTerm } from './problems/linearFunctions'
import Wurzeln from './Wurzeln'
import { validateWurzeln } from './problems/wurzeln'
import { displayPowers } from './utils/powers'
import FormattedRootText from './components/FormattedRootText'
import ProzentGleichung from './ProzentGleichung'
import GemischteZahlen from './GemischteZahlen'
import Dezimalbrueche from './Dezimalbrueche'
import AnteileBruchteile, { formatAnteileBruchteileAnswer } from './AnteileBruchteile'
import AnswerReview from './AnswerReview'
import { CategoryConfigurator } from './CategoryConfigurator'
import FormattedFractionText from './components/FormattedFractionText'
import FractionExpression from './components/FractionExpression'

const BATCH_SIZE = 100
export default function Game({ isSinglePlayer, examContext = null, onExamFinished = null, persistentToken = null, persistentSession = null, assignmentContext = null }) {
  const { roomId, category: urlCategory } = useParams()
  const location = useLocation();
  const multiplayerContext = useMultiplayer();
  const { roomState, updateProgress, finishGame, username, joinPersistentRoom, recordExamAnswer, isConnected } = multiplayerContext;
  
  // Fetch room state if missing (e.g. on refresh)
  useEffect(() => {
    if (!isSinglePlayer && roomId && isConnected) {
      if (persistentToken) {
        joinPersistentRoom?.(roomId, persistentToken)
      }
    }
  }, [isSinglePlayer, roomId, isConnected, persistentToken])

  // Category selection (only for training mode)
  const category = isSinglePlayer 
    ? (assignmentContext?.category || examContext?.category || urlCategory || (location.state && location.state.category) || 'einmaleins')
    : 'einmaleins'; // 'einmaleins' | 'schriftlich' | 'primfaktorisierung'
  const multiplayerSettings = roomState?.settings || (persistentSession ? { ...persistentSession.settings, category: persistentSession.category, durationSeconds: persistentSession.durationSeconds } : {});
  const multiplayerCategory = multiplayerSettings.category || 'einmaleins';
  const activeCategory = isSinglePlayer ? category : multiplayerCategory;
  const isTimeTrial = isTimeRatedCategory(activeCategory)
  const activeCategoryLabel = getCategoryLabel(activeCategory);
  
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Settings for problem generation (only for training mode)
  const [settings, setSettings] = useState(() => {
    const defaults = getDefaultSettings();
    if (!isSinglePlayer) return defaults;
    if (assignmentContext) return { ...defaults, ...assignmentContext.settings };
    
    const initial = { ...defaults, ...(examContext?.settings || {}) };
    searchParams.forEach((value, key) => {
      if (key in initial) {
        if (value === 'true') initial[key] = true;
        else if (value === 'false') initial[key] = false;
        else initial[key] = value;
      }
    });
    return initial;
  });

  // Sync settings to URL
  useEffect(() => {
    if (!isSinglePlayer || examContext || assignmentContext) return;
    
    const defaults = getDefaultSettings();
    const params = {};
    
    Object.keys(settings).forEach(key => {
      if (settings[key] !== defaults[key]) {
        params[key] = settings[key];
      }
    });
    const assignmentId = searchParams.get('assignment')
    if (assignmentId) params.assignment = assignmentId
    
    setSearchParams(params, { replace: true });
  }, [settings, isSinglePlayer, examContext, setSearchParams]);
  
  // Problems will be generated when game starts, not before
  const [problems, setProblems] = useState([])

  const [started, setStarted] = useState(false)
  const [countdown, setCountdown] = useState(null)
  const [timerVisible, setTimerVisible] = useState(true)
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [decimalReduction, setDecimalReduction] = useState(null)
  // removed legacy single carryValue, we now exclusively use carryDigits for carries/borrows
  // schriftlich input state lifted from component via onChange
  const [schriftlichInput, setSchriftlichInput] = useState({ digits: [], parsed: '', valid: false })
  const [schriftlichCheckMode, setSchriftlichCheckMode] = useState(false)
  const [selectedAnswerId, setSelectedAnswerId] = useState(null)
  const [finished, setFinished] = useState(false)
  const [taskElapsed, setTaskElapsed] = useState(0)
  const [submissionStatus, setSubmissionStatus] = useState('idle')
  const [submissionError, setSubmissionError] = useState(null)
  const submissionBusy = useRef(false)
  const finalAnswersSaved = useRef(false)
  const [toast, setToast] = useState(null)
  const [flashResult, setFlashResult] = useState(null) // 'correct' | null
  const [mistakeState, setMistakeState] = useState(null) // null | { userAnswerDisplay, correctAnswerDisplay }
  const [trainingErrorPoints, setTrainingErrorPoints] = useState(0)
  const [trainingAbortPending, setTrainingAbortPending] = useState(false)
  const [trainingAborted, setTrainingAborted] = useState(false)
  const trainingErrorPointsRef = useRef(0)
  const trainingReportedRef = useRef(false)
  const [connectionLost, setConnectionLost] = useState(false)

  const inputRef = useRef(null)
  const lastGameInputRef = useRef(null)
  const countdownTimerRef = useRef(null)
  const gameTimerRef = useRef(null)
  const answerAdvanceTimerRef = useRef(null)
  const gameSettingsRef = useRef({})
  const gameClockRef = useRef(null)
  const gameDurationRef = useRef(300)
  const weiterButtonRef = useRef(null)
  const hasConnectedToRoomRef = useRef(false)
  const timeLeftRef = useRef(gameDurationRef.current)

  const savePersistentProgress = (taskPlan, currentPosition) => {
    if (!roomId || !persistentToken) return
    fetch(`/api/exam-rooms/${roomId}/progress`, {
      method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: persistentToken, taskPlan, currentPosition, remainingSeconds: Math.max(0, Math.floor(gameClockRef.current?.remainingSeconds() ?? timeLeftRef.current)) })
    }).catch(() => {})
  }

  const savePersistentAnswer = (position, entry) => {
    if (!roomId || !persistentToken) return
    fetch(`/api/exam-rooms/${roomId}/answers`, {
      method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: persistentToken, position, entry })
    }).catch(() => {})
  }

  useEffect(() => {
    if (isSinglePlayer) return

    if (isConnected) {
      hasConnectedToRoomRef.current = true
      setConnectionLost(false)
    } else if (hasConnectedToRoomRef.current) {
      setConnectionLost(true)
    }
  }, [isSinglePlayer, isConnected])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2000)
    return () => clearTimeout(t)
  }, [toast])

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href)
      .then(() => setToast('Link kopiert!'))
      .catch(() => setToast('Fehler beim Kopieren'))
  }

  const renderCategoryDescription = (cat) => {
    const mins = CATEGORIES[cat]?.durationMinutes ?? 5
    if (isTimeRatedCategory(cat)) return <>
      <p>{cat === 'dezimaldivision' ? 'Wandle einen Bruch durch schriftliche Division in eine Dezimalzahl um.' : cat === 'schriftlich-multiply' ? 'Löse eine schriftliche Multiplikation.' : 'Löse eine schriftliche Division.'} Pro Durchgang gibt es eine Aufgabe ohne Zeitlimit.</p>
      <p>Bis 3:00 Minuten erhältst du 5 Sterne, bis 3:40 Minuten 4, bis 4:20 Minuten 3, bis 5:00 Minuten 2 und danach 1 Stern.</p>
      <p>Du darfst eine falsche Lösung einmal korrigieren. Dafür wird ein Stern abgezogen. Die Zeit läuft während der Korrektur weiter.</p>
    </>
    if (cat === 'einmaleins') {
      return (
        <>
          <p>Du hast {mins} Minuten Zeit, so viele Einmaleins-Aufgaben wie möglich richtig zu lösen.</p>
          <p>Aufgaben mit ·1 und ·10 kommen seltener vor.</p>
        </>
      )
    }
    if (cat === 'schriftlich' || cat === 'schriftlich-add' || cat === 'schriftlich-subtract' || cat === 'schriftlich-multiply' || cat === 'schriftlich-divide') {
      const opLabel = cat === 'schriftlich-add' ? 'Additions' : cat === 'schriftlich-subtract' ? 'Subtraktions' : cat === 'schriftlich-multiply' ? 'Multiplikations' : cat === 'schriftlich-divide' ? 'Divisions' : ''
      return (
        <>
          <p>Du hast {mins} Minuten Zeit, so viele schriftliche {opLabel}aufgaben wie möglich zu lösen.</p>
        </>
      )
    }
    if (cat === 'hauptnenner') {
      const mental = settings.hauptnennerDifficulty === 'easy'
      return <><p>Du hast {mins} Minuten Zeit. {mental ? 'Bestimme den Hauptnenner im Kopf.' : 'Zerlege die Nenner in Primfaktoren und bestimme damit den Hauptnenner. Aufgaben mit zwei und drei Nennern wechseln sich ab.'}</p><HauptnennerExamples mental={mental} /></>
    }
    if (cat === 'anteile-bruchteile') return <><p>Du hast {mins} Minuten Zeit, Bruchteile, Anteile und das Ganze zu bestimmen.</p><p>Die Aufgaben verwenden verschiedene Größen wie Länge, Zeit, Geld, Masse und Winkel.</p><p>Wenn der Anteil gesucht ist, gib ihn als Bruch ein. Du musst den Bruch noch nicht kürzen.</p></>
    if (cat === 'primfaktorisierung') {
      return (
        <>
          <p>Du hast {mins} Minuten Zeit, so viele Zahlen wie möglich in ihre Primfaktoren zu zerlegen.</p>
          <PrimeFactorExamples />
          <p>Erst 10 Einmaleins-Zahlen, dann 5 Zahlen bis 100, danach bis 200.</p>
          <p>Gib die Primfaktoren durch Leerzeichen getrennt ein (z.&nbsp;B. „2 2 3" für 12).</p>
          <PrimfaktorDemo />
        </>
      )
    }
    if (cat === 'negative') {
      return (
        <>
          <p>Du hast {mins} Minuten Zeit, so viele Aufgaben mit negativen Zahlen (+, −, ·, ∶) wie möglich zu lösen.</p>
        </>
      )
    }
    if (cat === 'gemischte-zahlen') {
      return (
        <>
          <p>Du hast {mins} Minuten Zeit, gemischte Zahlen und unechte Brüche ineinander umzuwandeln.</p>
          <p>Gib einen Bruch als <kbd><FormattedFractionText>11/4</FormattedFractionText></kbd> und eine gemischte Zahl als <kbd>2 <FormattedFractionText>3/4</FormattedFractionText></kbd> ein.</p>
        </>
      )
    }
    if (cat === 'dezimalbrueche') {
      return (
        <>
          <p>Du hast {mins} Minuten Zeit, Brüche und Dezimalbrüche ineinander umzuwandeln.</p>
          <p>Kürze Brüche vollständig. Du kannst sie in mehreren Schritten kürzen; für richtige Zwischenschritte erhältst du keinen Fehler.</p>
          <p>Wähle die Aufgabentypen aus, die du üben möchtest. Bei periodischen Dezimalzahlen nutze z.&nbsp;B. <kbd>0,(3)</kbd>.</p>
        </>
      )
    }
    if (cat === RATIONAL_CATEGORY) return <><p>Du hast {mins} Minuten Zeit für gebrochen-rationale Funktionen der Form <FractionExpression value="f(x) = 1/(x + b) + c" />.</p><p>Bestimme den Funktionsterm zum Graphen oder verschiebe die Asymptoten und zeichne mindestens vier Punkte auf beiden Seiten der Hyperbel ein.</p></>
    if ([LINEAR_CATEGORY, LINEAR_TERM, LINEAR_GRAPH].includes(cat)) return <><p>Du hast {mins} Minuten Zeit für lineare Funktionen.</p>{cat !== LINEAR_GRAPH && <p>Gib den vollständigen Funktionsterm zum angezeigten Graphen ein. Du kannst durch zwei Klicks ein Steigungsdreieck einzeichnen. Steigungen kannst du auch als Bruch eingeben, z. B. <FormattedFractionText>2/3</FormattedFractionText>.</p>}{cat !== LINEAR_TERM && <p>Zeichne die angegebene Gerade, indem du zwei Punkte anklickst. Klicke einen gesetzten Punkt erneut an, um ihn zu entfernen. Nach zwei Punkten beginnt der nächste Klick eine neue Gerade. Bestätige mit „Antwort prüfen“.</p>}</>
    if (cat === 'wurzeln') return <><p>Du hast {mins} Minuten Zeit, Wurzelterme vollständig zu vereinfachen.</p><p>Gib exakte Ergebnisse ein, z. B. <kbd><FormattedRootText>3√5</FormattedRootText></kbd>. Nutze dafür den √-Knopf. Alternativ kannst du <kbd>3sqrt(5)</kbd> tippen; Hochzahlen als <kbd>x^2</kbd>. Bei Variablen kann ein Betrag nötig sein: Eingabe <kbd>|x|</kbd>. Beachte den angegebenen Definitionsbereich.</p><p>Beispiele: <FormattedRootText>√3 · √48 = 12; 8√5 + 2√5 = 10√5; √((−7)²) = 7; √(x²) = |x|; √(x⁴) = x².</FormattedRootText></p></>
    if (cat === 'binomische') {
      return (
        <>
          <p>Du hast {mins} Minuten Zeit, so viele binomische Formeln wie möglich auszumultiplizieren.</p>
          <p>Multipliziere die Terme aus und vereinfache das Ergebnis vollständig. Hochzahlen mit <kbd>^</kbd> eingeben (z.&nbsp;B. <kbd>x^2</kbd> für x²).</p>
          <BinomischeDemo />
        </>
      )
    }
    if (cat === 'prozent-gleichung') {
      return (
        <>
          <p>Du hast {mins} Minuten Zeit, Prozentaufgaben durch Aufstellen und Lösen von Gleichungen zu bearbeiten.</p>
          <p><strong>Schritt 1:</strong> Lies den Text und stelle eine Gleichung für <strong>x</strong> auf. Je nach Aufgabe kann x der Grundwert, der Prozentwert oder der Prozentsatz sein:</p>
          <ul style={{textAlign:'left', lineHeight:1.8}}>
            <li>Grundwert gesucht: <kbd>0,25·x = 75</kbd></li>
            <li>Prozentwert gesucht: <kbd>x = 0,25·300</kbd></li>
            <li>Prozentsatz gesucht: <kbd>x/100·300 = 75</kbd></li>
          </ul>
          <p><strong>Schritt 2:</strong> Löse die Gleichung und trage den Wert von <strong>x</strong> ein.</p>
          <p>Kommazahlen mit Komma: <kbd>0,25</kbd>. Multiplikation mit <kbd>*</kbd> oder direkt <kbd>0,25x</kbd>.</p>
        </>
      )
    }
    return null
  }

  useEffect(() => {
    if (started && !finished) {
      inputRef.current?.focus()
    }
  }, [started, current, finished])

  useEffect(() => {
    const hasActiveGame = (started || countdown !== null) && !finished
    if (!hasActiveGame) return

    const warnBeforeUnload = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => window.removeEventListener('beforeunload', warnBeforeUnload)
  }, [started, countdown, finished])

  // Reset schriftlich input container state when moving to a new problem
  useEffect(() => {
    setSchriftlichInput({ digits: [], parsed: '', valid: false })
  }, [current, started])


  useEffect(() => {
    if (!isSinglePlayer && (persistentSession || roomState?.status === 'playing') && !started && !countdown) {
      handleStart()
    }
  }, [roomState?.status, persistentSession, started, countdown, isSinglePlayer])

  const handleStart = () => {
    // A delayed transition from the previous attempt must not change the new one.
    if (answerAdvanceTimerRef.current) {
      clearTimeout(answerAdvanceTimerRef.current)
      answerAdvanceTimerRef.current = null
    }
    // Generate problems when game starts (not before)
    const gameSettings = isSinglePlayer ? settings : multiplayerSettings;
    const gameCategory = isSinglePlayer ? category : multiplayerCategory;
    
    // The new schriftlich-* category keys pass directly to generateProblems;
    // no settings sanitisation needed since the generator ignores settings for them.
    let finalSettings = gameSettings;
    if (isSinglePlayer && gameCategory === 'schriftlich') {
      if (!settings.schriftlichAdd && !settings.schriftlichSubtract && !settings.schriftlichMultiply) {
        finalSettings = { ...settings, schriftlichAdd: true, schriftlichSubtract: true, schriftlichMultiply: true };
      }
    }

    gameSettingsRef.current = finalSettings
    gameDurationRef.current = examContext?.durationSeconds || persistentSession?.durationSeconds || multiplayerSettings.durationSeconds || getCategoryDuration(gameCategory)
    const savedPlan = !isSinglePlayer && Array.isArray(persistentSession?.taskPlan) && persistentSession.taskPlan.length ? persistentSession.taskPlan : null
    const newProblems = savedPlan || generateProblems(BATCH_SIZE, gameCategory, finalSettings);
    const resumedAnswers = savedPlan ? (persistentSession.answers || []).map(answer => ({
      ...answer.task,
      user: answer.submittedAnswer?.value ?? null,
      isCorrect: answer.isCorrect,
      assisted: answer.assisted,
      schriftlichSnapshot: answer.submittedAnswer?.schriftlichSnapshot
    })) : []
    setProblems(newProblems);

    setStarted(false)
    setCountdown(3)
    setCurrent(savedPlan ? Math.min(Number(persistentSession.currentPosition) || resumedAnswers.length, Math.max(0, newProblems.length - 1)) : 0)
    setAnswers(resumedAnswers)
    setDecimalReduction(null)
    setInputValue(isTimeTrial && resumedAnswers[0]?.isCorrect === false ? String(resumedAnswers[0].user ?? '') : '')
    setFinished(Boolean(isTimeTrial && savedPlan && resumedAnswers[0] && (resumedAnswers[0].isCorrect || resumedAnswers[0].firstAttempt)))
    setTaskElapsed(0)
    setFlashResult(null)
    setSchriftlichInput({ digits: [], parsed: '', valid: false })
    setSelectedAnswerId(null)
    const serverRemaining = Number(persistentSession?.remainingSeconds)
    const elapsedSinceStart = persistentSession?.startedAt
      ? Math.max(0, Math.floor((Date.now() - new Date(persistentSession.startedAt).getTime()) / 1000))
      : 0
    const resumedTime = Math.max(0, Math.min(
      Number.isFinite(serverRemaining) ? serverRemaining : gameDurationRef.current,
      Math.max(0, gameDurationRef.current - elapsedSinceStart)
    ))
    setTimeLeft(isTimeTrial ? 1 : savedPlan ? resumedTime : gameDurationRef.current)
    setMistakeState(null)
    setSchriftlichCheckMode(false)
    trainingErrorPointsRef.current = 0
    setTrainingErrorPoints(0)
    setTrainingAbortPending(false)
    setTrainingAborted(false)
    trainingReportedRef.current = false
    timeLeftRef.current = savedPlan ? resumedTime : gameDurationRef.current
    gameClockRef.current = null
    // clear any existing countdown and game timers before starting a new one
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current)
      countdownTimerRef.current = null
    }
    if (gameTimerRef.current) {
      clearInterval(gameTimerRef.current)
      gameTimerRef.current = null
    }
    if (savedPlan) {
      setCountdown(null)
      setStarted(true)
      gameClockRef.current = isTimeTrial
        ? createStopwatch(Date.now, persistentSession?.startedAt ? new Date(persistentSession.startedAt).getTime() : Date.now())
        : createCountdown(resumedTime)
      return
    }
    if (!isSinglePlayer && persistentToken) savePersistentProgress(newProblems, 0)
    const countdownEndsAt = Date.now() + 3000
    gameClockRef.current = isTimeTrial ? createStopwatch(Date.now, countdownEndsAt) : createCountdown(gameDurationRef.current, Date.now, countdownEndsAt)
    countdownTimerRef.current = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((countdownEndsAt - Date.now()) / 1000))
      if (remaining === 0) {
        clearInterval(countdownTimerRef.current)
        countdownTimerRef.current = null
        setCountdown(null)
        setStarted(true)
      } else {
        setCountdown(remaining)
      }
    }, 100)

  }

  const restartTraining = () => {
    if (!isSinglePlayer || examContext || persistentToken || !started || finished) return
    const confirmed = window.confirm('Versuch neu starten? Dein aktueller Versuch wird abgebrochen und nicht gespeichert.')
    syncTimeLeft()
    if (!confirmed) return
    // Reset directly without marking the discarded attempt as finished.
    handleStart()
  }

  useEffect(() => {
    if (examContext && !started && countdown === null && !finished) handleStart()
  }, [examContext, started, countdown, finished])

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  // countdown while game is running
  const [timeLeft, setTimeLeft] = useState(gameDurationRef.current)
  const syncTimeLeft = () => {
    if (isTimeTrial) setTaskElapsed(gameClockRef.current?.elapsedSeconds() ?? 0)
    const remaining = gameClockRef.current?.remainingSeconds() ?? timeLeftRef.current
    timeLeftRef.current = remaining
    setTimeLeft(remaining)
    return remaining
  }

  const setTimerPaused = (paused) => {
    if (paused) gameClockRef.current?.pause()
    else gameClockRef.current?.resume()
    syncTimeLeft()
  }

  useEffect(() => {
    if (!started || finished) return
    const refresh = () => syncTimeLeft()
    refresh()
    gameTimerRef.current = setInterval(refresh, 100)
    window.addEventListener('focus', refresh)
    window.addEventListener('pageshow', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(gameTimerRef.current)
      gameTimerRef.current = null
      window.removeEventListener('focus', refresh)
      window.removeEventListener('pageshow', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [started, finished])

  useEffect(() => {
    if (!started || finished || !persistentToken) return
    const checkpoint = setInterval(() => savePersistentProgress(null, current), 5000)
    return () => clearInterval(checkpoint)
  }, [started, finished, persistentToken, current])

  async function submitPersistentExam() {
    if (submissionBusy.current || submissionStatus === 'saved') return
    submissionBusy.current = true
    setSubmissionStatus('saving'); setSubmissionError(null)
    try {
      const post = async (suffix, body) => {
        const response = await fetch(`/api/exam-rooms/${roomId}/${suffix}`, {
          method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: persistentToken, ...body })
        })
        if (!response.ok) { const result = await response.json().catch(() => ({})); throw new Error(result.error || 'Abgabe konnte nicht gespeichert werden.') }
      }
      if (!finalAnswersSaved.current) {
        // Await all answer writes before asking the server to close this attempt.
        for (const [position, entry] of answers.entries()) await post('answers', { position, entry })
        finalAnswersSaved.current = true
      }
      await post('finish', {})
      setSubmissionStatus('saved')
    } catch (error) { setSubmissionStatus('error'); setSubmissionError(error.message) }
    finally { submissionBusy.current = false }
  }

  useEffect(() => {
    if (finished && persistentToken) submitPersistentExam()
  }, [finished, isConnected, persistentToken])

  // Finish game when timer reaches zero
  useEffect(() => {
    if (timeLeft === 0 && started && !finished) {
      const correct = answers.filter(a => a.isCorrect).length
      const wrong = answers.filter(a => !a.isCorrect).length
      if (roomId && !isSinglePlayer) {
        updateProgress(roomId, 100, answers)
        // Persist the final task list before the room can switch to "finished".
        if (!persistentToken) finishGame(roomId, correct, wrong)
      }
      if (examContext && onExamFinished) onExamFinished({ correctCount: correct, wrongCount: wrong })
      setFinished(true)
    }
  }, [timeLeft, started, finished])

  const formatCorrectAnswer = (prob) => {
    if (prob.type === RATIONAL_CATEGORY) return formatRationalTerm(prob)
    if (isLinearProblem(prob)) return formatLinearTerm(prob)
    if (prob.type === 'primfaktorisierung') return prob.factors.join(' · ')
    if (prob.type === 'wurzeln') return displayPowers(prob.correct).replace(/-/g, '−')
    if (prob.type === 'binomische') return prob.correct.replace(/\^2/g, '²')
    if (prob.type === 'prozent-gleichung') {
      if (prob.variant === 'findeFaktor' || prob.variant === 'findeProzentsatz') {
        return `x = ${formatDecimal(prob.correct, { maximumFractionDigits: 4 })} (= ${prob.p}%)`
      }
      return `x = ${formatDecimal(prob.correct, { maximumFractionDigits: 4 })}${prob.unit ? ' ' + prob.unit : ''}`
    }
    if (prob.type === 'gemischte-zahlen') return prob.correct
    if (prob.type === 'dezimalbrueche') return prob.correct
    if (prob.type === 'dezimalrechnen') return formatDecimal(prob.correct, { maximumFractionDigits: 2 })
    if (prob.type === 'anteile-bruchteile') return formatAnteileBruchteileAnswer(prob)
    return String(prob.correct)
  }

  const formatCorrectAnswerOptions = (prob) => {
    if (prob.type === 'prozent-gleichung' && (prob.variant === 'findeFaktor' || prob.variant === 'findeProzentsatz')) {
      return [
        `x = ${formatDecimal(prob.correct, { maximumFractionDigits: 4 })}`,
        'oder',
        `x = ${formatPercent(prob.p, { maximumFractionDigits: 4 })}`
      ]
    }
    return [formatCorrectAnswer(prob)]
  }

  const trainingErrorLimit = getCategoryTrainingErrorLimit(activeCategory)
  const usesTrainingErrorLimit = Boolean(
    isSinglePlayer && !examContext && !persistentToken && trainingErrorLimit && !isTimeTrial
  )

  const registerTrainingError = problem => {
    if (!usesTrainingErrorLimit) return false
    const nextPoints = trainingErrorPointsRef.current + getTrainingErrorWeight(problem)
    trainingErrorPointsRef.current = nextPoints
    setTrainingErrorPoints(nextPoints)
    const limitReached = nextPoints >= trainingErrorLimit
    if (limitReached) setTrainingAbortPending(true)
    return limitReached
  }

  const finishTrainingAfterErrorLimit = () => {
    setTimerPaused(false)
    setMistakeState(null)
    setSchriftlichCheckMode(false)
    setTrainingAbortPending(false)
    setTrainingAborted(true)
    setFinished(true)
  }

  const recordEquationError = (userEquation) => {
    if (!started || finished || syncTimeLeft() === 0) return
    const prob = problems[current]
    const limitReached = registerTrainingError(prob)
    const newEntry = { ...prob, user: '(Gleichung falsch)', isCorrect: false, equationSnapshot: { equationValue: userEquation, resultValue: '', equationRevealed: true } }
    const newAnswers = [...answers, newEntry]
    setAnswers(newAnswers)
    // Show inline mistake: display student's equation and the correct example equation
    const userDisplay = userEquation ? String(userEquation).replace(/\./g, ',') : '(Gleichung falsch)'
    const correctDisplay = prob.exampleEquation || formatCorrectAnswer(prob)
    setMistakeState({ userAnswerDisplay: userDisplay, correctAnswerDisplay: correctDisplay, field: 'equation', trainingLimitReached: limitReached })
    setTimerPaused(true)
  }

  const submitAnswer = (overrideValueOrEvent, equationSnapshot = null) => {
    if (!started || finished || syncTimeLeft() === 0) return
    const overrideValue = typeof overrideValueOrEvent === 'string' ? overrideValueOrEvent : undefined
    if (flashResult === 'correct') return // block resubmission during tick display
    const prob = problems[current]
    let parsed = ''
    let isCorrect = false

    // In production, block submitting completely empty answers; allow in dev
    const isDev = !!import.meta.env.DEV
    if (!isDev) {
      if (prob.variant === 'written-division') {
        if (!schriftlichInput?.valid && !String(overrideValue ?? inputValue).trim()) return
      } else if (prob.type === 'primfaktorisierung') {
        const candidateValue = (((overrideValue ?? inputValue)) || '').trim()
        if (!candidateValue.length) return
      } else if (prob.type === 'schriftlich') {
        // Use lifted validity flag from Schriftlich
        if (!schriftlichInput?.valid) return
      } else {
        const candidateValue = ((overrideValue ?? inputValue) || '')
        if (!String(candidateValue).trim().length) return
      }
    }

    if (prob.type === RATIONAL_CATEGORY) {
      const result = validateRationalInput(overrideValue ?? inputValue, prob)
      if (!result.valid) return
      parsed = result.parsed
      isCorrect = result.isCorrect
    } else if (isLinearProblem(prob)) {
      const result = validateLinearInput(overrideValue ?? inputValue, prob)
      if (!result.valid) return
      parsed = result.parsed
      isCorrect = result.isCorrect
    } else if (prob.type === 'hauptnenner') {
      const result = validateHauptnenner(overrideValue ?? inputValue, prob)
      if (!result.valid) return
      parsed = result.parsed
      isCorrect = result.isCorrect
    } else if (prob.type === 'primfaktorisierung') {
      const candidateValue = (overrideValue ?? inputValue)
      const { isCorrect: ok, parsed: p } = validatePrimfaktorisierung(candidateValue, prob.factors)
      parsed = p
      isCorrect = ok
    } else if (prob.type === 'wurzeln') {
      const result = validateWurzeln(overrideValue ?? inputValue, prob)
      parsed = result.parsed
      isCorrect = result.isCorrect
    } else if (prob.type === 'binomische') {
      const candidateValue = (overrideValue ?? inputValue)
      const { isCorrect: ok, parsed: p } = validatePolynomial(candidateValue, prob.correct)
      parsed = p
      isCorrect = ok
    } else if (prob.type === 'schriftlich') {
      const { isCorrect: ok, parsed: p } = validateSchriftlich(schriftlichInput.digits, prob.correctDigits)
      parsed = p
      isCorrect = ok
    } else if (prob.type === 'prozent-gleichung') {
      const candidateValue = String(overrideValue ?? inputValue ?? '').trim()
      const normalized = candidateValue.replace(/−/g, '-').replace(/,/g, '.')
      if (prob.variant === 'findeFaktor' || prob.variant === 'findeProzentsatz') {
        // Accept 0.3, 30%, or 30/100 — all meaning the same factor
        let decimal
        if (normalized.endsWith('%')) {
          decimal = parseFloat(normalized) / 100
        } else if (normalized.includes('/')) {
          const parts = normalized.split('/')
          decimal = parseFloat(parts[0]) / parseFloat(parts[1])
        } else {
          decimal = parseFloat(normalized)
        }
        parsed = decimal
        isCorrect = isFinite(decimal) && Math.abs(decimal - prob.correct) < 0.001
      } else {
        // Strip unit symbols (e.g. €, $, letters) — keep digits, decimal point, minus
        const numericOnly = normalized.replace(/[^\d.-]/g, '')
        parsed = Number(numericOnly)
        isCorrect = isFinite(parsed) && Math.abs(parsed - prob.correct) < 0.001
      }
    } else if (prob.type === 'gemischte-zahlen') {
      const candidateValue = String(overrideValue ?? inputValue ?? '').trim()
      if (prob.direction === 'mixed-to-improper') {
        const match = candidateValue.match(/^(\d+)\s*\/\s*(\d+)$/)
        if (match && Number(match[2]) !== 0) {
          const numerator = Number(match[1])
          const denominator = Number(match[2])
          parsed = `${numerator}/${denominator}`
          isCorrect = numerator * prob.denominator === prob.improperNumerator * denominator
        }
      } else {
        const match = candidateValue.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/)
        if (match && Number(match[3]) !== 0 && Number(match[2]) < Number(match[3])) {
          const whole = Number(match[1])
          const numerator = Number(match[2])
          const denominator = Number(match[3])
          parsed = `${whole} ${numerator}/${denominator}`
          isCorrect = (whole * denominator + numerator) * prob.denominator === prob.improperNumerator * denominator
        }
      }
    } else if (prob.type === 'dezimalbrueche' && prob.variant === 'written-division') {
      const result = validateDecimalDivision(schriftlichInput, overrideValue ?? inputValue, prob)
      if (!result.valid) return
      parsed = result.parsed
      isCorrect = result.isCorrect
    } else if (prob.type === 'dezimalbrueche') {
      const candidateValue = String(overrideValue ?? inputValue ?? '').trim()
      if (prob.direction === 'decimal-to-fraction') {
        const result = validateDecimalFraction(candidateValue, prob)
        if (result.needsReduction) {
          setDecimalReduction(previous => ({
            problem: prob,
            steps: [...(previous?.problem === prob ? previous.steps : []), result.parsed]
          }))
          setInputValue('')
          return
        }
        parsed = result.parsed
        isCorrect = result.isCorrect
      } else if (prob.isRecurring) {
        const normalized = candidateValue.replace(/\s/g, '')
        const alternate = prob.decimalDisplay.replace(/\((\d+)\)/, (_, period) => `${period.repeat(3)}...`)
        const overline = prob.decimalDisplay.replace(/\((\d+)\)/g, (_, period) => period.split('').map(digit => `${digit}\u0305`).join(''))
        const markedOverline = prob.decimalDisplay.replace(/\((\d+)\)/g, (_, period) => `\u2063${period}`)
        parsed = candidateValue
        isCorrect = normalized === prob.decimalDisplay || normalized === overline || normalized === markedOverline || normalized === alternate
      } else {
        const decimal = Number(candidateValue.replace(',', '.'))
        parsed = candidateValue
        isCorrect = Number.isFinite(decimal) && Math.abs(decimal - prob.numerator / prob.denominator) < 0.000001
      }
    } else if (prob.type === 'dezimalrechnen') {
      const candidate = String(overrideValue ?? inputValue ?? '').trim().replace(',', '.')
      parsed = candidate
      const answer = Number(candidate)
      isCorrect = candidate !== '' && Number.isFinite(answer) && Math.abs(answer - prob.correct) < 0.000001
    } else if (prob.type === 'anteile-bruchteile') {
      const candidateValue = String(overrideValue ?? inputValue ?? '').trim()
      if (prob.variant === 'anteil') {
        const result = validateAnteilFraction(candidateValue, prob)
        parsed = result.parsed
        isCorrect = result.isCorrect
      } else {
        parsed = Number(candidateValue.replace(',', '.'))
        isCorrect = Number.isFinite(parsed) && parsed === prob.correct
      }
    } else {
      const candidateValue = overrideValue ?? inputValue
      const sanitized = String(candidateValue).replace(/−/g, '-')
      parsed = Number(sanitized)
      isCorrect = parsed === prob.correct
    }

    if (isTimeTrial) {
      const previous = answers[0]
      const correctionUsed = Boolean(previous)
      const elapsedSeconds = gameClockRef.current?.elapsedSeconds() ?? taskElapsed
      const entry = {
        ...prob, user: parsed, isCorrect,
        assisted: isCorrect && correctionUsed,
        correctionUsed: correctionUsed || !isCorrect,
        correctionPending: !isCorrect && !correctionUsed,
        elapsedSeconds, schriftlichSnapshot: schriftlichInput,
        firstAttempt: previous ? previous.firstAttempt ?? { user: previous.user, schriftlichSnapshot: previous.schriftlichSnapshot } : undefined
      }
      setAnswers([entry])
      if (roomId && !isSinglePlayer && persistentToken) {
        recordExamAnswer(roomId, 0, entry)
        savePersistentAnswer(0, entry)
      }
      if (!isCorrect && !correctionUsed) {
        if (prob.type === 'schriftlich') setSchriftlichCheckMode(true)
        return
      }
      gameClockRef.current?.pause()
      setTaskElapsed(elapsedSeconds)
      setSelectedAnswerId(prob.id)
      setFinished(true)
      if (roomId && !isSinglePlayer) {
        updateProgress(roomId, 100, [entry])
        if (!persistentToken) finishGame(roomId, isCorrect ? 1 : 0, isCorrect ? 0 : 1)
      }
      onExamFinished?.({ correctCount: isCorrect ? 1 : 0, wrongCount: isCorrect ? 0 : 1, elapsedSeconds, correctionUsed })
      return
    }

    // These exercise formats allow one correction on
    // the current task. Keep that task as one progress entry and make its
    // assisted completion visible instead of showing a red and a green entry.
    const previousAnswer = answers[answers.length - 1]
    const isRationalDrawing = prob.type === RATIONAL_CATEGORY && prob.variant === RATIONAL_DRAW
    const isRationalDrawingRetry = isRationalDrawing && previousAnswer?.id === prob.id && previousAnswer.isCorrect === false
    const canBeCorrected = isRationalDrawing || prob.type === 'schriftlich' || prob.type === 'prozent-gleichung' || prob.type === 'hauptnenner'
    const isHauptnennerRetry = prob.type === 'hauptnenner' && previousAnswer?.id === prob.id && previousAnswer.isCorrect === false
    const isSchriftlichRetry = isSchriftlichCorrectionAttempt(prob, previousAnswer)
    const wasCorrected = canBeCorrected && isCorrect && previousAnswer?.id === prob.id && previousAnswer.isCorrect === false
    const newEntry = {
      ...prob,
      user: parsed,
      hauptnennerSnapshot: prob.type === 'hauptnenner' ? parseHauptnennerInput(overrideValue ?? inputValue) : undefined,
      hauptnennerFirstAttempt: isHauptnennerRetry ? previousAnswer.hauptnennerSnapshot : undefined,
      isCorrect,
      assisted: wasCorrected,
      correctionPending: !isCorrect && ((prob.type === 'schriftlich' && !isSchriftlichRetry) || (isRationalDrawing && !isRationalDrawingRetry)),
      firstAttempt: isRationalDrawingRetry ? { user: previousAnswer.user } : undefined,
      equationSnapshot: prob.type === 'prozent-gleichung' ? equationSnapshot : undefined,
      schriftlichSnapshot: prob.type === 'schriftlich' || prob.variant === 'written-division' ? schriftlichInput : undefined
    }
    const isRepeatedSchriftlichAttempt = prob.type === 'schriftlich' && previousAnswer?.id === prob.id
    const replacesAnswer = wasCorrected || isHauptnennerRetry || isRationalDrawingRetry || isRepeatedSchriftlichAttempt
    const newAnswers = replacesAnswer
      ? [...answers.slice(0, -1), newEntry]
      : [...answers, newEntry]
    const answerPosition = replacesAnswer ? answers.length - 1 : answers.length

    if (roomId && !isSinglePlayer && persistentToken) {
      recordExamAnswer(roomId, answerPosition, newEntry)
      savePersistentAnswer(answerPosition, newEntry)
    }

    if (isCorrect) {
      setAnswers(newAnswers)
      // Show tick on current problem for 250ms, then advance
      setFlashResult('correct')
      const nextIndex = current + 1
      const needsMore = nextIndex + 20 >= problems.length
      const additionalProblems = needsMore
        ? generateProblems(BATCH_SIZE, activeCategory, gameSettingsRef.current)
        : null
      const progressAtSubmit = (roomId && !isSinglePlayer)
        ? Math.min(99, ((gameDurationRef.current - timeLeft) / gameDurationRef.current) * 100)
        : 0
      answerAdvanceTimerRef.current = setTimeout(() => {
        answerAdvanceTimerRef.current = null
        setFlashResult(null)
        setInputValue('')
        setSchriftlichInput({ digits: [], parsed: '', valid: false })
        setSchriftlichCheckMode(false)
        if (additionalProblems) {
          setProblems(prev => {
            const offset = prev.length
            return [...prev, ...additionalProblems.map(p => ({ ...p, id: p.id + offset }))]
          })
        }
        setCurrent(nextIndex)
        if (roomId && !isSinglePlayer) {
          updateProgress(roomId, progressAtSubmit, newAnswers)
          savePersistentProgress(null, nextIndex)
        }
      }, 250)
    } else if (prob.type === 'schriftlich') {
      // One correction is allowed. Each of the two failed submissions counts
      // as half an error, but both belong to the same progress entry.
      const limitReached = registerTrainingError(prob)
      setAnswers(newAnswers)
      setTimerPaused(true)
      if (isSchriftlichRetry || limitReached) {
        setSchriftlichCheckMode(false)
        setMistakeState({
          field: 'schriftlich',
          trainingLimitReached: limitReached,
          userAnswerDisplay: String(parsed ?? ''),
          correctAnswerDisplay: formatCorrectAnswer(prob)
        })
      } else {
        setSchriftlichCheckMode(true)
      }
    } else {
      // Wrong answer: show mistake panel and pause timer
      const limitReached = registerTrainingError(prob)
      setAnswers(newAnswers)
      if (isRationalDrawing && !isRationalDrawingRetry && !limitReached) return
      const rawUserAnswer = String(overrideValue ?? inputValue ?? '').trim() || String(parsed ?? '?')
      const userAnswerDisplay = prob.type === 'primfaktorisierung'
        ? rawUserAnswer.trim().split(/\s+/).filter(Boolean).join(' · ')
        : prob.type === 'binomische'
          ? rawUserAnswer.replace(/\^2/g, '²').replace(/\^3/g, '³')
        : prob.type === 'prozent-gleichung'
            ? (prob.variant === 'findeFaktor' || prob.variant === 'findeProzentsatz')
              ? `x = ${rawUserAnswer}`
              : `x = ${rawUserAnswer}${prob.unit ? ' ' + prob.unit : ''}`
            : prob.type === 'gemischte-zahlen'
              ? rawUserAnswer
            : prob.type === 'dezimalbrueche'
              ? rawUserAnswer
            : prob.type === 'anteile-bruchteile'
              ? prob.variant === 'anteil' ? rawUserAnswer : `${rawUserAnswer} ${prob.answerUnit || prob.unit}`
            : rawUserAnswer
      setMistakeState({
        canRetry: !limitReached && ((prob.type === 'hauptnenner' && !isHauptnennerRetry) || (isRationalDrawing && !isRationalDrawingRetry)),
        userAnswerDisplay,
        correctAnswerDisplay: formatCorrectAnswerOptions(prob).join('\n'),
        field: prob.type === 'prozent-gleichung' ? 'result' : 'other',
        trainingLimitReached: limitReached
      })
      setTimerPaused(true)
    }
  }

  const dismissMistake = () => {
    if (mistakeState?.trainingLimitReached || trainingAbortPending) {
      finishTrainingAfterErrorLimit()
      return
    }
    if (mistakeState?.canRetry) {
      setMistakeState(null)
      setTimerPaused(false)
      return
    }
    setMistakeState(null)
    setTimerPaused(false)
    setInputValue('')
    setSchriftlichInput({ digits: [], parsed: '', valid: false })
    const nextIndex = current + 1
    if (nextIndex + 20 >= problems.length) {
      const moreProblems = generateProblems(BATCH_SIZE, activeCategory, gameSettingsRef.current)
      setProblems(prev => {
        const offset = prev.length
        return [...prev, ...moreProblems.map(p => ({ ...p, id: p.id + offset }))]
      })
    }
    setCurrent(nextIndex)

    if (roomId && !isSinglePlayer) {
      const progress = Math.min(99, ((gameDurationRef.current - timeLeft) / gameDurationRef.current) * 100)
      updateProgress(roomId, progress, answers)
      savePersistentProgress(null, nextIndex)
    }
  }

  const correctCount = answers.filter(a => a.isCorrect).length
  const wrongCount = answers.filter(a => !a.isCorrect).length
  const ratingThresholds = assignmentContext?.policy?.ratingThresholds || getCategoryRatingThresholds(activeCategory)
  const resultRating = getCategoryAttemptRating(activeCategory, isTimeTrial ? { correctCount, answers } : correctCount, ratingThresholds)
  const scoreRange = assignmentContext ? [ratingThresholds[0], ratingThresholds[3]] : getCategoryPerformanceScore(activeCategory)
  // bump key changes every time a correct answer is added, triggering re-animation
  const scoreBumpKey = correctCount

  const reviewAnswers = answers
  const schriftlichSolutionRevealed = trainingAbortPending || mistakeState?.field === 'schriftlich'
  const selectedAnswer = reviewAnswers.find(a => a.id === selectedAnswerId) || reviewAnswers[0] || null
  const selectedAnswerIndex = reviewAnswers.indexOf(selectedAnswer)

  const handleReviewTabKeyDown = event => {
    const offsets = { ArrowRight: 1, ArrowLeft: -1 }
    let index
    if (event.key === 'Home') index = 0
    else if (event.key === 'End') index = reviewAnswers.length - 1
    else if (event.key in offsets) index = (selectedAnswerIndex + offsets[event.key] + reviewAnswers.length) % reviewAnswers.length
    else return
    event.preventDefault()
    setSelectedAnswerId(reviewAnswers[index].id)
    const tab = event.currentTarget.querySelectorAll('[role="tab"]')[index]
    tab.focus()
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (answerAdvanceTimerRef.current) clearTimeout(answerAdvanceTimerRef.current)
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current)
        countdownTimerRef.current = null
      }
      if (gameTimerRef.current) {
        clearInterval(gameTimerRef.current)
        gameTimerRef.current = null
      }
    }
  }, [])

  // Training results are persisted only when the current browser has a student
  // session. Public training remains available without a student account.
  useEffect(() => {
    if (!finished || !isSinglePlayer || examContext || trainingReportedRef.current) return
    trainingReportedRef.current = true
    fetch('/api/student/practice-sessions', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: activeCategory,
        assignmentId: assignmentContext?.id || null,
        durationSeconds: isTimeTrial ? Math.min(7200, answers[0]?.elapsedSeconds ?? taskElapsed) : gameDurationRef.current,
        answers
      })
    }).catch(() => {})
  }, [finished, isSinglePlayer, examContext, activeCategory, answers])

  // The visible continue button receives focus after an error, so Enter activates it.
  useEffect(() => {
    if (!mistakeState) return
    requestAnimationFrame(() => weiterButtonRef.current?.focus())
  }, [mistakeState])

  // Virtual keyboard visibility: OS heuristic for default, persisted in a cookie.
  // Android / iOS → show by default. Windows / macOS → hide by default.
  const [showVirtualKB, setShowVirtualKB] = useState(() => {
    if (typeof window === 'undefined') return false
    // Check cookie first
    const cookie = document.cookie.split('; ').find(r => r.startsWith('vkb='))
    if (cookie) return cookie.split('=')[1] === '1'
    // OS heuristic
    const ua = navigator.userAgent
    const isMobile = /Android|iPhone|iPad|iPod/i.test(ua)
    return isMobile
  })

  const toggleVirtualKB = () => {
    setShowVirtualKB(v => {
      const next = !v
      document.cookie = `vkb=${next ? '1' : '0'};path=/;max-age=31536000;samesite=strict`
      return next
    })
  }

  // If a real (trusted) keyboard event is detected, auto-hide the virtual keyboard
  useEffect(() => {
    const handlePhysicalKey = (e) => {
      if (e.isTrusted && e.key && e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        setShowVirtualKB(prev => {
          if (!prev) return prev
          document.cookie = `vkb=0;path=/;max-age=31536000;samesite=strict`
          return false
        })
      }
    }
    window.addEventListener('keydown', handlePhysicalKey)
    return () => window.removeEventListener('keydown', handlePhysicalKey)
  }, [])

  // Track the last focused game input element so virtual keyboard can restore focus
  useEffect(() => {
    if (!started || finished) return
    const handler = (e) => {
      const t = e.target
      if (t && t !== document.body && t.tagName !== 'BUTTON' && t.tagName !== 'A') {
        lastGameInputRef.current = t
      }
    }
    document.addEventListener('focusin', handler, true)
    return () => document.removeEventListener('focusin', handler, true)
  }, [started, finished])

  const handleVirtualKey = (key) => {
    let el = document.activeElement
    // Fall back to last known game input if nothing is focused, or if a button/link
    // has stolen focus (happens on touch devices where mousedown fires after focus)
    if (!el || el === document.body || el.tagName === 'BUTTON' || el.tagName === 'A') {
      el = lastGameInputRef.current
      if (el) el.focus()
      el = document.activeElement
    }
    if (!el || el === document.body) return
    el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  }

  const handleSchriftlichSubmit = () => {
    if (schriftlichCheckMode) {
      setSchriftlichCheckMode(false)
      setTimerPaused(false)
    }
    submitAnswer()
  }

  return (
    <div className="app">
      <Logo />
      {toast && (
        <div className="copy-toast" role="status">{toast}</div>
      )}
      {connectionLost && (
        <div className="connection-lost-notice" role="alert">
          <span aria-hidden="true">!</span>
          Verbindung zum Server unterbrochen. Wir versuchen, dich wieder zu verbinden.
        </div>
      )}

      {!started && (
        <main className="center">
          {!isSinglePlayer && !roomState ? (
            <div className="loading">Lade Raumdaten...</div>
          ) : countdown === null ? (
            <>
              {isSinglePlayer && !examContext ? (
                <>
                  <h2>{assignmentContext ? assignmentContext.title : 'Trainingsmodus'}</h2>
                  {category === 'hauptnenner' && !assignmentContext && <CategoryConfigurator category={category} values={settings} onChange={setSettings} />}
                  {renderCategoryDescription(category)}
                  {assignmentContext ? <p>Die Einstellungen für diese Übung wurden von deiner Lehrkraft festgelegt.</p> : category !== 'hauptnenner' && <CategoryConfigurator category={category} values={settings} onChange={setSettings} />}
                  
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', justifyContent: 'center' }}>
                    <button onClick={handleStart} className="big">Starten</button>
                    {!assignmentContext && <button onClick={copyLink} className="big secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      Link kopieren
                      <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                        <rect x="9" y="7" width="9" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.5" fill="none" />
                        <rect x="4" y="4" width="9" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.5" fill="none" />
                      </svg>
                    </button>}
                  </div>
                </>
              ) : examContext ? (
                <div className="waiting-room"><p>Test wird vorbereitet…</p></div>
              ) : (
                // multiplayer player waiting state
                <div className="waiting-room">
                  <div className="waiting-animation" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                  <p className={`waiting-connection ${isConnected ? 'connected' : 'connecting'}`} role="status">
                    <span aria-hidden="true" />
                    {isConnected ? 'Mit dem Server verbunden' : 'Verbindung wird hergestellt'}
                  </p>
                  <h2>{isConnected ? 'Alles bereit!' : 'Einen Moment bitte …'}</h2>
                  <p className="waiting-room-message">
                    {isConnected
                      ? 'Warte auf den Start durch deine Lehrkraft.'
                      : 'Wir verbinden dich mit dem Raum.'}
                  </p>
                  <div className="waiting-room-details">
                    <span>Raum <strong>{roomId?.toLowerCase()}</strong></span>
                    {username && <span>Du bist <strong>{username}</strong></span>}
                    <span>Kategorie <strong>{activeCategoryLabel}</strong></span>
                  </div>
                  {renderCategoryDescription(multiplayerCategory)}
                </div>
              )}
            </>
          ) : (
            <div className="countdown">
              {countdown}
            </div>
          )}
        </main>
      )}

      {started && !finished && (
        <main>
          <div className="top-row">
            <div className="score-counter">
              <span className="score-counter__label">Richtig</span>
              <span key={scoreBumpKey} className={`score-counter__value${correctCount > 0 ? ' score-counter__value--bump' : ''}`}>{correctCount}</span>
            </div>
            <div className="player-game-progress" aria-label={`${answers.length} Aufgaben bearbeitet: ${correctCount} richtig, ${wrongCount} falsch`}>
              <div className="player-progress">
                {answers.map((answer, index) => (
                  <span
                    key={`${answer.id}-${index}`}
                    className={`progress-segment ${answer.assisted || answer.correctionPending ? 'assisted' : answer.isCorrect ? 'correct' : 'incorrect'}`}
                    aria-label={`Aufgabe ${index + 1}: ${answer.correctionPending ? 'wird verbessert' : answer.assisted ? (answer.type === 'hauptnenner' || answer.type === 'schriftlich' ? 'teilweise gelöst' : 'mit Hilfe gelöst') : answer.isCorrect ? 'richtig' : 'falsch'}`}
                    title={answer.correctionPending ? 'Wird verbessert' : answer.assisted ? (answer.type === 'hauptnenner' || answer.type === 'schriftlich' ? 'Teilweise gelöst' : 'Mit Hilfe gelöst') : answer.isCorrect ? 'Richtig' : 'Falsch'}
                  />
                ))}
                {!mistakeState && (
                  <span className="progress-segment progress-segment--current" aria-label="Aktuell bearbeitete Aufgabe" />
                )}
              </div>
            </div>
            <div className="score-timer">
              {timerVisible && <span>{isTimeTrial ? 'Benötigte Zeit' : 'Zeit'}: {formatTime(isTimeTrial ? taskElapsed : timeLeft)}</span>}
              <button
                type="button"
                className="timer-visibility-button"
                onClick={() => setTimerVisible(visible => !visible)}
                aria-label={timerVisible ? 'Timer ausblenden' : 'Timer einblenden'}
                aria-pressed={!timerVisible}
                title={timerVisible ? 'Timer ausblenden' : 'Timer einblenden'}
              >
                {timerVisible ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
                    <circle cx="12" cy="12" r="2.75" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 3l18 18M10.6 6.1A8.5 8.5 0 0 1 12 6c6 0 9.5 6 9.5 6a15.8 15.8 0 0 1-2.1 2.8M6.2 6.3C3.8 8 2.5 12 2.5 12s3.5 6 9.5 6a9.8 9.8 0 0 0 3.1-.5M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                  </svg>
                )}
              </button>
            </div>
          </div>
          {isSinglePlayer && !examContext && !persistentToken && (
            <div className="training-attempt-actions">
              {usesTrainingErrorLimit && (
                <span
                  className={`training-error-status${trainingErrorPoints >= trainingErrorLimit - 1 ? ' training-error-status--warning' : ''}`}
                  title={activeCategory.startsWith('schriftlich-') ? 'Bei schriftlichen Aufgaben zählt jeder Fehlversuch als halber Fehler.' : undefined}
                >
                  Fehler: <strong>{formatTrainingErrorPoints(trainingErrorPoints)} von {trainingErrorLimit}</strong>
                </span>
              )}
              <button type="button" className="management-link-button" onClick={restartTraining}>Versuch neu starten</button>
            </div>
          )}

          <>
            <>
              <div className={`question${flashResult === 'correct' ? ' question--correct' : ''}${mistakeState || schriftlichCheckMode ? ' question--wrong' : ''}`}>
                {flashResult === 'correct' && problems[current].type === 'schriftlich' && (
                  <div className="tick-inline" aria-hidden>
                    <svg viewBox="0 0 52 52" className="tick-svg">
                      <circle cx="26" cy="26" r="24" className="tick-circle" />
                      <path d="M14 27 l9 9 l16 -16" className="tick-check" />
                    </svg>
                  </div>
                )}
                {problems[current].type === 'hauptnenner' ? (
                  <Hauptnenner key={problems[current].id} problem={problems[current]} value={inputValue} onChange={setInputValue} onEnter={submitAnswer} showTick={flashResult === 'correct'} mistakeFeedback={mistakeState} />
                ) : problems[current].type === 'primfaktorisierung' ? (
                  <Primfaktorisierung
                    key={problems[current].id}
                    number={problems[current].number}
                    value={inputValue}
                    onChange={setInputValue}
                    onEnter={submitAnswer}
                    showTick={flashResult === 'correct'}
                    crossedOut={Boolean(mistakeState)}
                    mistakeFeedback={mistakeState}
                  />
                ) : problems[current].type === 'schriftlich' ? (
                  <>
                  {problems[current].operation === 'divide' ? <SchriftlicheDivision
                    key={problems[current].id}
                    dividend={problems[current].a}
                    divisor={problems[current].b}
                    correctDigits={problems[current].correctDigits}
                    divisionSteps={problems[current].divisionSteps}
                    onChange={setSchriftlichInput}
                    onEnter={handleSchriftlichSubmit}
                    initialState={isTimeTrial ? answers[0]?.schriftlichSnapshot : undefined}
                    checkMode={schriftlichCheckMode}
                    review={schriftlichSolutionRevealed}
                    showCorrect={schriftlichSolutionRevealed}
                  /> : <Schriftlich
                    key={problems[current].id}
                      aDigits={problems[current].aDigits}
                      bDigits={problems[current].bDigits}
                      summandsDigits={problems[current].summandsDigits}
                      correctDigits={problems[current].correctDigits}
                      partialProducts={problems[current].partialProducts}
                      operation={problems[current].operation}
                      onChange={setSchriftlichInput}
                    onEnter={handleSchriftlichSubmit}
                    initialState={isTimeTrial ? answers[0]?.schriftlichSnapshot : undefined}
                    checkMode={schriftlichCheckMode}
                    review={schriftlichSolutionRevealed}
                    showCorrect={schriftlichSolutionRevealed}
                  />}
                    {trainingAbortPending ? (
                      <p className="schriftlich-correction-hint">Du hast die Fehlergrenze erreicht. Hier siehst du die richtige Lösung.</p>
                    ) : mistakeState?.field === 'schriftlich' ? (
                      <p className="schriftlich-correction-hint">Auch nach der Verbesserung ist noch ein Fehler enthalten. Hier siehst du die richtige Lösung.</p>
                    ) : schriftlichCheckMode && (
                      <p className="schriftlich-correction-hint">{isTimeTrial ? 'Du kannst deine Lösung einmal korrigieren. Dafür wird ein Stern abgezogen. Die Zeit läuft weiter.' : 'Noch nicht ganz richtig — bitte korrigiere die falschen Zahlen.'}</p>
                    )}
                    <div className="question-bottom-actions">
                      <button
                        type="button"
                        className="big schriftlich-check-button"
                        onClick={schriftlichSolutionRevealed ? dismissMistake : handleSchriftlichSubmit}
                        disabled={!schriftlichSolutionRevealed && (!schriftlichInput?.valid || flashResult === 'correct')}
                      >
                        {trainingAbortPending ? 'Ergebnis ansehen' : schriftlichSolutionRevealed ? 'Weiter' : 'Prüfen'}
                      </button>
                    </div>
                  </>
                ) : problems[current].type === 'multiplication' ? (
                  <Einmaleins
                    key={problems[current].id}
                    a={problems[current].a}
                    b={problems[current].b}
                    value={inputValue}
                    onChange={setInputValue}
                    onEnter={submitAnswer}
                    showTick={flashResult === 'correct'}
                    crossedOut={Boolean(mistakeState)}
                    mistakeFeedback={mistakeState}
                  />
                ) : problems[current].type === 'negative' ? (
                  <Negative
                    key={problems[current].id}
                    a={problems[current].a}
                    b={problems[current].b}
                    operator={problems[current].operator}
                    value={inputValue}
                    onChange={setInputValue}
                    onEnter={submitAnswer}
                    explicitPlus={problems[current].explicitPlus}
                    showTick={flashResult === 'correct'}
                    crossedOut={Boolean(mistakeState)}
                    mistakeFeedback={mistakeState}
                  />
                ) : problems[current].type === 'gemischte-zahlen' ? (
                  <GemischteZahlen
                    key={problems[current].id}
                    problem={problems[current]}
                    value={inputValue}
                    onChange={setInputValue}
                    onEnter={submitAnswer}
                    showTick={flashResult === 'correct'}
                    crossedOut={Boolean(mistakeState)}
                    mistakeFeedback={mistakeState}
                  />
                ) : problems[current].variant === 'written-division' ? (
                  <DecimalDivision key={problems[current].id} problem={problems[current]} value={inputValue} onChange={setInputValue} onWorkChange={setSchriftlichInput} onEnter={submitAnswer} showTick={flashResult === 'correct'} mistakeFeedback={mistakeState} correctionMode={isTimeTrial && answers[0]?.isCorrect === false} initialState={isTimeTrial ? answers[0]?.schriftlichSnapshot : undefined} />
                ) : problems[current].type === 'dezimalbrueche' ? (
                  <Dezimalbrueche
                    key={problems[current].id}
                    problem={problems[current]}
                    reductionSteps={decimalReduction?.problem === problems[current] ? decimalReduction.steps : []}
                    value={inputValue}
                    onChange={setInputValue}
                    onEnter={submitAnswer}
                    showTick={flashResult === 'correct'}
                    crossedOut={Boolean(mistakeState)}
                    mistakeFeedback={mistakeState}
                  />
                ) : problems[current].type === 'dezimalrechnen' ? (
                  <DecimalCalculation
                    key={problems[current].id}
                    problem={problems[current]}
                    value={inputValue}
                    onChange={setInputValue}
                    onEnter={submitAnswer}
                    showTick={flashResult === 'correct'}
                    mistakeFeedback={mistakeState}
                  />
                ) : problems[current].type === 'anteile-bruchteile' ? (
                  <AnteileBruchteile
                    key={problems[current].id}
                    problem={problems[current]}
                    value={inputValue}
                    onChange={setInputValue}
                    onEnter={submitAnswer}
                    showTick={flashResult === 'correct'}
                    crossedOut={Boolean(mistakeState)}
                    mistakeFeedback={mistakeState}
                  />
                ) : problems[current].type === RATIONAL_CATEGORY ? (
                  <GebrochenRationaleFunktionen key={problems[current].id} problem={problems[current]} correctionMode={answers.some(answer => answer.id === problems[current].id && answer.correctionPending)} checkedValue={answers.find(answer => answer.id === problems[current].id && answer.correctionPending)?.user} value={inputValue} onChange={setInputValue} onEnter={submitAnswer} showTick={flashResult === 'correct'} mistakeFeedback={mistakeState} />
                ) : isLinearProblem(problems[current]) ? (
                  <LineareFunktionen key={problems[current].id} problem={problems[current]} value={inputValue} onChange={setInputValue} onEnter={submitAnswer} showTick={flashResult === 'correct'} mistakeFeedback={mistakeState} />
                ) : problems[current].type === 'wurzeln' ? (
                  <Wurzeln key={problems[current].id} problem={problems[current]} value={inputValue} onChange={setInputValue} onEnter={submitAnswer} showTick={flashResult === 'correct'} mistakeFeedback={mistakeState} />
                ) : problems[current].type === 'binomische' ? (
                  <Binomische
                    key={problems[current].id}
                    expression={problems[current].expression}
                    value={inputValue}
                    onChange={setInputValue}
                    onEnter={submitAnswer}
                    showTick={flashResult === 'correct'}
                    crossedOut={Boolean(mistakeState)}
                    mistakeFeedback={mistakeState}
                  />
                ) : problems[current].type === 'prozent-gleichung' ? (
                  <ProzentGleichung
                    key={problems[current].id}
                    problem={problems[current]}
                    onEnter={submitAnswer}
                    onEquationError={recordEquationError}
                    showTick={flashResult === 'correct'}
                    crossedOutEquation={false}
                    crossedOutResult={mistakeState?.field === 'result'}
                    mistakeFeedback={mistakeState?.field === 'equation' || mistakeState?.field === 'result' ? { ...mistakeState, onContinue: dismissMistake } : null}
                    continueButtonRef={weiterButtonRef}
                  />
                ) : null}
                {mistakeState && problems[current].type !== 'prozent-gleichung' && problems[current].type !== 'schriftlich' && (
                  <div className="question-bottom-actions">
                    <button ref={weiterButtonRef} onClick={dismissMistake} className="big">{mistakeState.trainingLimitReached ? 'Ergebnis ansehen' : mistakeState.canRetry ? 'Verbessern' : 'Weiter'}</button>
                  </div>
                )}
              </div>

              <div className="controls">
                <button
                  className="virtual-kb-toggle"
                  onMouseDown={e => e.preventDefault()}
                  onClick={toggleVirtualKB}
                  aria-label={showVirtualKB ? 'Tastatur ausblenden' : 'Tastatur einblenden'}
                  title={showVirtualKB ? 'Tastatur ausblenden' : 'Tastatur einblenden'}
                >
                  <svg aria-hidden width="1.3em" height="1.3em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="5" width="20" height="14" rx="2"/>
                    <line x1="6" y1="9" x2="6" y2="9" strokeWidth="3"/>
                    <line x1="10" y1="9" x2="10" y2="9" strokeWidth="3"/>
                    <line x1="14" y1="9" x2="14" y2="9" strokeWidth="3"/>
                    <line x1="18" y1="9" x2="18" y2="9" strokeWidth="3"/>
                    <line x1="6" y1="13" x2="6" y2="13" strokeWidth="3"/>
                    <line x1="10" y1="13" x2="10" y2="13" strokeWidth="3"/>
                    <line x1="14" y1="13" x2="14" y2="13" strokeWidth="3"/>
                    <line x1="18" y1="13" x2="18" y2="13" strokeWidth="3"/>
                    <line x1="8" y1="17" x2="16" y2="17" strokeWidth="3"/>
                  </svg>
                </button>
              </div>
              {showVirtualKB && !mistakeState && (
                <VirtualKeyboard
                  category={problems[current]?.mental ? 'multiplication' : problems[current]?.type}
                  variable={problems[current]?.variable}
                  onKey={handleVirtualKey}
                />
              )}
            </>

        </>
        </main>
      )}

      {finished && (
        <main>
          <h2>{trainingAborted ? 'Versuch beendet' : 'Ergebnis'}</h2>
          {trainingAborted && (
            <div className="training-abort-message" role="status">
              <strong>Du hast die Fehlergrenze erreicht.</strong>
              <span>Das ist nicht schlimm – übe die schwierigen Aufgaben noch einmal und versuche es doch gleich nochmal!</span>
            </div>
          )}
          {persistentToken && <div role="status" aria-live="polite">
            {submissionStatus === 'saved' ? <p>✓ Deine Abgabe ist gespeichert.</p> : submissionStatus === 'error' ? <><p className="error">Die Abgabe ist noch nicht gespeichert. {submissionError}</p><button className="big" onClick={submitPersistentExam}>Abgabe erneut senden</button></> : <p>Deine Abgabe wird gespeichert. Bitte lasse dieses Fenster geöffnet.</p>}
          </div>}
          <div className="summary">
            <div className="result-score-hero">
              <span className="result-score-number">{isTimeTrial ? formatTime(answers[0]?.elapsedSeconds ?? taskElapsed) : correctCount}</span>
              <span className="result-score-label">{isTimeTrial ? 'benötigte Zeit' : 'richtig gelöst'}</span>
            </div>
            <div className="result-meta">
              {isTimeTrial ? <span>{correctCount ? 'Aufgabe richtig gelöst.' : 'Aufgabe nach zwei Versuchen nicht gelöst.'}{answers[0]?.correctionUsed && ' Ein Stern Abzug für die Korrektur.'}</span> : <><span>Falsch: <strong>{wrongCount}</strong></span><span>Gesamt: <strong>{answers.length}</strong></span></>}
            </div>

            <div className="performance">
              {!isTimeTrial && <ProgressBar correctCount={correctCount} ratingThresholds={ratingThresholds} />}
              <div className="performance-comment">
                <div className="result-rating">
                  <strong>{resultRating.label}</strong>
                  <span className="result-rating-stars" role="img" aria-label={`${resultRating.stars} von 5 Sternen`}>
                    <span aria-hidden="true">{'★'.repeat(resultRating.stars)}<span className="result-rating-stars-empty">{'☆'.repeat(5 - resultRating.stars)}</span></span>
                  </span>
                </div>
                {!assignmentContext && !isTimeTrial && <div className="result-performance-message">{getScoreComment(correctCount, scoreRange)}</div>}
              </div>
            </div>
          </div>

          {isSinglePlayer && !examContext && (
            <div className="actions">
              <button onClick={handleStart} className="big">Nochmal versuchen</button>
            </div>
          )}

          <section className="answer-tabs-review" aria-labelledby="answer-review-heading">
            <h3 id="answer-review-heading">{reviewAnswers.length === 1 ? 'Detailansicht' : 'Detailansicht der Aufgaben'}</h3>
            {selectedAnswer ? <>
              {reviewAnswers.length > 1 && <div className="answer-review-tabs" role="tablist" aria-label="Aufgaben" onKeyDown={handleReviewTabKeyDown}>
                {reviewAnswers.map((answer, index) => <button
                  key={answer.id}
                  type="button"
                  role="tab"
                  id={`answer-tab-${index}`}
                  aria-controls="answer-review-panel"
                  aria-selected={index === selectedAnswerIndex}
                  aria-label={`Aufgabe ${index + 1}: ${answer.isCorrect ? 'richtig' : 'falsch'}${answer.assisted ? ', mit Verbesserung' : ''}`}
                  tabIndex={index === selectedAnswerIndex ? 0 : -1}
                  className={`answer-review-tab answer-review-tab--${answer.isCorrect ? 'correct' : 'wrong'}`}
                  onClick={() => setSelectedAnswerId(answer.id)}
                ><span aria-hidden="true">{answer.isCorrect ? '✓' : '✗'}</span> {index + 1}</button>)}
              </div>}
              <div id="answer-review-panel" role={reviewAnswers.length > 1 ? 'tabpanel' : undefined} aria-labelledby={reviewAnswers.length > 1 ? `answer-tab-${selectedAnswerIndex}` : undefined} tabIndex={reviewAnswers.length > 1 ? 0 : undefined}>
                {reviewAnswers.length > 1 && <h4>Aufgabe {selectedAnswerIndex + 1} von {reviewAnswers.length}</h4>}
                <AnswerReview ratingThresholds={ratingThresholds} key={selectedAnswer.id} answer={selectedAnswer} inputLabel="Meine Eingabe" showSolution={reviewAnswers.length !== 1 || !selectedAnswer.isCorrect} />
              </div>
            </> : <p>Es wurden noch keine Aufgaben beantwortet.</p>}
          </section>

        </main>
      )}

    </div>
  )
}
