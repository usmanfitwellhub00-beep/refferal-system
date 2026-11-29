import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

// Load NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY from .env.local
const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1)];
    })
);

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const { data, error } = await supabase.auth.signUp({
  email: "m.mustafasohail@gmail.com",
  password: "Mustafa@2026",
  options: {
    data: {
      full_name: "Mustafa Sohail",
      cnic: "00000-0000000-0",
      phone: "03000000000",
      payment_method: "easypaisa",
      account_title: "Mustafa Sohail",
      account_number: "0000000000",
    },
  },
});

if (error) {
  console.error("SIGNUP_ERROR:", error.message);
  process.exit(1);
}

console.log("SIGNUP_OK user_id=", data.user?.id, "session=", !!data.session);
