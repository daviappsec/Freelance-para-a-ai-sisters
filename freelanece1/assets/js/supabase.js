// Carrega o Supabase
const SUPABASE_URL = "https://qtbgvubcjmvrxkeafgpe.supabase.co";

const SUPABASE_ANON_KEY = "sb_publishable_ewrb21bEqemgOHgMD6uWNw_fDVqFcJL";

// Cria a conexão
window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);