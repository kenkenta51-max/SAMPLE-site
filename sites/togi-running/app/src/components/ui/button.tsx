import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/btn relative inline-flex items-center justify-center gap-3 whitespace-nowrap font-bold tracking-[0.08em] transition-[background,color,transform] duration-300 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:bg-ink",
        ink: "bg-ink text-white hover:bg-primary",
        white: "bg-white text-primary hover:bg-ink hover:text-white",
        outline: "border-2 border-ink text-ink hover:bg-ink hover:text-white",
      },
      size: {
        md: "h-12 px-7 text-sm",
        lg: "h-14 px-9 text-[15px]",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
)

type ButtonProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & VariantProps<typeof buttonVariants>

/** Link styled as a button — every CTA on this page is in-page navigation. */
export function ButtonLink({ className, variant, size, ...props }: ButtonProps) {
  return <a className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
export { buttonVariants }
