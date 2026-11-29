import { useNavigate } from 'react-router-dom'

type Props = {
	fallback?: string
}

export default function BackLink({ fallback = '/dashboard' }: Props) {
	const navigate = useNavigate()

	function goBack() {
		const idx = window.history.state?.idx
		if (typeof idx === 'number' && idx > 0) {
			navigate(-1)
			return
		}
		navigate(fallback)
	}

	return (
		<div className="page-back">
			<button className="back-link" type="button" onClick={goBack}>
				<svg
					aria-hidden="true"
					width="18"
					height="18"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
				>
					<path d="M19 12H5" />
					<path d="m12 19-7-7 7-7" />
				</svg>
				Назад
			</button>
		</div>
	)
}
