import type { FormEvent } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { describeApiError } from '../api/errors'
import { getTest, isAbortError, submitTest, waitForTestReady } from '../api/quiz'
import BackLink from '../components/BackLink'
import PageLoader from '../components/PageLoader'
import type { TestOut } from '../api/types/quiz'
import './TestPage.css'

function optionLabel(option: unknown): string {
	return typeof option === 'string' ? option : JSON.stringify(option)
}

export default function TestPage() {
	const { testId } = useParams()
	const navigate = useNavigate()
	const numericId = Number(testId)
	const [test, setTest] = useState<TestOut | null>(null)
	const [answers, setAnswers] = useState<Record<number, string>>({})
	const [error, setError] = useState<string | null>(null)
	const [loading, setLoading] = useState(true)
	const [pending, setPending] = useState(false)
	// Тест всё ещё генерируется после дедлайна опроса — предлагаем подождать ещё.
	const [stalled, setStalled] = useState(false)
	const pollRef = useRef<AbortController | null>(null)
	const invalidId = !Number.isFinite(numericId) || numericId <= 0

	const applyTest = useCallback((loaded: TestOut) => {
		setTest(loaded)
		if (loaded.status === 'failed') {
			setError('Не удалось сгенерировать тест.')
		}
	}, [])

	const pollTest = useCallback((current: TestOut) => {
		pollRef.current?.abort()
		const controller = new AbortController()
		pollRef.current = controller
		setStalled(false)
		setError(null)

		void waitForTestReady(current, { signal: controller.signal })
			.then(({ value, timedOut }) => {
				applyTest(value)
				setStalled(timedOut)
			})
			.catch((err: unknown) => {
				if (isAbortError(err)) return
				setError(describeApiError(err))
				setStalled(true)
			})
	}, [applyTest])

	useEffect(() => {
		if (invalidId) return

		let cancelled = false
		void getTest(numericId)
			.then((loaded) => {
				if (cancelled) return
				applyTest(loaded)
				if (loaded.status === 'generating') pollTest(loaded)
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
	}, [invalidId, numericId, applyTest, pollTest])

	const answeredCount = useMemo(() => {
		if (!test) return 0
		return test.questions.filter((question) => Boolean(answers[question.id])).length
	}, [answers, test])
	const unansweredCount = test ? test.questions.length - answeredCount : 0

	async function onSubmit(e: FormEvent) {
		e.preventDefault()
		if (!test) return
		setError(null)
		setPending(true)
		try {
			const attempt = await submitTest(test.id, {
				answers: test.questions.map((question) => ({
					question_id: question.id,
					answer: answers[question.id] ?? '',
				})),
			})
			navigate(`/attempts/${attempt.id}`)
		} catch (err) {
			setError(describeApiError(err))
		} finally {
			setPending(false)
		}
	}

	if (invalidId) {
		return (
			<main className="page page--reading">
				<BackLink fallback="/topics" />
				<h1>Тест</h1>
				<div className="alert alert--error" role="alert">
					Некорректный номер теста.
				</div>
				<p>
					<Link to="/topics">К темам</Link>
				</p>
			</main>
		)
	}

	if (loading) return <PageLoader label="Загружаем тест…" />

	if (test?.status === 'generating') {
		return (
			<main className="page page--reading">
				<BackLink fallback="/topics" />
				<h1>Тест</h1>
				<div className="quiz__wait" role="status">
					<span className="loader" aria-hidden="true" />
					<span>Генерируем вопросы…</span>
				</div>
				{stalled ? (
					<div className="alert alert--warning">
						<p>{error ?? 'Генерация идёт дольше обычного.'}</p>
						<div className="alert__actions">
							<button type="button" className="btn btn--secondary btn--sm" onClick={() => pollTest(test)}>
								Подождать ещё
							</button>
						</div>
					</div>
				) : null}
				<p>
					<Link to="/topics">К темам</Link>
				</p>
			</main>
		)
	}

	if (!test || test.status !== 'ready') {
		return (
			<main className="page page--reading">
				<BackLink fallback="/topics" />
				<h1>Тест</h1>
				{error ? (
					<div className="alert alert--error" role="alert">
						{error}
					</div>
				) : (
					<p className="muted">Тест ещё не готов.</p>
				)}
				<p>
					<Link to="/topics">К темам</Link>
				</p>
			</main>
		)
	}

	const total = test.questions.length
	const percent = total > 0 ? Math.round((answeredCount / total) * 100) : 0

	return (
		<main className="page page--reading">
			<BackLink fallback="/topics" />
			<header className="page__header">
				<div className="quiz__head">
					<h1 className="page__title">Тест</h1>
					<span className="badge badge--accent">Вопросов: {total}</span>
				</div>
				<p className="page__lead">Ответьте на все вопросы и отправьте тест целиком.</p>
			</header>

			<form className="quiz" onSubmit={(e) => void onSubmit(e)}>
				<div className="quiz__progress">
					<div className="quiz__bar" aria-hidden="true">
						<div className="quiz__bar-fill" style={{ width: `${percent}%` }} />
					</div>
					<p className="quiz__progress-text" aria-live="polite" translate="no">
						{unansweredCount > 0 ? `Отвечено ${answeredCount} из ${total}` : 'Все вопросы отвечены'}
					</p>
				</div>

				{test.questions.map((question, index) => (
					<fieldset key={question.id} className="quiz__question card">
						<legend className="quiz__legend">
							Вопрос {index + 1}. {question.text}
						</legend>
						<div className="quiz__options">
							{question.options.map((option) => {
								const label = optionLabel(option)
								const selected = answers[question.id] === label
								return (
									<label key={label} className={`quiz__option${selected ? ' quiz__option--selected' : ''}`}>
										<input
											type="radio"
											name={`question-${question.id}`}
											value={label}
											checked={selected}
											onChange={() => {
												setAnswers((current) => ({ ...current, [question.id]: label }))
											}}
										/>
										<span className="quiz__mark" aria-hidden="true" />
										<span className="quiz__option-text">{label}</span>
									</label>
								)
							})}
						</div>
					</fieldset>
				))}

				{error ? (
					<div className="alert alert--error" role="alert">
						{error}
					</div>
				) : null}

				<div className="actions">
					<button className="btn btn--lg" type="submit" disabled={pending || unansweredCount > 0}>
						{pending ? 'Отправляем…' : 'Отправить ответы'}
					</button>
				</div>
			</form>
		</main>
	)
}
