# Tiv People (Node + MongoDB + React)

Tiv People is the website. **WASEM** is its learning assistant (the AI agent). Tagline: Learn and Speak Tiv with WASEM (Tiv Assistant).

One git repo, one VS Code workspace.

```
client/   React (Vite), deploys to Vercel
server/   Node + Express + Mongoose, deploys to Render
```

Pages: `/` landing page with the history of the Tiv people, `/chat` dictionary and assistant, `/signin`, `/signup`, `/admin` (words, native-speaker review, approved examples, accounts).

## 1. Local setup
1. Install Node 20+ and open `tiv-assistant.code-workspace` in VS Code.
2. Create a free MongoDB Atlas cluster. Create a database user and allow your IP (use 0.0.0.0/0 for now; tighten later). Copy the connection string.
3. `cp server/.env.example server/.env` and fill in `MONGODB_URI`, `ANTHROPIC_API_KEY`, `JWT_SECRET` (make one with `openssl rand -hex 32`) and `ADMIN_SIGNUP_CODE` (a secret you invent).
4. In the VS Code terminal:
   ```
   npm run install:all     # installs root, server and client; creates package-lock.json files
   npm run seed            # loads the 190 starter entries into MongoDB
   npm run dev             # server on :4000, client on :5173
   ```
5. Open http://localhost:5173. Create your admin account at http://localhost:5173/admin (tab "Create admin account", with the `ADMIN_SIGNUP_CODE`).

## 2. Git
```
git init && git add . && git commit -m "Tiv assistant"
```
Create a GitHub repo, push, and commit the generated `package-lock.json` files.

## 3. Deploy the API on Render
1. New > Blueprint, pick the repo. Render reads `render.yaml` (root directory `server`).
2. Set the secret variables: `MONGODB_URI`, `ANTHROPIC_API_KEY`, `ADMIN_SIGNUP_CODE`, `JWT_SECRET` (Render can generate it) and `CLIENT_ORIGIN` (your Vercel URL, no trailing slash; comma-separate several). If you update an existing service, add `JWT_SECRET` and `ADMIN_SIGNUP_CODE` by hand.
3. After deploy, open `https://YOUR-API.onrender.com/api/health`. It should return `{"ok":true}`.
4. Free Render services sleep after inactivity, so the first message after a quiet period can take about a minute.
5. In Atlas, make sure the network allowlist lets Render connect.

## 4. Deploy the client on Vercel
1. New Project, import the same repo, set **Root Directory** to `client`. Vite is detected automatically.
2. Add the environment variable `VITE_API_URL` = your Render URL (no trailing slash).
3. Deploy, then put the Vercel URL into `CLIENT_ORIGIN` on Render and redeploy the API.

## Visitors, members and (later) subscriptions
Subscriptions are **switched off for now**. All the code is kept, behind one setting: `SUBSCRIPTIONS_ENABLED` (0 = off, 1 = on) on the server. No payment screens, prices or Subscribe buttons are shown while it is 0.

| Who | What they get each day (defaults) |
|---|---|
| **Visitor** (no account) | 8 messages, 2 WASEM answers (only for questions the dictionary knows), 3 dictionary matches per question. Then they are asked to create a free account. |
| **Member** (free, email-confirmed account) | 60 messages, 15 WASEM answers (any question), 8 dictionary matches per question. |
| **Admin** | No limits. |
| **Subscriber** (only when subscriptions are on) | No limits. |

- Change the numbers with `VISITOR_DAILY_MESSAGES`, `VISITOR_DAILY_AI`, `VISITOR_DICT_RESULTS`, `MEMBER_DAILY_MESSAGES`, `MEMBER_DAILY_AI`, `MEMBER_DICT_RESULTS`.
- Answers already approved by a native speaker are free for everyone and do not count.
- **If WASEM's AI fails** (for example, the Anthropic account has no credit), everyone gets dictionary results. The admin Status tab shows this.
- **Spend guard:** `FREE_DAILY_AI_LIMIT` caps WASEM answers for all visitors and members together each day.
- Visitors are counted by a random id in their browser, so someone who clears their browser data gets a fresh allowance. Accounts are the real fix, which is why members get more.

### Turning subscriptions on later
1. Set up Paystack (below) and put `PAYSTACK_SECRET_KEY` on Render.
2. Set `SUBSCRIPTIONS_ENABLED=1` and, if you want, `PASS_PRICE_NGN` (default 400) and `PASS_DAYS` (default 30).
3. Members who reach a limit will then be offered a pass, and subscribers get unlimited WASEM answers. Nothing else changes; no redeploy of the website is needed.

