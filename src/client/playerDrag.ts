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

/** A press that travels this far is a drag; anything less is a tap. */
const DRAG_THRESHOLD = 4

export type PressOptions = {
  /** Runs when the press ends without travelling: the tap path. */
  onTap?: () => void
  /** Runs once the press becomes a drag, so an armed player can stand down. */
  onLift?: () => void
  /**
   * Touch presses must travel sideways to count as a drag, because a vertical
   * swipe belongs to the scrolling roster. The grip leaves this off: it is a
   * `touch-action: none` surface, so it can drag in any direction.
   */
  lockAxis?: boolean
}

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
 * Pointer placement for team assignment, reading one press two ways. A press
 * that never travels taps (pick the player up); a press that travels drags,
 * following the pointer with a fixed ghost and finding the drop zone under it
 * rather than relying on pointer capture. Both start from the same surface, so
 * the placard body is a single large target and the grip is only a shortcut for
 * a deliberate drag.
 *
 * The press is handed back when the browser takes the gesture for a scroll,
 * which is what `pointercancel` means, and a touch press that travels
 * vertically is left to the list when `lockAxis` is on.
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
    (
      event: ReactPointerEvent<Element>,
      id: string,
      name: string,
      options: PressOptions = {},
    ) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      if (cleanupRef.current) return
      // No preventDefault here: the placard body is a button, so a tap should
      // still focus it. Selection is off through CSS and the first real move
      // prevents the default itself.
      const pointerId = event.pointerId
      const startX = event.clientX
      const startY = event.clientY
      let active = false

      const move = (next: PointerEvent) => {
        if (next.pointerId !== pointerId) return
        const dx = next.clientX - startX
        const dy = next.clientY - startY
        if (!active) {
          if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return
          if (
            options.lockAxis &&
            next.pointerType !== 'mouse' &&
            Math.abs(dy) > Math.abs(dx)
          ) {
            // A vertical swipe is the list scrolling, so this press is over.
            cleanup()
            return
          }
          active = true
          options.onLift?.()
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
        window.removeEventListener('pointercancel', abandon)
        window.removeEventListener('keydown', onKey)
        document.body.classList.remove('dragging-player')
        cleanupRef.current = null
        setDrag(null)
        setTarget(null)
      }

      const finish = (next: PointerEvent) => {
        if (next.pointerId !== pointerId) return
        const wasActive = active
        const hit = wasActive ? targetAt(next.clientX, next.clientY) : null
        cleanup()
        if (!wasActive) {
          options.onTap?.()
          return
        }
        if (hit) dropRef.current(id, hit)
      }

      /** The browser took the gesture for a scroll: neither tap nor drop. */
      const abandon = (next: PointerEvent) => {
        if (next.pointerId !== pointerId) return
        cleanup()
      }

      const onKey = (next: KeyboardEvent) => {
        if (next.key !== 'Escape') return
        next.preventDefault()
        cleanup()
      }

      cleanupRef.current = cleanup
      window.addEventListener('pointermove', move, { passive: false })
      window.addEventListener('pointerup', finish)
      window.addEventListener('pointercancel', abandon)
      window.addEventListener('keydown', onKey)
    },
    [],
  )

  return { drag, target, ghostRef, start }
}
