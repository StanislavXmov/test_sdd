import type { ActivationCode } from '@rooms/contracts'
import type { ActivationState } from './model/activation.reducer'

export const messages: Record<ActivationCode, string> = {
  INVALID_REQUEST:
    "Не удалось обработать запрос. Откройте исходную ссылку ещё раз.",
  INVALID_ACTIVATION_TOKEN:
    "Ссылка недействительна или срок её действия истёк. Запросите новую ссылку у администратора.",
  ORIGIN_REJECTED:
    "Адрес приложения не подтверждён. Обратитесь к администратору.",
  CSRF_INVALID:
    "Срок проверки безопасности истёк. Обновите защиту и введите пароль заново.",
  PASSWORD_TOO_SHORT: "Используйте не менее 15 символов.",
  PASSWORD_TOO_LONG: "Используйте не более 128 символов.",
  PASSWORD_BLOCKED:
    "Этот пароль встречается в списке небезопасных паролей. Выберите другой.",
  RATE_LIMIT_EXCEEDED: "Слишком много попыток.",
  SERVICE_UNAVAILABLE: "Сервис временно недоступен.",
  INTERNAL_ERROR: "Не удалось выполнить запрос.",
};

const uncertain = 'Не удалось подтвердить результат. Учётная запись могла быть активирована.'

export function feedback(state: ActivationState) {
  switch (state.status) {
    case 'missing': return 'Откройте исходную ссылку активации.'
    case 'checking': return 'Проверяем ссылку…'
    case 'success': return 'Пароль установлен. Теперь можно закрыть эту страницу.'
    case 'invalid':
      return state.uncertain && state.code === 'INVALID_ACTIVATION_TOKEN'
        ? 'Ссылка больше не действует. Активация могла завершиться. Проверьте доступ у администратора.'
        : Reflect.get(messages, state.code)
    case 'retry':
      if (!state.uncertain) return Reflect.get(messages, state.code)
      return state.code === 'CSRF_INVALID' ? uncertain + ' Обновите защиту для проверки ссылки.' : uncertain
    case 'throttled': {
      const guidance = state.seconds > 0
        ? `${messages.RATE_LIMIT_EXCEEDED} Повторите через ${state.seconds} сек.`
        : 'Теперь можно повторить проверку ссылки.'
      return state.uncertain ? uncertain + ' ' + guidance : guidance
    }
    case 'form': return ''
  }
}

export function retryLabel(state: ActivationState) {
  if (state.status !== 'retry' && state.status !== 'throttled') return
  if (state.status === 'retry' && state.code === 'CSRF_INVALID') return 'Обновить защиту'
  return state.uncertain ? 'Проверить состояние ссылки' : 'Повторить попытку'
}
