import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { error: Error | null }

export default class ErrorBoundary extends Component<Props, State> {
	state: State = { error: null }

	static getDerivedStateFromError(error: Error): State {
		return { error }
	}

	componentDidCatch(error: Error, info: ErrorInfo): void {
		console.error(error, info)
	}

	render() {
		if (this.state.error) {
			return (
				<main className="page page--narrow">
					<div className="empty-state" role="alert">
						<h1 className="empty-state__title">Что-то пошло не так</h1>
						<p className="empty-state__text">Страница не загрузилась. Обновите её и попробуйте ещё раз.</p>
						<button className="btn" type="button" onClick={() => window.location.reload()}>
							Обновить страницу
						</button>
					</div>
				</main>
			)
		}
		return this.props.children
	}
}
