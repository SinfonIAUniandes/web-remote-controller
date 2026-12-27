import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join, resolve } from 'node:path'
import type { Plugin } from 'vite'

/*
 * Guarda la decoración de las tarjetas desde el editor de la app (components/decor-editor). Una página no puede escribir archivos,
 * así que el editor le manda el JSON al servidor de desarrollo y este lo escribe en src/theme/decorations/<paleta>.json.
 *
 * Solo existe con `npm run dev` (`apply: 'serve'`): el build no lo incluye. Y es deliberadamente limitado:
 *   · solo reescribe archivos que YA están en esa carpeta (no crea ni toca ningún otro),
 *   · solo acepta peticiones hechas desde este mismo ordenador y desde la propia app, aunque se use `--host`,
 *   · comprueba la forma de los datos antes de escribir.
 */

export const DECOR_ENDPOINT = '/__decor/'
const DECOR_DIR = resolve(import.meta.dirname, 'src/theme/decorations')
const MAX_BYTES = 1024 * 1024
const TARGETS = ['desk', 'mobile']
const LOCAL_ADDRESSES = ['127.0.0.1', '::1', '::ffff:127.0.0.1']
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]']

type DecorData = Record<string, Record<string, Record<string, unknown>[]>>

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

// { <tarjeta>: { desk?: [figura...], mobile?: [figura...] } }, y cada figura con su nombre en `figure`
const isDecorData = (data: unknown): data is DecorData =>
  isObject(data) &&
  Object.values(data).every(
    (card) =>
      isObject(card) &&
      Object.entries(card).every(
        ([target, figures]) =>
          TARGETS.includes(target) &&
          Array.isArray(figures) &&
          figures.every((figure) => isObject(figure) && typeof figure.figure === 'string'),
      ),
  )

// Una figura por línea: así en git se ve qué figura cambió, y no veinte líneas por cada una
export const formatDecor = (data: DecorData): string => {
  const cards = Object.entries(data).map(([card, lists]) => {
    const targets = Object.entries(lists).map(
      ([target, figures]) => `    ${JSON.stringify(target)}: [\n${figures.map((figure) => `      ${JSON.stringify(figure)}`).join(',\n')}\n    ]`,
    )
    return `  ${JSON.stringify(card)}: {\n${targets.join(',\n')}\n  }`
  })
  return cards.length ? `{\n${cards.join(',\n')}\n}\n` : '{}\n'
}

const readBody = (req: IncomingMessage) =>
  new Promise<string>((resolveBody, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > MAX_BYTES) reject(new Error('Demasiado grande'))
      else chunks.push(chunk)
    })
    req.on('end', () => resolveBody(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })

const reply = (res: ServerResponse, status: number, body: Record<string, unknown>) => {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

// La petición sale de este ordenador y de la propia app: ni de otro equipo de la red, ni de otra página abierta en el navegador
const isLocalRequest = (req: IncomingMessage) => {
  const { host = '', origin = '' } = req.headers
  return (
    LOCAL_ADDRESSES.includes(req.socket.remoteAddress ?? '') &&
    LOCAL_HOSTS.includes(host.replace(/:\d+$/, '')) &&
    origin.replace(/^https?:\/\//, '') === host
  )
}

export const decorPlugin = (): Plugin => {
  // Lo último que escribió el editor en cada archivo: ese cambio no tiene que recargar la página (el editor ya lo muestra)
  const written = new Map<string, string>()

  return {
    name: 'decor-save',
    apply: 'serve',

    configureServer(server) {
      server.middlewares.use(DECOR_ENDPOINT, async (req, res) => {
        if (req.method !== 'POST') return reply(res, 405, { error: 'Método no permitido' })
        if (!isLocalRequest(req)) return reply(res, 403, { error: 'Solo se puede guardar desde el ordenador donde corre "npm run dev"' })
        if (!req.headers['content-type']?.startsWith('application/json')) return reply(res, 415, { error: 'Se esperaba JSON' })

        // Se busca el nombre entre los archivos que hay, en vez de construir una ruta con lo que llega
        const name = `${(req.url ?? '').replace(/^\//, '').replace(/\?.*$/, '')}.json`
        const file = readdirSync(DECOR_DIR).find((entry) => entry === name)
        if (!file) return reply(res, 404, { error: 'Esa paleta no tiene archivo de decoración' })

        try {
          const data: unknown = JSON.parse(await readBody(req))
          if (!isDecorData(data)) return reply(res, 400, { error: 'Los datos no tienen la forma esperada' })
          const path = join(DECOR_DIR, file)
          const text = formatDecor(data)
          written.set(file, text)
          writeFileSync(path, text)
          reply(res, 200, { ok: true })
        } catch (error) {
          reply(res, 400, { error: error instanceof Error ? error.message : 'No se pudo guardar' })
        }
      })
    },

    // Si el cambio lo hizo el propio editor no se recarga nada; si el archivo se editó a mano (o cambió con git), sí
    hotUpdate({ file }) {
      const name = file.split('/').pop() ?? ''
      if (!file.includes('/src/theme/decorations/') || !written.has(name)) return
      if (readFileSync(file, 'utf8') === written.get(name)) return []
    },
  }
}
