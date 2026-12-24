import { format, parseISO, isValid } from 'date-fns'

export function parseDraftDate(rawDate) {
  const trimmed = String(rawDate || '').trim()
  if (!trimmed) return null
  const parsed = /^\d{4}-\d{2}-\d{2}/.test(trimmed)
    ? parseISO(trimmed.slice(0, 10))
    : new Date(trimmed)
  return isValid(parsed) ? parsed : null
}

export function formatDraftDate(rawDate) {
  if (!rawDate) return null
  const parsed = rawDate instanceof Date ? rawDate : parseDraftDate(rawDate)
  return parsed && isValid(parsed)
    ? `${format(parsed, 'yyyy-MM-dd')} 00:00:00`
    : null
}

export function parsePublicationYear(rawDate) {
  const value = rawDate != null ? String(rawDate) : ''
  return value ? value.split('-')[0] : ''
}

export function formatContact(contact) {
  return [contact && contact.name, contact && contact.email]
    .filter(Boolean)
    .join(', ')
}

export function parseContactValue(rawValue) {
  const parts = String(rawValue || '').split(', ')
  const email = parts.find((part) => part.includes('@')) || ''
  const name = parts.length === 1 && email ? '' : parts[0] || ''
  return { name, email }
}
