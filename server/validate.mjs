export class RequestError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function check(condition, message, status = 400) {
  if (!condition) throw new RequestError(status, message)
}

export function string(value, max, name, required = true) {
  check(typeof value === 'string' && value.trim().length <= max && (!required || value.trim()), `Invalid ${name}.`)
  return value.trim()
}

export function integer(value, min, max, name) {
  check(Number.isInteger(value) && value >= min && value <= max, `Invalid ${name}.`)
  return value
}
