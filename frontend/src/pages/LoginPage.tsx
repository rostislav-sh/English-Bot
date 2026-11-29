import type { FormEvent } from 'react'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { describeApiError } from '../api/errors'
import { startGoogleOAuth } from '../api/auth'
import { useAuth } from '../auth/useAuth'
import GoogleIcon from '../components/GoogleIcon'
import './AuthPage.css'

export default function LoginPage() {
	const navigate = useNavigate()
	const location = useLocation()
	const { login, isAuthenticated, ready } = useAuth()
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [error, setError] = useState<string | null>(null)
	const [pending, setPending] = useState(false)

	const from =
		typeof location.state === 'object' &&
		location.state !== null &&
		'from' in location.state &&
		typeof location.state.from === 'string'
			? location.state.from
			: '/dashboard'

	async function onSubmit(e: FormEvent) {
		e.preventDefault()
		setError(null)
		setPending(true)
		try {
			await login({ email, password })
			navigate(from, { replace: true })
		} catch (err) {
			setError(describeApiError(err))
		} finally {
			setPending(false)
		}
	}

	if (ready && isAuthenticated) {
		return <Navigate to={from} replace />
	}

	return (
		<main className="page page--narrow">
			<div className="card auth">
				<header className="auth__header">
					<h1 className="page__title">Вход</h1>
					<p className="page__lead">Рады видеть вас снова</p>
				</header>

				<form className="auth__form" onSubmit={onSubmit}>
					<label className="field">
						<span className="field__label">Email</span>
						<input
							className="field__input"
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							type="email"
							required
							autoComplete="email"
						/>
					</label>

					<label className="field">
						<span className="field__label">Пароль</span>
						<input
							className="field__input"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							type="password"
							required
							minLength={8}
							autoComplete="current-password"
						/>
					</label>

					{error ? <div className="alert alert--error" role="alert">{error}</div> : null}

					<button className="btn btn--block" type="submit" disabled={pending}>
						{pending ? 'Входим…' : 'Войти'}
					</button>

					<div className="divider">или</div>

					<button
						className="btn btn--secondary btn--block"
						type="button"
						onClick={() => startGoogleOAuth()}
					>
						<GoogleIcon size={24} />
						<span>Войти через Google</span>
					</button>
				</form>

				<p className="auth__switch">
					Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
				</p>
			</div>
		</main>
	)
}
