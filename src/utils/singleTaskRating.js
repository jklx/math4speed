export const SINGLE_TASK_TIME_LIMITS = [180, 220, 260, 300]

export function getSingleTaskRating(attempt = {}, timeLimits = SINGLE_TASK_TIME_LIMITS) {
  const answer = attempt.answers?.[0]
  const elapsedSeconds = Number(attempt.elapsedSeconds ?? answer?.elapsedSeconds ?? attempt.durationSeconds)
  const solved = Number(attempt.correctCount ?? (answer?.isCorrect ? 1 : 0)) > 0
  const correctionUsed = Boolean(attempt.correctionUsed || answer?.correctionUsed || answer?.assisted)
  const baseStars = solved && Number.isFinite(elapsedSeconds) && elapsedSeconds >= 0
    ? 1 + (timeLimits || SINGLE_TASK_TIME_LIMITS).filter(limit => elapsedSeconds <= limit).length
    : 0
  const stars = Math.max(0, baseStars - (correctionUsed ? 1 : 0))
  const labels = ['Nicht gelöst', 'Weiterüben', 'OK', 'Gut', 'Super', 'Hervorragend']
  return { stars, label: solved && stars === 0 ? 'Weiterüben' : labels[stars], elapsedSeconds, correctionUsed }
}
