/** Extrait un message d'erreur lisible depuis une rejection IPC Electron ou une Error classique. */
export function getErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    // Electron préfixe les erreurs IPC par "Error invoking remote method 'canal': Error: <message>"
    const match = err.message.match(/Error invoking remote method '[^']*':\s*(?:Error:\s*)?(.+)/s)
    return (match?.[1] ?? err.message).trim()
  }
  return String(err)
}
