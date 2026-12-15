UNDESK.cc — simplified update (no analytics)

Replace these files in your GitHub repository:
- server.js
- public/app.js
- public/index.html

Append the contents of public/analytics-additions.css to the END of your existing public/style.css.
Do not replace your existing style.css.

This version removes all visitor analytics, statistics pages, consent banner, admin statistics access,
and the custom spiral mark. It keeps the bold monochrome UNDESK.cc wordmark and shared notes/login.

No ADMIN_CODE environment variable is needed. You can leave any old ADMIN_CODE variable in Render;
this version does not use it.
Commit the changes in GitHub. Render should deploy automatically.
