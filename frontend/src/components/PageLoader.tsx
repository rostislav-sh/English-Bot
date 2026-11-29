type PageLoaderProps = {
	label?: string
}

export default function PageLoader({ label = 'Загрузка…' }: PageLoaderProps) {
	return (
		<main className="page">
			<div className="page-loader" role="status">
				<span className="loader" aria-hidden="true" />
				<span>{label}</span>
			</div>
		</main>
	)
}
