// All denominators require division after cancellation; familiar thirds,
// sixths, ninths and terminating decimals are deliberately excluded.
export const DECIMAL_DIVISORS = [7, 11, 12, 13, 14, 15, 17, 18, 19, 21, 22, 24, 26, 27, 28, 33, 36, 37]

export function createDecimalDivisionProblem(numerator, denominator, roundingPlaces = 2) {
  const whole = Math.floor(numerator / denominator)
  const seen = new Map()
  const decimalDigits = []
  let remainder = numerator % denominator
  while (remainder && !seen.has(remainder)) {
    seen.set(remainder, decimalDigits.length)
    remainder *= 10
    decimalDigits.push(Math.floor(remainder / denominator))
    remainder %= denominator
  }
  const prefixLength = seen.get(remainder) ?? decimalDigits.length
  const periodLength = remainder ? decimalDigits.length - prefixLength : 0
  const rounded = periodLength > 3
  const places = rounded ? roundingPlaces : null
  const workPlaces = rounded ? places + 1 : decimalDigits.length
  const correctDigits = []
  const divisionSteps = []
  const integerDigits = String(numerator)
  let partial = 0
  for (let index = 0; index < integerDigits.length + workPlaces; index++) {
    partial = partial * 10 + Number(integerDigits[index] ?? 0)
    const quotientDigit = Math.floor(partial / denominator)
    if (index < integerDigits.length - 1 && !correctDigits.length && quotientDigit === 0) continue
    const product = quotientDigit * denominator
    remainder = partial - product
    correctDigits.push(quotientDigit)
    divisionSteps.push({ partial, product, remainder, endIndex: index })
    partial = remainder
  }
  const exact = `${whole},${decimalDigits.slice(0, prefixLength).join('')}(${decimalDigits.slice(prefixLength).join('')})`
  const scale = 10 ** (places ?? 0)
  const roundedInteger = Math.floor(numerator * scale / denominator + 0.5)
  const correct = rounded
    ? `${Math.floor(roundedInteger / scale)},${String(roundedInteger % scale).padStart(places, '0')}`
    : exact
  return {
    type: 'dezimalbrueche', variant: 'written-division', direction: 'fraction-to-decimal',
    numerator, denominator, isRecurring: true, decimalDisplay: correct, correct,
    roundingPlaces: places, workPlaces, correctDigits, divisionSteps,
    quotientDecimalIndex: String(whole).length,
    expression: `${numerator}/${denominator}`,
  }
}

export function validateDecimalDivision(snapshot, answer, problem) {
  const digits = snapshot?.digits ?? []
  const requiredDigits = problem.quotientDecimalIndex + problem.roundingPlaces
  const quotientCorrect = digits.length === problem.correctDigits.length && digits.every((value, index) => (
    problem.roundingPlaces && index === requiredDigits && value === ''
  ) || String(value) === String(problem.correctDigits[index]))
  const commaCorrect = snapshot?.quotientDecimalIndex === problem.quotientDecimalIndex
  const candidate = String(answer ?? '').trim().replace(/\u2063(\d+)$/, '($1)')
  const roundedCorrect = /^\d+(?:[,.]\d+)?$/.test(candidate) && Number(candidate.replace(',', '.')) === Number(problem.correct.replace(',', '.'))
  return {
    valid: candidate !== '',
    isCorrect: quotientCorrect && commaCorrect && (problem.roundingPlaces ? roundedCorrect : candidate.replace(/\s/g, '').replace('.', ',') === problem.correct),
    parsed: candidate,
  }
}
