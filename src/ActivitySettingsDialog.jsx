import React, { useEffect, useId, useRef } from 'react'

export default function ActivitySettingsDialog({ title, description, submitLabel, busy = false, onClose, onSubmit, children }) {
  const dialogRef = useRef(null)
  const titleId = useId()
  const descriptionId = useId()
  const formId = useId()

  useEffect(() => {
    const trigger = document.activeElement
    const dialog = dialogRef.current
    dialog.showModal()
    return () => {
      dialog.close()
      if (trigger?.isConnected) trigger.focus()
    }
  }, [])

  return <dialog ref={dialogRef} className="activity-dialog activity-settings-dialog" aria-labelledby={titleId} aria-describedby={descriptionId} onCancel={event => { event.preventDefault(); if (!busy) onClose() }}>
    <header className="activity-settings-header">
      <span className="activity-settings-eyebrow">Einstellungen</span>
      <h2 id={titleId}>{title}</h2>
      <p id={descriptionId}>{description}</p>
      <button className="dialog-close" type="button" aria-label="Dialog schließen" disabled={busy} onClick={onClose}>×</button>
    </header>
    <form id={formId} className="activity-editor activity-settings-body" onSubmit={onSubmit}>{children}</form>
    <footer className="activity-settings-footer">
      <button type="button" className="activity-secondary-button" disabled={busy} onClick={onClose}>Abbrechen</button>
      <button type="submit" form={formId} className="big" disabled={busy}>{submitLabel}</button>
    </footer>
  </dialog>
}
