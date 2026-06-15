import winston from 'winston';

const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white',
};

winston.addColors(colors);

const format = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
  winston.format.metadata({ fillExcept: ['message', 'level', 'timestamp'] }),
  winston.format.printf(
    (info: any) => {
      const correlationId = info.metadata?.correlationId ? `[${info.metadata.correlationId}] ` : '';
      const metaStr = Object.keys(info.metadata || {}).filter(k => k !== 'correlationId').length 
        ? ` ${JSON.stringify(info.metadata)}` 
        : '';
      return `${info.timestamp} ${info.level.toUpperCase()}: ${correlationId}${info.message}${metaStr}`;
    }
  )
);

const transports = [
  new winston.transports.Console({
    format: process.env.NODE_ENV === 'production' 
      ? winston.format.json() 
      : winston.format.combine(winston.format.colorize({ all: true }), format),
  }),
];

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  levels,
  transports,
});

export default logger;
