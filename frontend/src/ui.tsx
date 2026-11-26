import { cloneElement, useEffect, useId, useRef, type ReactElement, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ApiError } from './api'
import type { Stage } from './types'

export function Icon({ name }: { name: string }) {
  return (
    <span className="icon" aria-hidden="true">
      {name}
    </span>
  )
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="page-header">
      <h1>{title}</h1>
      {children}
    </header>
  )
}

export function StageLabel({ stage }: { stage: Stage }) {
  return (
    <span className="stage-label" data-stage={stage}>
      <i aria-hidden="true" />
      {stage}
    </span>
  )
}

export function LateLabel() {
  return (
    <span className="late-label">
      <Icon name="warning" />
      Late
    </span>
  )
}

export function Loading({ error }: { error?: ApiError }) {
  return error ? (
    <p className="message error" role="alert">
      {error.message}
    </p>
  ) : (
    <p className="message" role="status">
      Loading…
    </p>
  )
}

export function Missing({ error, back, label }: { error: ApiError; back: string; label: string }) {
  return (
    <section className="panel">
      <PageHeader title={error.status === 404 ? 'Record unavailable' : 'Unable to load record'} />
      <p role="alert">{error.message}</p>
      <Link className="button" to={back}>
        Back to {label}
      </Link>
    </section>
  )
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useId()
  useEffect(() => {
    const modal = dialog.current
    modal?.showModal()
    return () => modal?.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-labelledby={heading}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div className="dialog-header">
        <h2 id={heading}>{title}</h2>
        <button className="icon-button" onClick={onClose} aria-label="Close">
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  )
}

type FieldControl = ReactElement<{
  id?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}>

export function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: FieldControl
}) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, {
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error ? `${id}-error` : undefined,
      })}
      {error && (
        <p id={`${id}-error`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export function FormError({ error }: { error?: ApiError }) {
  if (!error) return null
  const message =
    error.fields.form ?? (Object.keys(error.fields).length === 0 ? error.message : null)
  return (
    message && (
      <p className="message error" role="alert">
        {message}
      </p>
    )
  )
}

export function FormActions({
  onClose,
  busy,
  action = 'Save',
  danger = false,
}: {
  onClose: () => void
  busy: boolean
  action?: string
  danger?: boolean
}) {
  return (
    <div className="form-actions">
      <button type="button" className="button secondary" onClick={onClose}>
        Cancel
      </button>
      <button className={`button ${danger ? 'danger' : 'primary'}`} disabled={busy}>
        {action}
      </button>
    </div>
  )
}
