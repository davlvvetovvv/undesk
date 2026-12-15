UNDESK analytics update

Replace these files in your GitHub repository:
- server.js
- public/app.js
- public/index.html

Then copy the contents of public/analytics-additions.css to the END of your existing public/style.css.
Do not replace style.css with analytics-additions.css; it only contains extra styles.

The update records analytics only after a visitor clicks Allow. It stores visit/page-view time,
coarse device type and browser family. It does not store IP addresses or raw user-agent strings.
The Statistics page is visible to users who can log in with the shared access code.
