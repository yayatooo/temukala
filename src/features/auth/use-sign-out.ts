import { useNavigate, useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { authClient } from './auth-client'

/** Signs out, clears cached route data, and returns to the sign-in page. */
export function useSignOut() {
  const navigate = useNavigate()
  const router = useRouter()

  return async function signOut() {
    const { error } = await authClient.signOut()
    if (error) {
      toast.error('Gagal keluar. Periksa koneksi, lalu coba lagi.')
      return
    }
    await router.invalidate()
    await navigate({ to: '/login' })
  }
}
