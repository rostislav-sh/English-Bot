import type { FormEvent } from 'react'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { describeApiError } from '../api/errors'
import { startGoogleOAuth } from '../api/auth'
import { useAuth } from '../auth/useAuth'
import GoogleIcon from '../components/GoogleIcon'
import './AuthPage.css'

export default function RegisterPage() {
	const navigate = useNavigate()
	const { register, isAuthenticated, ready } = useAuth()
	const [username, setUsername] = useState('')
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [error, setError] = useState<string | null>(null)
	const [pending, setPending] = useState(false)

	async function onSubmit(e: FormEvent) {
		e.preventDefault()
		setError(null)
		setPending(true)
		try {
			await register({ username, email, password })
			navigate('/dashboard')
		} catch (err) {
			setError(describeApiError(err))
		} finally {
			setPending(false)
		}
	}

	if (ready && isAuthenticated) {
		return <Navigate to="/dashboard" replace />
	}

	return (
		<main className="page page--narrow">
			<div className="card auth">
				<header className="auth__header">
					<h1 className="page__title">Регистрация</h1>
					<p className="page__lead">Создайте аккаунт за минуту</p>
				</header>

				<form className="auth__form" onSubmit={onSubmit}>
					<label className="field">
						<span className="field__label">Имя</span>
						<input
							className="field__input"
							value={username}
							onChange={(e) => setUsername(e.target.value)}
							type="text"
							required
							minLength={2}
							autoComplete="username"
						/>
					</label>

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
							autoComplete="new-password"
							aria-describedby="register-password-hint"
						/>
						<span className="field__hint" id="register-password-hint">
							От 8 до 128 символов
						</span>
					</label>

					{error ? <div className="alert alert--error" role="alert">{error}</div> : null}

					<button className="btn btn--block" type="submit" disabled={pending}>
						{pending ? 'Создаём…' : 'Создать аккаунт'}
					</button>

					<div className="divider">или</div>

					<button
						className="btn btn--secondary btn--block"
						type="button"
						onClick={() => startGoogleOAuth()}
					>
						<GoogleIcon size={24} />
						<span>Продолжить с Google</span>
					</button>
				</form>

				<p className="auth__switch">
					Уже есть аккаунт? <Link to="/login">Войти</Link>
				</p>
			</div>
		</main>
	)
}
