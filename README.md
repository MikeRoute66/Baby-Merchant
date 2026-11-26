# BabyMerchant
A text trading game (and sin against best practices) by J.R. Willett

Play this edition at https://mikeroute66.github.io/Baby-Merchant/.
The original game is at https://dacoinminster.github.io/BabyMerchant/.

Open **Leaderboard** from the title screen or while playing. Anyone can view the
top 100 scores. Create an account with a username and password, then use **Submit
current net worth** during play to post a score. The leaderboard keeps each
account's highest submission. Usernames are case-insensitive, and accounts use
username and password only, so there is no email-based password reset.

Game saves stay in the browser. The shared leaderboard uses the dedicated Baby
Merchant Supabase project and accepts game-reported net worth. GitHub Pages
serves the static game. The Supabase migration and registration function live in
`supabase/`, and `leaderboard-config.js` contains the project's public browser
configuration.
