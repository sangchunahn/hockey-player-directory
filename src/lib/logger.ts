// src/lib/logger.ts
// Shared operational logger for the hockey staff app.
// Goal: consistent, secret-safe messages a human can scan in Vercel runtime
// logs during a live game — see docs/ops-runbook.md, which this file is the
// log-reading half of. No external logging SaaS; console output only.

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export type LogContext = Record<string, unknown>

const SENSITIVE_KEY_PATTERN = /password|token|secret|authorization|cookie|session/i

function scrubContext(context?: LogContext): LogContext | undefined {
  if (!context) return undefined

  const cleaned: LogContext = {}
  for (const [key, value] of Object.entries(context)) {
    cleaned[key] = SENSITIVE_KEY_PATTERN.test(key) ? '[redacted]' : value
  }
  return cleaned
}

function emit(level: LogLevel, message: string, context?: LogContext): void {
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    context: scrubContext(context),
  }

  // Structured JSON line so Vercel runtime logs and the browser console stay
  // greppable (see docs/ops-runbook.md "Where logs live").
  const line = JSON.stringify(entry)

  switch (level) {
    case 'error':
      console.error(line)
      break
    case 'warn':
      console.warn(line)
      break
    case 'debug':
      console.debug(line)
      break
    default:
      console.info(line)
  }
}

export const logger = {
  debug: (message: string, context?: LogContext) => emit('debug', message, context),
  info: (message: string, context?: LogContext) => emit('info', message, context),
  warn: (message: string, context?: LogContext) => emit('warn', message, context),
  error: (message: string, context?: LogContext) => emit('error', message, context),
}

// Example call sites (do not paste secrets):
// logger.info('staff.roster.viewed', { playerId })
// logger.error('staff.auth.failed', { reason: 'invalid_credentials' })
