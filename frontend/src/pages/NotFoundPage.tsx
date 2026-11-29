import { Link } from 'react-router-dom'
import BackLink from '../components/BackLink'
import './NotFoundPage.css'

export default function NotFoundPage() {
	return (
		<main className="page page--narrow">
			<BackLink fallback="/" />
			<div className="empty-state">
				<p className="not-found__code" aria-hidden="true">
					404
				</p>
				<h1 className="empty-state__title">Страница не найдена</h1>
				<p className="empty-state__text">Возможно, ссылка устарела или в ней опечатка.</p>
				<div className="not-found__actions">
					<Link className="btn" to="/">
						На главную
					</Link>
				</div>
			</div>
		</main>
	)
}
