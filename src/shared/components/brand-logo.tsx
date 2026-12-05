import { cn } from 'cn'

type BrandLogoProps = {
  className?: string
}

/** Official horizontal lockup (docs/brand/BRAND_GUIDELINES.md §02). Never retype the wordmark. */
export function BrandLogo({ className }: BrandLogoProps) {
  return (
    <img
      src="/brand/temukala-horizontal-brand.svg"
      alt="Temukala"
      width={1020}
      height={138}
      className={cn('h-6 w-auto', className)}
    />
  )
}
