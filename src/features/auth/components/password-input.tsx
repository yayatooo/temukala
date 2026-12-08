import { cn } from 'cn'
import { Eye, EyeOff } from 'lucide-react'
import { type ComponentProps, useState } from 'react'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'

/**
 * A password field with a show/hide button, so people can check what they typed before
 * sending. Starts hidden. The button never submits the form.
 */
export function PasswordInput({ className, ...props }: Omit<ComponentProps<'input'>, 'type'>) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input {...props} type={visible ? 'text' : 'password'} className={cn('pr-12', className)} />
      {/* Inside the field's border, full height: a 44px target that never covers the outline. */}
      <Button
        type="button"
        variant="ghost"
        className="absolute inset-y-px right-px h-auto w-10 rounded-l-none text-muted-foreground pointer-coarse:w-11"
        // One fixed name; aria-pressed tells whether the password is shown.
        aria-label="Tampilkan kata sandi"
        aria-pressed={visible}
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
      </Button>
    </div>
  )
}
