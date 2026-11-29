import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link, useParams } from 'react-router-dom'
import { describeApiError } from '../api/errors'
import { getAttempt, isAbortError, waitForRecommendation } from '../api/quiz'
import BackLink from '../components/BackLink'
import PageLoader from '../components/PageLoader'
import type { AttemptOut } from '../api/types/quiz'
import './AttemptPage.css'

function scoreLevel(percentage: number): 'high' | 'mid' | 'low' {
	if (percentage >= 80) return 'high'
	if (percentage >= 50) return 'mid'
	return 'low'
}

export default function AttemptPage() {
	const { attemptId } = useParams()
	const numericId = Number(attemptId)
	const invalidId = !Number.isFinite(numericId) || numericId <= 0
	const [attempt, setAttempt] = useState<AttemptOut | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [loading, setLoading] = useState(true)
	// Ожидание рекомендации не уложилось в дедлайн или упало с ошибкой —
	// показываем кнопку «Подождать ещё» вместо вечной плашки.
	const [recStalled, setRecStalled] = useState(false)
	const [recError, setRecError] = useState<string | null>(null)
	const pollRef = useRef<AbortController | null>(null)

	// Опрашивает рекомендацию фоном: счёт и ответы уже показаны.
	const pollRecommendation = useCallback((current: AttemptOut) => {
		pollRef.current?.abort()
		const controller = new AbortController()
		pollRef.current = controller
		setRecStalled(false)
		setRecError(null)

		void waitForRecommendation(current, { signal: controller.signal })
			.then(({ value, timedOut }) => {
				setAttempt(value)
				setRecStalled(timedOut)
			})
			.catch((err: unknown) => {
				if (isAbortError(err)) return
				setRecError(describeApiError(err))
				setRecStalled(true)
			})
	}, [])

	useEffect(() => {
		if (invalidId) return

		let cancelled = false
		void getAttempt(numericId)
			.then((loaded) => {
				if (cancelled) return
				setAttempt(loaded)
				if (loaded.recommendation_status === 'pending') pollRecommendation(loaded)
			})
			.catch((err: unknown) => {
				if (cancelled) return
				setError(describeApiError(err))
			})
			.finally(() => {
				if (!cancelled) setLoading(false)
			})

		return () => {
			cancelled = true
			pollRef.current?.abort()
		}
	}, [invalidId, numericId, pollRecommendation])

	const title = useMemo(() => {
		if (!attempt) return 'Результат'
		return attempt.is_perfect ? 'Идеальный результат!' : 'Результат'
	}, [attempt])

	if (loading && !invalidId) return <PageLoader label="Загружаем результат…" />

	if (!attempt) {
		const message = invalidId ? 'Некорректный идентификатор попытки.' : error
		return (
			<main className="page page--reading">
				<BackLink />
				{message ? (
					<>
						<h1>Результат</h1>
						<div className="alert alert--error" role="alert">
							{message}
						</div>
					</>
				) : (
					<div className="empty-state">
						<h1 className="empty-state__title">Попытка не найдена</h1>
					</div>
				)}
				<p>
					<Link to="/dashboard">На главную</Link>
				</p>
			</main>
		)
	}

	const percent = Math.round(attempt.percentage)
	const status = attempt.recommendation_status

	return (
		<main className="page page--reading">
			<BackLink />
			<h1 className="page__title">{title}</h1>

			<section className="card result__summary" aria-label="Итог">
				<div
					className={`result__ring result__ring--${scoreLevel(attempt.percentage)}`}
					style={{ '--pct': `${Math.min(Math.max(attempt.percentage, 0), 100)}%` } as CSSProperties}
				>
					<span className="result__ring-value">{percent}%</span>
				</div>
				<div className="result__facts">
					<p className="result__score">
						{attempt.score} из {attempt.total_questions}
					</p>
					<p className="muted">Правильных ответов</p>
				</div>
			</section>

			<section className="result__section" aria-labelledby="result-answers">
				<h2 id="result-answers">Ответы</h2>
				<ol className="result__list">
					{attempt.answers.map((answer, index) => (
						<li
							key={answer.question_id}
							className={`result__item ${answer.is_correct ? 'result__item--ok' : 'result__item--bad'}`}
						>
							<div className="result__item-head">
								<strong>Вопрос {index + 1}</strong>
								{answer.is_correct ? (
									<span className="badge badge--success">
										<span aria-hidden="true">✓&nbsp;</span>Верно
									</span>
								) : (
									<span className="badge badge--danger">
										<span aria-hidden="true">✕&nbsp;</span>Ошибка
									</span>
								)}
							</div>
							<p>Ваш ответ: {answer.user_answer}</p>
							{answer.is_correct ? null : (
								<p className="result__correct">Правильный ответ: {answer.correct_answer}</p>
							)}
						</li>
					))}
				</ol>
			</section>

			{status === 'not_needed' ? null : (
				<section className="result__section" aria-labelledby="result-reco">
					<h2 id="result-reco">Рекомендации</h2>
					{status === 'pending' && !recStalled ? (
						<div className="result__wait" role="status">
							<span className="loader" aria-hidden="true" />
							<span>Готовим рекомендации…</span>
						</div>
					) : null}
					{status === 'pending' && recStalled ? (
						<div className="alert alert--warning">
							<p>{recError ?? 'Рекомендации готовятся дольше обычного.'}</p>
							<div className="alert__actions">
								<button
									type="button"
									className="btn btn--secondary btn--sm"
									onClick={() => pollRecommendation(attempt)}
								>
									Подождать ещё
								</button>
							</div>
						</div>
					) : null}
					{status === 'failed' ? (
						<div className="alert alert--error" role="alert">
							Не удалось подготовить рекомендации.
						</div>
					) : null}
					{attempt.ai_recommendation ? (
						<div className="result__reco">
							<span className="badge badge--accent">Рекомендация ИИ</span>
							<p>{attempt.ai_recommendation}</p>
						</div>
					) : null}
				</section>
			)}

			<div className="actions result__actions">
				<Link className="btn" to="/topics">
					Пройти ещё тест
				</Link>
				<Link className="btn btn--secondary" to="/dashboard">
					На главную
				</Link>
			</div>
		</main>
	)
}
