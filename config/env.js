import { config } from 'dotenv';

config({
    path: `.env.${process.env.NODE_ENV || "development"}.local`,
});

const strip = (value) => {
    if (value == null) return value;
    return String(value).trim().replace(/^["']|["']$/g, '');
};

export const PORT = strip(process.env.PORT);
export const NODE_ENV = strip(process.env.NODE_ENV);
export const DB_URI = strip(process.env.DB_URI);
export const JWT_SECRET = strip(process.env.JWT_SECRET);
export const JWT_EXPIRES_IN = strip(process.env.JWT_EXPIRES_IN);
export const ARCJET_ENV = strip(process.env.ARCJET_ENV);
export const ARCJET_KEY = strip(process.env.ARCJET_KEY);
export const QSTASH_TOKEN = strip(process.env.QSTASH_TOKEN);
export const QSTASH_URL = strip(process.env.QSTASH_URL);
export const EMAIL_PASSWORD = strip(process.env.EMAIL_PASSWORD);

// Prefer explicit SERVER_URL, then Render's auto-provided public URL
export const SERVER_URL = strip(
    process.env.SERVER_URL || process.env.RENDER_EXTERNAL_URL
);