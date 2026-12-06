import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
const base = process.env.SITE_BASE || (process.env.SITE_URL ? new URL(process.env.SITE_URL).pathname : '/');
export default defineConfig({base,appType:"mpa",plugins:[react()],preview:{allowedHosts:true}});
