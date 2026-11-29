import type { FormEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { describeApiError } from '../api/errors'
import { isAbortError, listTopics, requestTest, waitForTestReady } from '../api/quiz'
import BackLink from '../components/BackLink'
import type { TestOut, TopicOut } from '../api/types/quiz'
import './TopicsPage.css'

export default function TopicsPage() {
	const navigate = useNavigate()
	const [topics, setTopics] = useState<TopicOut[]>([])
	const [customTopic, setCustomTopic] = useState('')
	const [error, setError] = useState<string | null>(null)
	const [loading, setLoading] = useState(true)
	// Тема, по которой идёт запрос/ожидание, и уже созданный тест (если POST /tests прошёл).
	// Пока waiting не null — старт новых тестов заблокирован, в том числе после
	// таймаута опроса: повторный requestTest запустил бы вторую платную генерацию.
	const [waiting, setWaiting] = useState<{ topic: string; test: TestOut | null } | null>(null)
	const [stalled, setStalled] = useState(false)
	const pollRef = useRef<AbortController | null>(null)
	const pendingTopic = waiting?.topic ?? null

	useEffect(() => () => pollRef.current?.abort(), [])

	useEffect(() => {
		let cancelled = false
		void listTopics()
			.then((items) => {
				if (!cancelled) setTopics(items)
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
		}
	}, [])

	async function waitForTest(topicName: string, test: TestOut) {
		pollRef.current?.abort()
		const controller = new AbortController()
		pollRef.current = controller
		setWaiting({ topic: topicName, test })
		setStalled(false)
		setError(null)

		try {
			const { value, timedOut } = await waitForTestReady(test, { signal: controller.signal })
			if (timedOut) {
				// Не сбрасываем waiting: «Подождать ещё» продолжит опрос того же теста.
				setWaiting({ topic: topicName, test: value })
				setStalled(true)
				return
			}
			setWaiting(null)
			if (value.status === 'failed') {
				setError('Не удалось сгенерировать тест. Попробуйте другую тему.')
				return
			}
			navigate(`/tests/${value.id}`)
		} catch (err) {
			if (isAbortError(err)) return
			// Тест уже создан и, возможно, ещё генерируется — даём продолжить ожидание.
			setError(describeApiError(err))
			setStalled(true)
		}
	}

	async function startTest(topicName: string) {
		setError(null)
		setWaiting({ topic: topicName, test: null })
		try {
			const created = await requestTest({ topic_name: topicName })
			await waitForTest(topicName, created)
		} catch (err) {
			setError(describeApiError(err))
			setWaiting(null)
		}
	}

	function stopWaiting() {
		pollRef.current?.abort()
		setWaiting(null)
		setStalled(false)
		setError(null)
	}

	async function onCustomSubmit(e: FormEvent) {
		e.preventDefault()
		const topicName = customTopic.trim()
		if (!topicName) return
		await startTest(topicName)
	}

	return (
		<main className="page">
			<BackLink />
			<header className="page__header">
				<h1 className="page__title">Выберите тему</h1>
				<p className="page__lead">
					Нажмите на тему — ИИ сгенерирует тест. Обычно это занимает до минуты.
				</p>
			</header>

			<div role="status" className="topics__status">
				{pendingTopic !== null && !stalled ? (
					<div className="topics__generating card">
						<span className="loader" aria-hidden="true" />
						<p>Генерируем тест по теме «{pendingTopic}»…</p>
					</div>
				) : null}
			</div>

			{stalled && waiting?.test ? (
				<div className="alert alert--warning">
					<p>{error ?? `Генерация «${waiting.topic}» идёт дольше обычного.`}</p>
					<div className="alert__actions">
						<button
							type="button"
							className="btn btn--secondary"
							onClick={() => waiting.test && void waitForTest(waiting.topic, waiting.test)}
						>
							Подождать ещё
						</button>
						<button type="button" className="btn btn--secondary" onClick={stopWaiting}>
							Выбрать другую тему
						</button>
					</div>
				</div>
			) : error ? (
				<div className="alert alert--error" role="alert">{error}</div>
			) : null}

			<section className="topics__section" aria-labelledby="topics-list-title">
				<h2 id="topics-list-title" className="topics__title">Темы</h2>
				{loading ? (
					<p className="muted" role="status">Загружаем темы…</p>
				) : topics.length === 0 ? (
					<div className="card empty-state">
						<p className="empty-state__title">Готовых тем пока нет — задайте свою ниже</p>
					</div>
				) : (
					<div className="topics__grid">
						{topics.map((topic) => (
							<button
								key={topic.id}
								type="button"
								className="card card--interactive topics__item"
								disabled={pendingTopic !== null}
								onClick={() => void startTest(topic.name)}
							>
								<strong>{topic.name}</strong>
								<span className="topics__meta">
									{pendingTopic === topic.name ? (
										<>
											<span className="loader loader--inline" aria-hidden="true" />
											Генерируем…
										</>
									) : (
										'Начать тест'
									)}
								</span>
								{topic.is_custom ? <span className="badge badge--accent">Своя тема</span> : null}
							</button>
						))}
					</div>
				)}
			</section>

			<form className="card topics__custom" onSubmit={(e) => void onCustomSubmit(e)}>
				<h2 className="card__title">Своя тема</h2>
				<label className="field">
					<span className="field__label">Название темы</span>
					<input
						className="field__input"
						value={customTopic}
						onChange={(e) => setCustomTopic(e.target.value)}
						type="text"
						minLength={1}
						maxLength={150}
						placeholder="Present Perfect"
						disabled={pendingTopic !== null}
					/>
				</label>
				<button className="btn" type="submit" disabled={pendingTopic !== null || !customTopic.trim()}>
					{pendingTopic !== null && pendingTopic === customTopic.trim() ? 'Генерируем…' : 'Сгенерировать тест'}
				</button>
			</form>
		</main>
	)
}
