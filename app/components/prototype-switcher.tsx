import { useEffect } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useSearchParams } from "react-router"

import { Button } from "~/components/ui/button"

type PrototypeVariant = {
  key: string
  name: string
}

export function PrototypeSwitcher({
  variants,
  current,
}: {
  variants: PrototypeVariant[]
  current: string
}) {
  const [, setSearchParams] = useSearchParams()

  const currentIndex = Math.max(
    variants.findIndex((variant) => variant.key === current),
    0
  )
  const active = variants[currentIndex]

  function go(offset: number) {
    const nextIndex = (currentIndex + offset + variants.length) % variants.length
    const next = variants[nextIndex]

    setSearchParams((params) => {
      params.set("variant", next.key)
      return params
    })
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable

      if (isTyping) return
      if (event.key === "ArrowLeft") go(-1)
      if (event.key === "ArrowRight") go(1)
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [currentIndex])

  if (import.meta.env.PROD) {
    return null
  }

  return (
    <div className="fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      <div className="flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950/95 p-2 text-white shadow-2xl">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="size-9 rounded-full text-white hover:bg-white/10 hover:text-white"
          onClick={() => go(-1)}
          aria-label="Previous prototype variant"
        >
          <ChevronLeft className="size-4" />
        </Button>
        <div className="min-w-44 px-2 text-center text-sm font-medium">
          {active.key} - {active.name}
        </div>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="size-9 rounded-full text-white hover:bg-white/10 hover:text-white"
          onClick={() => go(1)}
          aria-label="Next prototype variant"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  )
}
