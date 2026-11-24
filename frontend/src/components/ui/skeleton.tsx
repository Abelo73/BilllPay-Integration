import { cn } from "cn"

/**
 * A placeholder while something loads: the brand's warm grey with a soft shine sweeping across. It fades in after a
 * moment, so fast pages never flash grey; it stays still for people who ask for less motion (index.css .skeleton).
 */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn("skeleton rounded-md", className)}
      {...props}
    />
  )
}

export { Skeleton }
