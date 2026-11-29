import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'

export type DropTarget =
  | { kind: 'team'; teamIndex: number }
  | { kind: 'roster' }

type DragState = { id: string; name: string; x: number; y: number }

const sameTarget = (a: DropTarget | null, b: DropTarget | null) => {
  if (a === b) return true
  if (!a || !b || a.kind !== b.kind) return false
  if (a.kind === 'roster') return true
  return b.kind === 'team' && a.teamIndex === b.teamIndex
}

function targetAt(x: number, y: number): DropTarget | null {
  if (typeof document === 'undefined') return null
  const element = document.elementFromPoint(x, y)
  const zone = element?.closest<HTMLElement>('[data-drop-kind]')
  if (!zone) return null
  if (zone.dataset.dropKind === 'roster') return { kind: 'roster' }
  const teamIndex = Number(zone.dataset.teamIndex)
  return Number.isInteger(teamIndex)
    ? { kind: 'team', teamIndex }
    : null
}

/**
 * Pointer dragging for team assignment. Dragging starts from a dedicated grip
 * so the roster can still scroll, follows the pointer with a fixed ghost, and
 * finds the drop zone under the pointer rather than relying on pointer capture
 * over the element that was pressed. The assign menu remains the keyboard and
 * screen-reader path.
 */
export function usePlayerDrag(
  onDrop: (playerId: string, target: DropTarget) => void,
) {
  const [drag, setDrag] = useState<DragState | null>(null)
  const [target, setTarget] = useState<DropTarget | null>(null)
  const ghostRef = useRef<HTMLDivElement>(null)
  const cleanupRef = useRef<(() => void) | null>(null)
  const dropRef = useRef(onDrop)
  dropRef.current = onDrop

  useEffect(
    () => () => {
      cleanupRef.current?.()
    },
    [],
  )

  const start = useCallback(
    (event: ReactPointerEvent<Element>, id: string, name: string) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      if (cleanupRef.current) return
      event.preventDefault()
      const pointerId = event.pointerId
      const startX = event.clientX
      const startY = event.clientY
      let active = false

      const move = (next: PointerEvent) => {
        if (next.pointerId !== pointerId) return
        if (!active) {
          if (Math.hypot(next.clientX - startX, next.clientY - startY) < 4)
            return
          active = true
          document.body.classList.add('dragging-player')
          setDrag({ id, name, x: startX, y: startY })
        }
        next.preventDefault()
        if (ghostRef.current)
          ghostRef.current.style.transform = `translate3d(${
            next.clientX + 12
          }px, ${next.clientY + 12}px, 0)`
        const hit = targetAt(next.clientX, next.clientY)
        setTarget((previous) => (sameTarget(previous, hit) ? previous : hit))
      }

      const cleanup = () => {
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', finish)
        window.removeEventListener('pointercancel', finish)
        window.removeEventListener('keydown', onKey)
        document.body.classList.remove('dragging-player')
        cleanupRef.current = null
        setDrag(null)
        setTarget(null)
      }

      const finish = (next: PointerEvent) => {
        if (next.pointerId !== pointerId) return
        const hit = targetAt(next.clientX, next.clientY)
        const wasActive = active
        cleanup()
        if (wasActive && hit) dropRef.current(id, hit)
      }

      const onKey = (next: KeyboardEvent) => {
        if (next.key !== 'Escape') return
        next.preventDefault()
        cleanup()
      }

      cleanupRef.current = cleanup
      window.addEventListener('pointermove', move, { passive: false })
      window.addEventListener('pointerup', finish)
      window.addEventListener('pointercancel', finish)
      window.addEventListener('keydown', onKey)
    },
    [],
  )

  return { drag, target, ghostRef, start }
}
