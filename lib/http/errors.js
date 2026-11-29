export class AppError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export const notFound = (what = 'Item') => new AppError('not_found', `${what} not found.`, 404);
export const verifyRequired = () => new AppError('verify_required', 'Please enter your phone digits first.', 401);
