UNDESK.cc — branding + owner-only analytics update

Replace in the GitHub repository:
- server.js
- public/app.js
- public/index.html

Append the full contents of public/analytics-additions.css to the END of your existing public/style.css.
Do not replace your existing style.css with the additions file.

Then in Render → Web Service undesk → Environment add:
- Key: ADMIN_CODE
- Value: a separate long random secret code, different from ACCESS_CODE.
Do not share this value. This code unlocks the private statistics page.

Commit changes in GitHub. Render should deploy automatically.
The statistics API also checks the admin session server-side, so hiding the button alone is not the security measure.
