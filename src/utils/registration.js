export function validateRegistration({ fullName, email, password, confirmPassword }) {
  if (!fullName.trim()) return 'Please enter your full name.'
  if (fullName.trim().length > 120) return 'Name must be at most 120 characters.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 160) {
    return 'Please enter a valid email.'
  }
  if (password.length < 6 || password.length > 128) return 'Password must be 6-128 characters.'
  if (password !== confirmPassword) return 'Passwords do not match.'
  return ''
}
