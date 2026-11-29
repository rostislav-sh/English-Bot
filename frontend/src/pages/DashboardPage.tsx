import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { describeApiError } from '../api/errors'
import { listAllAttempts } from '../api/quiz'
import { useAuth } from '../auth/useAuth'
import StatsChart from '../components/StatsChart'
import type { StatsChartPoint } from '../components/StatsChart'
import type { AttemptHistoryItemOut } from '../api/types/quiz'
import './DashboardPage.css'

const PERIODS = [
	{ id: '7d', label: '7 дней', ms: 7 * 24 * 60 * 60 * 1000 },
	{ id: '30d', label: '30 дней', ms: 30 * 24 * 60 * 60 * 1000 },
	{ id: '90d', label: '90 дней', ms: 90 * 24 * 60 * 60 * 1000 },
	{ id: '365d', label: 'Год', ms: 365 * 24 * 60 * 60 * 1000 },
	{ id: 'all', label: 'Всё', ms: null },
] as const

type PeriodId = (typeof PERIODS)[number]['id']

function inPeriod(createdAt: string | null, ms: number | null): boolean {
	if (ms === null) return true
	if (!createdAt) return false
	const time = new Date(createdAt).getTime()
	if (Number.isNaN(time)) return false
	return time >= Date.now() - ms
}

function errorMessageFromGoogleAuthError(authError: string | null): string | null {
	if (!authError) return null
	switch (authError) {
		case 'google_cancelled':
			return 'Вход через Google отменён.'
		case 'csrf_mismatch':
			return 'Не удалось войти через Google: сессия входа устарела. Попробуйте ещё раз.'
		case 'google_auth_failed':
			return 'Не удалось войти через Google.'
		default:
			return 'Ошибка входа через Google.'
	}
}

function badgeClass(percentage: number): string {
	if (percentage >= 80) return 'badge badge--success'
	if (percentage >= 50) return 'badge badge--accent'
	return 'badge badge--danger'
}

function formatDate(value: string | null): string {
	if (!value) return '—'
	const date = new Date(value)
	if (Number.isNaN(date.getTime())) return value
	return date.toLocaleString('ru-RU')
}

