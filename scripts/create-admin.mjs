import { createClient } from "@supabase/supabase-js";
const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, ADMIN_USERNAME: user, ADMIN_PASSWORD: pass } = process.env;
if (!url || !key || !user || !pass) { console.error("Preencha NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_USERNAME e ADMIN_PASSWORD no .env.local"); process.exit(1); }
const slug = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const sb = createClient(url, key), email = `${slug(user)}@fnhub.app`;
const { data, error } = await sb.auth.admin.createUser({ email, password: pass, email_confirm: true, user_metadata: { username: user } });
if (error && !/already/i.test(error.message)) { console.error(error.message); process.exit(1); }
let uid = data?.user?.id;
if (!uid) uid = (await sb.auth.admin.listUsers({ perPage: 1000 })).data.users.find(u => u.email === email)?.id;
await sb.auth.admin.updateUserById(uid, { password: pass }); // garante a senha do .env.local
const { error: e2 } = await sb.from("profiles").update({ role: "admin" }).eq("user_id", uid);
console.log(e2 ? "Erro: " + e2.message : `Admin "${user}" pronto. Entre com esse usuário e a senha definida no .env.local.`);
