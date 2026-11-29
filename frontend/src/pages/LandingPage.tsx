import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import './LandingPage.css'

type Step = { title: string; text: string }
type Feature = { title: string; text: string; icon: ReactNode }

const STEPS: Step[] = [
	{
		title: 'Выберите тему',
		text: 'Возьмите готовую — времена, артикли, предлоги — или впишите свою: от бизнес-лексики до фразовых глаголов.',
	},
	{
		title: 'Пройдите тест',
		text: 'Вопросы генерирует ИИ под выбранную тему. Каждый раз набор новый, зазубрить ответы не получится.',
	},
	{
		title: 'Получите разбор',
		text: 'Видите правильные ответы на каждый вопрос и рекомендации ИИ по вашим ошибкам: что повторить в первую очередь.',
	},
]

const ICON_PROPS = {
	viewBox: '0 0 24 24',
	fill: 'none',
	stroke: 'currentColor',
	strokeWidth: 1.8,
	strokeLinecap: 'round' as const,
	strokeLinejoin: 'round' as const,
	'aria-hidden': true,
}

const FEATURES: Feature[] = [
	{
		title: 'Тесты на любую тему',
		text: 'Назовите тему — ИИ соберёт тест меньше чем за минуту. Никаких готовых баз и ограничений по списку.',
		icon: (
			<svg {...ICON_PROPS}>
				<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z" />
				<path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" />
			</svg>
		),
	},
	{
		title: 'Мгновенная проверка',
		text: 'Ответы проверяются сразу после отправки. Результат и правильные варианты — на одном экране.',
		icon: (
			<svg {...ICON_PROPS}>
				<circle cx="12" cy="12" r="9" />
				<path d="M8 12.5l2.7 2.7L16 9.5" />
			</svg>
		),
	},
	{
		title: 'Персональные рекомендации',
		text: 'ИИ разбирает ваши ошибки и подсказывает, какие правила и темы стоит подтянуть в первую очередь.',
		icon: (
			<svg {...ICON_PROPS}>
				<path d="M9 18h6" />
				<path d="M10 21h4" />
				<path d="M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z" />
			</svg>
		),
	},
	{
		title: 'Статистика прогресса',
		text: 'График результатов по дням показывает, растёт ли уровень. Вход — по email или через Google.',
		icon: (
			<svg {...ICON_PROPS}>
				<path d="M4 20V10" />
				<path d="M10 20V4" />
				<path d="M16 20v-7" />
				<path d="M22 20H2" />
			</svg>
		),
	},
]

const MOCK_OPTIONS = [
	{ text: 'has been', selected: true },
	{ text: 'was', selected: false },
	{ text: 'have gone', selected: false },
]

function MockTestCard() {
	return (
		<div className="landing__mock" aria-hidden="true">
			<div className="landing__mock-card">
				<div className="landing__mock-head">
					<span className="badge badge--accent">Present Perfect</span>
					<span className="landing__mock-count">3 из 10</span>
				</div>
				<div className="landing__mock-bar">
					<span className="landing__mock-bar-fill" />
				</div>
				<p className="landing__mock-question">
					She <span className="landing__mock-gap">has been</span> to London twice.
				</p>
				<ul className="landing__mock-options">
					{MOCK_OPTIONS.map((opt) => (
						<li
							key={opt.text}
							className={
								opt.selected
									? 'landing__mock-option landing__mock-option--selected'
									: 'landing__mock-option'
							}
						>
							<span className="landing__mock-radio" />
							{opt.text}
						</li>
					))}
				</ul>
			</div>
			<div className="landing__mock-chip">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
					<path d="M5 12.5l4.5 4.5L19 7.5" />
				</svg>
				Верно: опыт, без указания времени
			</div>
		</div>
	)
}

export default function LandingPage() {
	return (
		<main className="landing">
			<section className="landing__hero" aria-labelledby="landing-hero-title">
				<div className="landing__hero-inner container">
					<div className="landing__hero-copy">
						<h1 id="landing-hero-title" className="landing__title">
							Английский, который <span className="landing__accent">подстраивается</span> под вас
						</h1>
						<p className="landing__lead">
							Выберите тему — ИИ соберёт тест, проверит ответы и подскажет, что подтянуть.
						</p>
						<div className="actions landing__hero-actions">
							<Link to="/register" className="btn btn--lg">
								Начать бесплатно
							</Link>
							<Link to="/login" className="btn btn--secondary btn--lg">
								У меня есть аккаунт
							</Link>
						</div>
					</div>
					<MockTestCard />
				</div>
			</section>

			<section className="landing__steps" aria-labelledby="landing-steps-title">
				<div className="container">
					<header className="landing__section-head">
						<h2 id="landing-steps-title" className="landing__h2">
							Как это работает
						</h2>
						<p className="landing__section-lead">Три шага от темы до понятного плана повторения.</p>
					</header>
					<ol className="landing__steps-list">
						{STEPS.map((step, i) => (
							<li key={step.title} className="landing__step">
								<span className="landing__step-num" aria-hidden="true">
									{i + 1}
								</span>
								<h3>{step.title}</h3>
								<p>{step.text}</p>
							</li>
						))}
					</ol>
				</div>
			</section>

			<section className="landing__features" aria-labelledby="landing-features-title">
				<div className="container">
					<header className="landing__section-head">
						<h2 id="landing-features-title" className="landing__h2">
							Возможности
						</h2>
						<p className="landing__section-lead">Всё, что нужно, чтобы заниматься регулярно и видеть результат.</p>
					</header>
					<div className="landing__features-grid">
						{FEATURES.map((f) => (
							<article key={f.title} className="card landing__feature">
								<span className="landing__feature-icon">{f.icon}</span>
								<h3 className="card__title">{f.title}</h3>
								<p className="card__text">{f.text}</p>
							</article>
						))}
					</div>
				</div>
			</section>

			<section className="landing__cta" aria-labelledby="landing-cta-title">
				<div className="container">
					<div className="landing__cta-box">
						<h2 id="landing-cta-title" className="landing__h2">
							Готовы начать?
						</h2>
						<p>Регистрация займёт меньше минуты — можно войти через Google.</p>
						<Link to="/register" className="btn btn--lg landing__cta-btn">
							Создать аккаунт
						</Link>
					</div>
				</div>
			</section>
		</main>
	)
}
