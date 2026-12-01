import { solve, type SolverRequest } from '../shared/balance'
import {
  optimize,
  type OptimizeRequest,
  type OptimizeResult,
} from '../shared/optimize'
import type { SolveResult } from '../shared/balance'

type WorkerRequest = SolverRequest | OptimizeRequest
type WorkerResponse = {
  id: number
  result?: SolveResult | OptimizeResult
  error?: string
}

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null
  postMessage: (message: WorkerResponse) => void
}

scope.onmessage = (event) => {
  const request = event.data
  try {
    if (request.kind === 'optimize') {
      scope.postMessage({
        id: request.id,
        result: optimize(request.players, request.options),
      })
    } else {
      scope.postMessage({
        id: request.id,
        result: solve(request.players, request.options),
      })
    }
  } catch (error) {
    scope.postMessage({
      id: request.id,
      error:
        error instanceof Error
          ? error.message
          : 'These teams could not be built.',
    })
  }
}
