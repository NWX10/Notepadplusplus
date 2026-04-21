// Tiny logger for the Electron main process. Errors always log; debug/info/warn
// are silenced in production unless DEBUG_PROD is set so we don't leak noise into
// release artifacts (or burn cycles formatting strings nobody will read).
const isDev =
  !!process.env['ELECTRON_RENDERER_URL'] ||
  process.env['NODE_ENV'] !== 'production' ||
  process.env['DEBUG_PROD'] === '1'

type LogArg = unknown

function noop(): void {}

export const log = isDev
  ? {
      debug: (scope: string, ...args: LogArg[]): void => {
        // eslint-disable-next-line no-console
        console.log(`[${scope}]`, ...args)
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

export const isDevBuild = isDev
