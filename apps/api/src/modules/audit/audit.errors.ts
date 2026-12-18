export class Denied extends Error {
  constructor(readonly code?: string) {
    super('Operation denied')
  }
}
export class SensitiveInput extends Denied {
  constructor() {
    super()
    this.message = 'Remove sensitive information and try again.'
  }
}