### Set up payments (Paystack)
1. Create a Paystack account and copy your **test** secret key (`sk_test_...`).
2. On Render add `PAYSTACK_SECRET_KEY`.
3. In Paystack, Settings, API Keys & Webhooks, set the webhook URL to `https://YOUR-API.onrender.com/api/pay/webhook`.
4. Test with Paystack's test cards. The admin Status tab should show one paid payment and one active subscriber.
5. For real money, finish Paystack's business verification and use the live key (`sk_live_...`).

## How answers are made
Each message: the server finds matching entries in the `entries` collection (exact Tiv word, word inside a phrase,
prefix, or English word), adds the latest 20 approved examples, and asks Claude to answer in Tiv without inventing words.
Native speakers tick "Checked" on words in the admin page, and turn good corrections into approved examples.

## Before going public
- Get permission from Tiv Language Learning, Omniglot (Simon Ager) and the Bible Society of Nigeria for their material.
- Have a native speaker test 50 or more real questions.
- Keep the health, legal and money warning on the page.

## Accounts
- Users sign up with name, email and password (8+ characters; the eye button shows or hides the password). Passwords are stored as salted scrypt hashes, never as text.
- Sign-in gives a 7-day token. Subscribing needs an account, and the pass belongs to the account, so it works on any device.
- Admin accounts can only be created with the secret `ADMIN_SIGNUP_CODE`. After you have made your admins, remove that variable on Render to switch admin sign-up off.
- **Email confirmation:** a new account must open the link in a confirmation email (valid 24 hours) before it can sign in. Admin accounts made with the sign-up code skip this. Set `REQUIRE_VERIFIED_EMAIL=0` to let unconfirmed accounts sign in. Accounts that existed before this feature are trusted.
- **Password reset:** "Forgot your password?" emails a one-time link (valid 1 hour). Using it signs the person in and ends all older sessions.
- An admin can disable an account in the Users tab.
- The old `ADMIN_KEY` is only used as the sign-up code if `ADMIN_SIGNUP_CODE` is not set.

## Landing page
The history text is in `client/src/Landing.jsx` and was written for this site from the sources listed at the bottom of the page. The illustrations are drawn in `client/src/art.jsx`. The logo files are in `client/public/`.

## Community: words and discussion
- **Add words (no sign-in, no subscription needed).** Anyone can suggest a Tiv word with its meaning. Each different person who suggests or agrees with the same meaning is one match. A word joins the dictionary (marked unchecked) when `COMMUNITY_ACCEPT_AT` (default 3) different people match.
- **Least matches are dropped.** When one meaning is accepted, rival meanings with half its matches or fewer are rejected. If a word already has 5 competing meanings, the one with the fewest matches (if it has just one) is replaced by a new suggestion. A suggestion that never gets enough matches expires after `COMMUNITY_EXPIRE_DAYS` (default 60). Two meanings that each reach 3 matches are both kept, because Tiv words can have more than one meaning.
- **Admin Community tab** lets you accept or reject any suggestion by hand.
- **Discussion on the home page.** Anyone can start a topic or reply with text. Signed-in members can also add a photo or a voice note (2 files, 2 MB each). Photos are shrunk in the browser before upload.
- **Safety:** links and email addresses are blocked, three different reports hide a post until an admin looks at it, and the admin Posts tab can show, hide or delete posts.
- **Where files are kept:** photos and voice notes are stored in MongoDB. The free Atlas plan holds 512 MB, so check the size now and then, or move media to a storage service when you grow.
- **Word of the day** and **Top contributors** are on the home page to give people a reason to return.
- Set `USE_PUBLIC_DNS=1` in `server/.env` if MongoDB gives a `querySrv ECONNREFUSED` error on your own computer.

## Email setup (needed for confirmation and password reset)
Render's free plan blocks the usual email ports (SMTP 25, 465, 587), so this app sends email through a provider's web API.
1. **Brevo (easiest start).** Create an account, go to SMTP & API, then API Keys, and make a key. Under Senders, add and verify the address you will send from (for example `info@frankiecode.org.ng`). Set on Render: `BREVO_API_KEY` and `EMAIL_FROM` as `Tiv People <info@frankiecode.org.ng>`.
2. **Resend (when your domain DNS is ready).** Verify `frankiecode.org.ng` in Resend, make an API key, and set `RESEND_API_KEY` and `EMAIL_FROM`.
3. The sender in `EMAIL_FROM` must be one your provider has verified, or emails are rejected. Use only one provider's key.
4. If no key is set, the server prints a warning, new accounts are NOT email-verified, and reset emails cannot be sent. The admin Status tab shows the email state.
5. **While developing,** put `EMAIL_DEBUG_LOG=1` in `server/.env`. The email, with its link, is printed in the terminal instead of being sent. Do not set it on Render.
Also check the spam folder when testing, and check each provider's current free daily limit.

