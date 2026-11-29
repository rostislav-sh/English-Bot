import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import PageLoader from '../components/PageLoader'
import { useAuth } from './useAuth'

export default function RequireAuth({ children }: { children: ReactNode }) {
	const { ready, isAuthenticated } = useAuth()
	const location = useLocation()

	if (!ready) {
		return <PageLoader label="Проверяем сессию…" />
	}

	if (!isAuthenticated) {
		return <Navigate to="/login" replace state={{ from: location.pathname }} />
	}

	return children
}
