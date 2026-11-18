import { config } from "dotenv";

// Lokale Testkonfiguration laden (.env.test hat Vorrang vor .env.local)
config({ path: ".env.test", quiet: true });
config({ path: ".env.local", quiet: true });
