import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

function navLinkClass({ isActive }: { isActive: boolean }): string {
	return isActive ? 'topbar__link topbar__link--active' : 'topbar__link'
}

export default function SimpleNav() {
	const navigate = useNavigate()
	const { isAuthenticated, logout, ready } = useAuth()

	async function handleLogout() {
		await logout()
		navigate('/')
	}

	return (
		<header className="topbar">
			<div className="container topbar__inner">
				<Link to="/" className="topbar__brand">
					<span className="topbar__logo" aria-hidden="true">
						E
					</span>
					<span>English Bot</span>
				</Link>
				<nav className="topbar__nav" aria-label="Основная навигация">
					{isAuthenticated ? (
						<>
							<NavLink to="/dashboard" className={navLinkClass}>
								Обзор
							</NavLink>
							<NavLink to="/topics" className={navLinkClass}>
								Темы
							</NavLink>
							<button
								type="button"
								className="topbar__logout btn btn--ghost btn--sm"
								onClick={() => void handleLogout()}
							>
								Выйти
							</button>
						</>
					) : ready ? (
						<>
							<NavLink to="/login" className={navLinkClass}>
								Войти
							</NavLink>
							<Link to="/register" className="btn btn--sm">
								Начать бесплатно
							</Link>
						</>
					) : null}
				</nav>
			</div>
		</header>
	)
}
