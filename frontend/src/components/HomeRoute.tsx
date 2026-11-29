import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import LandingPage from '../pages/LandingPage'
import PageLoader from './PageLoader'

export default function HomeRoute() {
	const { ready, isAuthenticated } = useAuth()

	if (!ready) {
		return <PageLoader />
	}
	if (isAuthenticated) {
		return <Navigate to="/dashboard" replace />
	}
	return <LandingPage />
}
