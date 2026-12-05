/**
 * Moves keyboard focus to the first invalid control so screen readers announce its error.
 * Deferred one frame: React has to render `aria-invalid` after validation first.
 */
export function focusFirstInvalidField(form: HTMLFormElement) {
  requestAnimationFrame(() => {
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  })
}
