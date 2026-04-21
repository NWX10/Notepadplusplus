// Tiny logger that stays silent in production builds but keeps useful signal in dev.
// Errors always log so we still see real failures in production diagnostics.

const isDev = import.meta.env?.DEV === true

type LogArg = unknown

function noop(): void {}

export const log = isDev
  ? {
      debug: (scope: string, ...args: LogArg[]): void => {
        // eslint-disable-next-line no-console
        console.debug(`[${scope}]`, ...args)
      },
      info: (scope: string, ...args: LogArg[]): void => {
        // eslint-disable-next-line no-console
        console.log(`[${scope}]`, ...args)
      },
      warn: (scope: string, ...args: LogArg[]): void => {
        // eslint-disable-next-line no-console
        console.warn(`[${scope}]`, ...args)
      },
      error: (scope: string, ...args: LogArg[]): void => {
        // eslint-disable-next-line no-console
        console.error(`[${scope}]`, ...args)
      }
    }
  : {
      debug: noop as (scope: string, ...args: LogArg[]) => void,
      info: noop as (scope: string, ...args: LogArg[]) => void,
      warn: noop as (scope: string, ...args: LogArg[]) => void,
      error: ((scope: string, ...args: LogArg[]): void => {
        // eslint-disable-next-line no-console
        console.error(`[${scope}]`, ...args)
      }) as (scope: string, ...args: LogArg[]) => void
    }
