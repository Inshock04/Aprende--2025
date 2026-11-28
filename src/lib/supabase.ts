/// <reference types="vite/client" />
import { createClient } from '@supabase/supabase-js';

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const rawSupabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

function isValidHttpUrl(value?: string): value is string {
  if (!value || value === 'sua_supabase_url_aqui') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const hasValidCredentials =
  isValidHttpUrl(rawSupabaseUrl) &&
  Boolean(rawSupabaseAnonKey) &&
  rawSupabaseAnonKey !== 'sua_supabase_anon_key_aqui';

if (!hasValidCredentials) {
  console.warn(
    '⚠️ Credenciais do Supabase não configuradas ou com valores de exemplo no .env. Usando URL placeholder para modo demonstração.',
  );
}

export const supabase = createClient(
  hasValidCredentials ? rawSupabaseUrl : 'https://placeholder-url.supabase.co',
  hasValidCredentials ? rawSupabaseAnonKey! : 'placeholder-anon-key',
);
