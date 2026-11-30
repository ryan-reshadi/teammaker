import {
  solve,
  type SolveResult,
  type SolverOptions,
  type SolverPlayer,
  type SolverRequest,
} from '../shared/balance'
import {
  optimize,
  type OptimizeOptions,
  type OptimizeRequest,
  type OptimizeResult,
} from '../shared/optimize'

type WorkerRequest = SolverRequest | OptimizeRequest
type WorkerResponse = {
  id: number
  result?: SolveResult | OptimizeResult
  error?: string
}

let worker: Worker | null = null
let sequence = 0
const pending = new Map<
  number,
  { resolve: (result: unknown) => void; reject: (error: Error) => void }
>()

function ensureWorker(): Worker {
  if (worker) return worker
  const next = new Worker(new URL('./solver.worker.ts', import.meta.url), {
    type: 'module',
  })
  next.onmessage = (event: MessageEvent<WorkerResponse>) => {
    const entry = pending.get(event.data.id)
    if (!entry) return
    pending.delete(event.data.id)
    if (event.data.error) entry.reject(new Error(event.data.error))
    else if (event.data.result) entry.resolve(event.data.result)
    else entry.reject(new Error('The search returned nothing.'))
  }
  next.onerror = () => {
    for (const entry of pending.values())
      entry.reject(new Error('The balancing worker stopped.'))
    pending.clear()
    next.terminate()
    worker = null
  }
  worker = next
  return next
}

/**
 * Run a search in a Worker so a large roster never blocks typing. If Workers
 * are unavailable the same pure search runs inline instead.
 */
function request<T>(message: WorkerRequest, inline: () => T): Promise<T> {
  try {
    const id = ++sequence
    const instance = ensureWorker()
    return new Promise<T>((resolve, reject) => {
      pending.set(id, { resolve: (result) => resolve(result as T), reject })
      instance.postMessage({ ...message, id })
      window.setTimeout(() => {
        if (!pending.has(id)) return
        pending.delete(id)
        reject(new Error('timeout'))
      }, 8000)
    })
  } catch {
    return Promise.resolve(inline())
  }
}

export function solveInWorker(
  players: SolverPlayer[],
  options: SolverOptions,
): Promise<SolveResult> {
  return request({ id: 0, players, options }, () => solve(players, options))
}

export function optimizeInWorker(
  players: SolverPlayer[],
  options: OptimizeOptions,
): Promise<OptimizeResult> {
  return request({ id: 0, kind: 'optimize', players, options }, () =>
    optimize(players, options),
  )
}
