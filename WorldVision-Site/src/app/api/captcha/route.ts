import { route } from "@/lib/api";
import { createCaptcha } from "@/lib/captcha";

export const dynamic = "force-dynamic";

export const GET = route(async () => createCaptcha());
