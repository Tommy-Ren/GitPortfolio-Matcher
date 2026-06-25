import { createApp } from "./cli/app.js";

await createApp().parseAsync(process.argv);
