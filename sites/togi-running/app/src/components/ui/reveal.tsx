import * as React from "react"
import { cn } from "@/lib/utils"
import { useInView } from "@/hooks/use-in-view"

type RevealProps = React.HTMLAttributes<HTMLDivElement> & {
  /** Delay in ms. */
  delay?: number
  from?: "up" | "left" | "right"
  /** "wipe" covers the block with a red panel that slides away. */
  variant?: "fade" | "wipe"
}

/** Fades (or wipes) its children in the first time they scroll into view. */
export function Reveal({ delay = 0, from = "up", variant = "fade", className, style, children, ...rest }: RevealProps) {
  const [ref, inView] = useInView<HTMLDivElement>()
  return (
    <div
      ref={ref}
      data-in={inView}
      data-from={from}
      className={cn(variant === "wipe" ? "wipe" : "reveal", className)}
      style={{ ["--d" as string]: `${delay}ms`, ...style }}
      {...rest}
    >
      {children}
    </div>
  )
}
