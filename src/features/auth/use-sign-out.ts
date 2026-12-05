import { useNavigate, useRouter } from '@tanstack/react-router'
import { useRef } from 'react'
import { toast } from 'sonner'
import { authClient } from './auth-client'

const SIGN_OUT_ERROR = 'Gagal keluar. Periksa koneksi, lalu coba lagi.'

/** Signs out, clears cached route data, and returns to the sign-in page. */
export function useSignOut() {
  const navigate = useNavigate()
  const router = useRouter()
  const inFlight = useRef(false)

  return async function signOut() {
    if (inFlight.current) return
    inFlight.current = true
    try {
      const { error } = await authClient.signOut()
      if (error) {
        toast.error(SIGN_OUT_ERROR)
        return
      }
      await router.invalidate()
      await navigate({ to: '/login' })
    } catch {
      toast.error(SIGN_OUT_ERROR)
    } finally {
      inFlight.current = false
    }
  }
}
