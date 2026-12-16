# Fortnite Campeonatos
## 1. Supabase
- Crie um projeto. Em **SQL Editor**, rode em ordem: `supabase/INSTALAR_TUDO.sql` (já inclui tudo, cole e execute uma vez).
- Em **Authentication > Providers > Email**, DESLIGUE "Confirm email" (o login é por usuário).
- Copie URL, anon key e service_role key (Settings > API).
## 2. Local (VS Code)
- Copie `.env.example` para `.env.local` e preencha tudo, inclusive `ADMIN_USERNAME` e `ADMIN_PASSWORD`.
- `npm install` → `npm run criar-admin` (cria o admin, 1 vez) → `npm run dev`.
## 3. GitHub e Vercel
- `.env.local` já está no `.gitignore`: não vai para o GitHub.
- Na Vercel, defina só `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
## Segurança do admin
- Rode `npm run criar-admin` ANTES de divulgar o site para os amigos. Todo cadastro novo vira "jogador"; só o admin (ou o script) muda cargos.
- Nada de senha no código: ela só existe no seu `.env.local`.
