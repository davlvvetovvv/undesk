UNDESK.cc — black-screen fix

In GitHub, replace ONLY:
- public/index.html
- public/app.js

Append the contents of public/analytics-additions.css to the END of your existing public/style.css.
Do NOT replace the whole style.css.

This removes an unused background layer and fixes an extra closing HTML tag while keeping the falling 0/1 canvas.
Then Commit changes. Wait for Render to finish deploying, then hard-refresh the site.
