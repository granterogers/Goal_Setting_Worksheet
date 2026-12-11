# Goal Wheel

A goal-setting worksheet for the web. Write your goals, next steps and how you'll feel around the heart, then download it as a desktop wallpaper, a phone wallpaper or a printable PDF. Includes an optional AI collage built from your goals, and "Talk to me": speak your goals and the wheel fills itself in as you talk. Available in English, Spanish, French, Portuguese and Greek (use the flag button, or add ?lang=es / fr / pt / el to the link).

Live site: https://granterogers.github.io/Goal_Setting_Worksheet/

## Free helper (Cloudflare Worker)

Pictures, voice notes and "Talk to me" use a free Cloudflare Worker. Its code is `cloudflare-worker.js`. To set it up: create a Worker, paste the file in, add a Workers AI binding named `AI`, then deploy. The Worker's address is set once, in `IMAGE_WORKER` near the collage code in `index.html`. If the address changes, update it there. Only https://granterogers.github.io is allowed to use the Worker (see `ALLOWED_ORIGINS` in the Worker).
