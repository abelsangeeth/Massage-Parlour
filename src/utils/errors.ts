export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details: any[];

  constructor(message: string, statusCode: number = 500, code: string = 'INTERNAL_SERVER_ERROR', details: any[] = []) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

export class BadRequestError extends AppError {
  constructor(message: string, code: string = 'BAD_REQUEST', details: any[] = []) {
    super(message, 400, code, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string, code: string = 'UNAUTHORIZED', details: any[] = []) {
    super(message, 401, code, details);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string, code: string = 'FORBIDDEN', details: any[] = []) {
    super(message, 403, code, details);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, code: string = 'RESOURCE_NOT_FOUND', details: any[] = []) {
    super(message, 404, code, details);
  }
}

export class ConflictError extends AppError {
  constructor(message: string, code: string = 'RESOURCE_CONFLICT', details: any[] = []) {
    super(message, 409, code, details);
  }
}
