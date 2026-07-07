const numberFormatter = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 0
})

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
})

const dateTimeFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
})

export function formatAriary(amount: number): string {
  return `${numberFormatter.format(Math.round(amount))} Ar`
}

export function formatNumber(amount: number): string {
  return numberFormatter.format(amount)
}

export function formatDate(value: string | Date): string {
  return dateFormatter.format(new Date(value))
}

export function formatDateTime(value: string | Date): string {
  return dateTimeFormatter.format(new Date(value))
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}