export default function DashboardPage() {
	const location = useLocation()
	const { user } = useAuth()
	const [error, setError] = useState<string | null>(null)
	const [history, setHistory] = useState<AttemptHistoryItemOut[]>([])
	const [period, setPeriod] = useState<PeriodId>('30d')
	const [loadingQuiz, setLoadingQuiz] = useState(true)

	const googleAuthError = useMemo(() => {
		const params = new URLSearchParams(location.search)
		return errorMessageFromGoogleAuthError(params.get('auth_error'))
	}, [location.search])

	useEffect(() => {
		let cancelled = false
		listAllAttempts()
			.then((attempts) => {
				if (cancelled) return
				setHistory(attempts)
			})
			.catch((err: unknown) => {
				if (cancelled) return
				setError(describeApiError(err))
			})
			.finally(() => {
				if (!cancelled) setLoadingQuiz(false)
			})
		return () => {
			cancelled = true
		}
	}, [])

	const periodMs = PERIODS.find((item) => item.id === period)?.ms ?? null
	const visibleHistory = useMemo(
		() => history.filter((item) => inPeriod(item.created_at, periodMs)),
		[history, periodMs],
	)
	const chartPoints = useMemo<StatsChartPoint[]>(
		() =>
			visibleHistory
				.filter((item) => item.created_at)
				.map((item) => ({
					id: String(item.id),
					at: item.created_at ?? '',
					accuracy: item.percentage,
					score: item.score,
					totalQuestions: item.total_questions,
				})),
		[visibleHistory],
	)

	const attemptsCount = visibleHistory.length
	const averageAccuracy =
		attemptsCount === 0 ? 0 : visibleHistory.reduce((sum, item) => sum + item.percentage, 0) / attemptsCount
	const best = visibleHistory.reduce<AttemptHistoryItemOut | null>(
		(top, item) => (top === null || item.percentage > top.percentage ? item : top),
		null,
	)

	return (
		<main className="page stack stack--lg">
			<header className="dash-hero">
				<div>
					<h1>{user?.username ? `Привет, ${user.username}!` : 'Привет!'}</h1>
					{user?.email ? <p className="muted">{user.email}</p> : null}
				</div>
				<Link className="btn" to="/topics">
					Начать тест
				</Link>
			</header>

			{googleAuthError ? (
				<div className="alert alert--error" role="alert">
					{googleAuthError}
				</div>
			) : null}
			{error ? (
				<div className="alert alert--error" role="alert">
					{error}
				</div>
			) : null}

			<section className="card card--wide" aria-labelledby="dash-progress">
				<h2 className="card__title" id="dash-progress">
					Прогресс
				</h2>
				<div className="period" role="group" aria-label="Период статистики">
					{PERIODS.map((item) => (
						<button
							key={item.id}
							className={item.id === period ? 'period__btn period__btn--active' : 'period__btn'}
							type="button"
							aria-pressed={item.id === period}
							onClick={() => setPeriod(item.id)}
						>
							{item.label}
						</button>
					))}
				</div>
				{loadingQuiz ? (
					<div className="dash-loading" role="status">
						<span className="loader loader--inline" aria-hidden="true" />
						<span>Загружаем статистику…</span>
					</div>
				) : null}
				{!loadingQuiz && chartPoints.length === 0 ? (
					<div className="empty-state">
						<p className="empty-state__title">
							{history.length === 0 ? 'Вы ещё не проходили тесты' : 'Нет попыток за этот период'}
						</p>
						{history.length === 0 ? (
							<>
								<p className="empty-state__text">Пройдите первый тест, и здесь появится ваш прогресс.</p>
								<Link className="btn" to="/topics">
									Начать тест
								</Link>
							</>
						) : null}
					</div>
				) : null}
				{!loadingQuiz && chartPoints.length > 0 ? (
					<>
						<dl className="kpi">
							<div className="kpi__tile">
								<dt>Всего тестов</dt>
								<dd>{attemptsCount}</dd>
							</div>
							<div className="kpi__tile kpi__tile--accent">
								<dt>Средняя точность</dt>
								<dd>{Math.round(averageAccuracy)}%</dd>
							</div>
							<div className="kpi__tile">
								<dt>Лучший результат</dt>
								<dd>{best ? `${Math.round(best.percentage)}%` : '—'}</dd>
							</div>
						</dl>
						<StatsChart key={period} points={chartPoints} />
					</>
				) : null}
			</section>

			<section className="card card--wide" aria-labelledby="dash-history">
				<h2 className="card__title" id="dash-history">
					История попыток
				</h2>
				{loadingQuiz ? (
					<p className="muted">Загружаем историю…</p>
				) : null}
				{!loadingQuiz && visibleHistory.length === 0 ? (
					<div className="empty-state">
						<p className="empty-state__title">
							{history.length === 0 ? 'Вы ещё не проходили тесты' : 'Нет попыток за этот период'}
						</p>
						{history.length === 0 ? (
							<Link className="btn btn--secondary" to="/topics">
								Выбрать тему
							</Link>
						) : null}
					</div>
				) : null}
				{visibleHistory.length > 0 ? (
					<ul className="history-list">
						{visibleHistory.map((item) => (
							<li key={item.id}>
								<Link to={`/attempts/${item.id}`}>
									<span className="history-list__score">
										{item.score} из {item.total_questions}
									</span>
									<span className={badgeClass(item.percentage)}>{Math.round(item.percentage)}%</span>
									<span className="muted">{formatDate(item.created_at)}</span>
								</Link>
							</li>
						))}
					</ul>
				) : null}
			</section>
		</main>
	)
}
