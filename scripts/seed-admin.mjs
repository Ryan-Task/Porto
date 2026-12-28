import { createRequire } from "node:module";
import { createClient } from "@supabase/supabase-js";

const require = createRequire(import.meta.url);
const { loadEnvConfig } = require("@next/env");
loadEnvConfig(process.cwd());

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const adminEmail = process.env.PORTFOLIO_ADMIN_EMAIL?.trim().toLowerCase();
const adminPassword = process.env.PORTFOLIO_ADMIN_PASSWORD;

if (!supabaseUrl || !serviceRoleKey || !adminEmail || !adminPassword) {
  console.error(
    "Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, PORTFOLIO_ADMIN_EMAIL, and PORTFOLIO_ADMIN_PASSWORD in your local environment.",
  );
  process.exit(1);
}

if (
  adminPassword.length < 12 ||
  !/[a-z]/.test(adminPassword) ||
  !/[A-Z]/.test(adminPassword) ||
  !/[0-9]/.test(adminPassword) ||
  !/[^a-zA-Z0-9]/.test(adminPassword)
) {
  console.error(
    "Use an admin password with at least 12 characters, including lowercase, uppercase, a number, and a symbol.",
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: users, error: listError } = await supabase.auth.admin.listUsers({
  page: 1,
  perPage: 1000,
});
if (listError) throw listError;

const existingUser = users.users.find(
  (user) => user.email?.toLowerCase() === adminEmail,
);

const { data: userData, error: userError } = existingUser
  ? await supabase.auth.admin.updateUserById(existingUser.id, {
      password: adminPassword,
      email_confirm: true,
    })
  : await supabase.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
    });

if (userError) throw userError;
if (!userData.user) throw new Error("Supabase did not return the admin user.");

const { error: allowlistError } = await supabase
  .from("portfolio_admins")
  .upsert({ user_id: userData.user.id });
if (allowlistError) throw allowlistError;

console.log("Portfolio admin user is ready.");
