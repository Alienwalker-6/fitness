// js/supabaseClient.js
// Put your Supabase URL & ANON KEY here (same as your existing project)
const SUPABASE_URL = 'https://fccnteqllafwhjlhhcoz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjY250ZXFsbGFmd2hqbGhoY296Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA0ODUyNjMsImV4cCI6MjA3NjA2MTI2M30.fiU9LtMjJRwBnyRpX--nJrnn_83utJ9kbEOQvoZ9IGc';

const { createClient } = supabase;
export const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