## Look and pictures
- Colours are set at the top of `client/src/styles.css` (deep blue `--navy`, browns `--green`, `--leaf`, `--tint`, `--paper`).
- The pictures are in `client/public/img/`. Their captions, descriptions and credits are listed in one place, `PHOTOS` in `client/src/Tourism.jsx`. Captions were taken from the file names and the text on the pictures, so check them.
- Only use pictures you own or have permission for. Stock-photo thumbnails with a watermark (for example Shutterstock) are not allowed. To credit a photographer, add `credit: '...'` to its entry in `PHOTOS`; credits show in the gallery viewer.
- The map is an OpenStreetMap embed centred on Makurdi. The phrasebook, travel tips and "Discover" cards are in `Tourism.jsx` and are easy to edit.

## The mobile app (installable)
Tiv People is an installable web app (PWA). Visitors get a **Get the app** section on the home page. On Android Chrome and computers an **Install the app** button appears; on iPhone the steps are Share, then Add to Home Screen (Safari).
- Files: `client/public/manifest.webmanifest`, `client/public/sw.js` (service worker), `client/public/offline.html`, the `icon-*.png` files, and `client/src/InstallApp.jsx`.
- The service worker stores only the app's own files. It never stores answers from the API. Change `VERSION` in `sw.js` to make every phone drop its stored files.
- Optional store buttons: set `VITE_ANDROID_APK_URL` (an APK you host, for example `/downloads/tiv-people.apk`) and/or `VITE_PLAY_STORE_URL` on Vercel, then redeploy. Make the Android file from the live site with PWABuilder (pwabuilder.com). The Set-up Guide PDF has the steps.

## Version 11 additions

- **Private family trees** (`/family`). Each family keeps its own tree, visible only to its members. Anyone can search by family name or place and sees only the name, place and founder. A signed-in person asks to join (with a short message) and the keeper approves or declines in the Keeper's panel. Members add children and wives and edit what they added; only the keeper or an admin removes people. Admins can open every tree for support. The "Muemue family" tree is created automatically on first start with no keeper of its own, so admins approve its members.
  - Optional settings on Render: `FAMILY_TREES_PER_MEMBER` (default 3), `FAMILY_ADDS_PER_DAY` (default 40 per hour per person), `FAMILY_MAX_PEOPLE` (default 3000 per tree).
- **Shorter landing page.** Long texts show about 150 characters with a Read more / Read less button.
- **Menu button** on phones and tablets, shorter footer.
- **iPhone install guide**: 3 visual steps, a warning with a Copy link button inside WhatsApp or Facebook browsers, and a clear note that there is no App Store version yet.
- Admin Status now shows the number of family trees and people.
- **Christmas decorations.** Poinsettias, gift boxes and bows drift down every page from 1 December 2026 and disappear by themselves at midnight (Nigeria time) on 16 January 2027. Visitors can hide them with a button, and they are switched off for people who have asked their device to reduce motion. To change the dates, edit `FESTIVE_START` and `FESTIVE_END` in `client/src/Festive.jsx`. To remove the feature later, delete `Festive.jsx` and its two lines in `App.jsx`.


## Version 13 additions: New Year 3GB data reward
- A popup (and a small "3GB data reward" button) invites visitors to sign up within 72 hours. Members who joined in the window are asked to add 10 Tiv words; then a WhatsApp button (wa.me/2349075435559) appears.
- Only words a member typed in themselves count (not "That is right" clicks), only after they joined, and rejected words do not count. Older members see nothing.
- The server decides everything, and the WhatsApp link is only sent after the 10th word. The message includes the member's name and email.
- Admin > reward tab lists who finished, so you can check their words (Community tab) and send the data.
- Settings on Render (all optional): PROMO_START (default 2026-12-31T16:42:00+01:00), PROMO_HOURS (72), PROMO_WORDS (10), PROMO_GB (3), PROMO_WHATSAPP (2349075435559), PROMO_ENABLED=0 to switch it off.

## Version 15 additions: Tiv board games
- /games lists two games: **Aterataa kaa** (Ayo, the seed-sowing game) and **Daa** (draughts). Each can be played against the computer (easy, medium, hard) or a friend on the same phone. No sign-up needed.
- Rules are written on each page under "How to play". Rules differ between villages, so they are kept in `client/src/games/ayo.js` and `daa.js` and can be changed there.
- Added to the menu, the landing page, the sitemap and the search-engine titles.
