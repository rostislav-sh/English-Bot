import { ApiError } from './http'

export const FALLBACK_ERROR = 'Что-то пошло не так. Попробуйте ещё раз.'

const SESSION_EXPIRED = 'Сессия истекла. Войдите снова.'

const SESSION_DETAILS = new Set([
	'Refresh token cookie missing',
	'Refresh-токен не найден или отозван.',
	'Refresh-токен истёк.',
	'Токен не найден',
	'Срок действия токена истек.',
	'Не удалось проверить учетные данные.',
	'Unauthorized',
])

const GOOGLE_DETAILS = new Set([
	'Недействительный или истёкший OAuth state.',
	'Google не вернул id_token в ответе.',
	'Неверный или просроченный код авторизации Google.',
	'Ошибка чтения данных Google.',
])

function describeValidationError(detail: string): string | null {
	if (detail.includes('valid email')) return 'Введите корректный email.'
	if (detail.includes('at least 8 characters') || detail.includes('at most 128 characters')) {
		return 'Пароль должен быть от 8 до 128 символов.'
	}
	if (detail.includes('at most 150 characters')) {
		return 'Название темы — не длиннее 150 символов.'
	}
	if (
		detail.includes('at least 1 character') ||
		detail.includes('Field required') ||
		detail.includes('at least 1 item')
	) {
		return 'Заполните все обязательные поля.'
	}
	return null
}

function describeByStatus(status: number): string {
	if (status === 401) return SESSION_EXPIRED
	if (status === 403) return 'Недостаточно прав для этого действия.'
	if (status === 404) return 'Не найдено. Возможно, ссылка устарела.'
	if (status >= 500) return 'Сервер временно недоступен. Попробуйте позже.'
	return FALLBACK_ERROR
}

export function describeApiError(err: unknown): string {
	if (!(err instanceof ApiError)) return FALLBACK_ERROR
	const { status } = err
	const detail = err.detail

	if (status === 0) {
		return 'Не удалось связаться с сервером. Проверьте подключение и попробуйте ещё раз.'
	}
	if (status === 429) return 'Слишком много попыток. Подождите минуту и попробуйте снова.'

	if (detail !== undefined) {
		if (detail === 'CSRF token missing or incorrect') {
			return 'Сессия устарела. Обновите страницу и попробуйте снова.'
		}
		if (SESSION_DETAILS.has(detail)) return SESSION_EXPIRED
		if (GOOGLE_DETAILS.has(detail)) return 'Не удалось войти через Google. Попробуйте ещё раз.'
		if (status === 422) {
			const validation = describeValidationError(detail)
			if (validation) return validation
		}
		if (/[А-Яа-яЁё]/.test(detail)) return detail
	}

	return describeByStatus(status)
}
