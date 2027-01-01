# Cove

The web you follow, in calmer water.

Cove is a feed reader. It collects articles from the blogs, newsletters and changelogs you follow, and shows them in one calm list. You can try it as a guest, without an account.

A cove is a small, sheltered bay: the sea still comes in, but the water is calm. The app does the same for reading. Everything you follow arrives, without the ads, trackers and noise around it.

It is built as a [Frontend Mentor](https://www.frontendmentor.io) Product Challenge.

<!--
TODO before submitting: add the live address and a screenshot, then remove this comment.

**[Try Cove as a guest](https://YOUR-ADDRESS/guest)**

![The article list in Cove](docs/screenshot.png)
-->

## What it does

- **Follow any site:** paste a website address and Cove finds its RSS or Atom feed. You can also pick from suggested feeds.
- **Read in one place:** browse all articles, one category or one feed, as a list, cards or compact rows.
- **Catch up quickly:** the digest picks a short selection from the last day or week.
- **Keep and find articles:** save them for later, or search through everything.
- **Browse lists without being followed:** the logos of feeds come from Cove instead of each site, so those sites don't learn who reads them. Pictures in articles still come from the sites.
- **Move your feeds:** import and export them as an OPML file, the format most feed readers use.
- **Know when a feed breaks:** see which feeds stopped updating, and why.
- **Use the keyboard:** press `?` to see the shortcuts, or `Ctrl+K` to jump anywhere.
- **Read comfortably:** choose the font, text size, spacing and contrast. The app's Accessibility page explains what is supported.

## Design decisions

The challenge left three features open. This is what Cove does, and why.

### Finding the first feeds

**The problem:** a new reader is empty, and most people do not know the feed addresses of the sites they like.

**What Cove does:**

- After signing up, you pick topics instead of addresses. Choosing a topic selects all its feeds, and you can leave out the ones you don't want.
- People who come from another reader can import their feeds from the same page. Anyone can skip it.
- Later, Discover offers the same 41 suggested feeds with a search, topic filters and a preview of the latest headlines. It also finds the feed of any website you enter.
- Guests skip this step. They start with 19 feeds in five categories, so there is something to read right away.

**The trade-off:** the suggestions are chosen by hand. That keeps them short and described in plain words, but they only cover technology and design, and there are no personal recommendations.

### The digest

**The problem:** in a list sorted by date, a site that posts fifty times a day hides one that posts once a month.

**What Cove does:**

- It picks a few articles per category from the last day or week, with at most two from each feed. The newest article of each feed comes first, starting with the feeds that post less.
- Each pick says why it is there, such as "Only post today" or "First post in 3 weeks".
- Articles you have read stay in the digest. It does not fill up again while you work through it, so you can finish it.

**The trade-off:** the rules are simple enough to explain in one line, but they do not know what you find interesting. The digest covers a fixed period, not the time since your last visit, and its size cannot be changed.

### List layouts

**The problem:** some people scan titles, and others choose by summary or picture.

**What Cove does:**

- There are three layouts. **List** is the default and shows a short summary, **Cards** looks like a front page, and **Compact** fits the most articles on a screen.
- In Cards, each day opens with its newest article in a large card. The pictures of the other articles are small and next to the text, because many feeds have none and a large one would leave empty space in the cards beside it. The order stays newest first, also for the keyboard.
- Some feeds send only links as the summary. Those are left out, so the article shows just its title.
- On small screens, cards become one column. Compact rows move the source below the title, which can then take two lines.
- You switch layouts above the list or from the command palette.

**The trade-off:** your choice applies to every list and is saved with your account, so it follows you to other devices. You cannot give each category its own layout. The digest always uses the list, because it needs room for the reason next to each article.

## Accessibility first

The challenge also suggests picking an extra to go deeper on. Cove's is accessibility, because reading is all the app is for.

- **Reading settings:** choose the font, text size, line spacing and line length. Lexend, a font with wide and simple letters, can be used for the whole app.
- **High contrast:** both themes have a high contrast version, which follows your device by default. Its text meets the strictest contrast level of the accessibility guidelines (WCAG AAA).
- **Keyboard:** everything works without a mouse. Shortcuts that use a single key can be turned off, because they can get in the way of assistive technology.
- **Not only color:** unread articles, feed problems and the current page also use text, an icon or a line.
- **Less motion:** the app's animations stop when your device asks for reduced motion. Animated pictures inside articles keep moving.

Cove has not been tested with a screen reader or by people with disabilities yet. The Accessibility page in the app says so too, and lists the other known limits.

## Built with

| Part     | Tools                                           |
| -------- | ----------------------------------------------- |
| Server   | PHP, Laravel 13                                 |
| Pages    | React 19, TypeScript, Inertia 3, Tailwind CSS 4 |
| Database | PostgreSQL                                      |
| Tests    | Pest, Vitest, PHPStan                           |

## Run it on your computer

You need:

- PHP 8.4 or newer, with the `pdo_pgsql` extension
- Composer
- Node.js 22.18 or newer
- PostgreSQL

**1. Get the code**

```bash
git clone https://github.com/brandeth/rss-reader.git
cd rss-reader
```

**2. Create the database**

```bash
createdb -U postgres rss_reader
```

**3. Add your settings**

```bash
cp .env.example .env
```

Open `.env` and set `DB_USERNAME` and `DB_PASSWORD` to your PostgreSQL login. Change `DB_PORT` if yours is not 5432.

**4. Install everything**

```bash
composer setup
```

**5. Start the app**

```bash
composer run dev
```

Open [http://localhost:8000](http://localhost:8000) and choose **Try as guest**. The first articles can take a minute to appear, because they are fetched in the background.

To get an account to log in with, run `php artisan db:seed`. The email is `test@example.com` and the password is `password`.

### If something goes wrong

- **Feeds show a certificate error:** PHP cannot find its list of trusted certificates. Set `curl.cainfo` in your `php.ini` to a certificate file, such as the one from [curl.se](https://curl.se/docs/caextract.html).
- **No new articles appear:** make sure that `composer run dev` is still running. It also starts the parts that fetch feeds.

## Run the tests

The tests use their own database:

```bash
createdb -U postgres rss_reader_testing
composer ci:check
```

This checks the formatting and types, and runs the PHP and JavaScript tests.

## Put it online

The app is ready for the free plans of [Render](https://render.com) and [Supabase](https://supabase.com). It can share a Supabase project with other apps, because it gets its own schema and login.

1. **Prepare the database.** In the SQL editor of Supabase, run [`render/database.sql`](render/database.sql) once. Copy the password it shows.
2. **Find the address.** In Supabase, choose **Connect** and look for the **session pooler**. Copy its host, and the project reference, which is the part after `postgres.` in the username.
3. **Create the app.** In Render, choose **New > Blueprint** and pick this repository. Render reads [`render.yaml`](render.yaml) and asks for three values:

| Setting       | Value                                            |
| ------------- | ------------------------------------------------ |
| `DB_HOST`     | The host of the session pooler                   |
| `DB_USERNAME` | `rss_reader.` followed by your project reference |
| `DB_PASSWORD` | The password from step 1                         |

The region in `render.yaml` is Virginia. Change it first if your database is somewhere else, because Render can't move an app later.

## What you can learn from it

Each topic points to the code where it happens.

- **Fetching pages safely:** people can enter any address, so the server must never open private ones. See [`CheckPublicUrl`](app/Actions/Feeds/CheckPublicUrl.php) and [`DownloadFeed`](app/Actions/Feeds/DownloadFeed.php).
- **Showing HTML from strangers:** articles are cleaned before they are shown, so that they cannot run scripts. See [`PrepareArticle`](app/Actions/Feeds/PrepareArticle.php).
- **Handling messy data:** real feeds have missing dates, broken formats and odd details. See [`ParseFeed`](app/Actions/Feeds/ParseFeed.php) and [its tests](tests/Feature/Feeds/ParseFeedTest.php).
- **Working in the background:** feeds are fetched by a queue, so that pages stay fast. See [`RefreshFeed`](app/Actions/Feeds/RefreshFeed.php).
- **Searching with PostgreSQL:** an index makes search quick without a separate search service. See [`ItemSearch`](app/Actions/Feeds/ItemSearch.php).
- **Counting efficiently:** one query counts the unread articles of all feeds at once, instead of feed by feed. See [`BuildSidebar`](app/Actions/Feeds/BuildSidebar.php).
- **Testing accessibility:** a small test checks that the text colors of every theme have enough contrast. See [`contrast.test.ts`](resources/js/lib/contrast.test.ts).

<!--
TODO before submitting: run Lighthouse on the live guest page, fill in the scores and remove this comment.

## Lighthouse scores

Measured on the live site on DATE.

| Category       | Score | Target       |
| -------------- | ----- | ------------ |
| Performance    |       | more than 85 |
| Accessibility  |       | more than 90 |
| Best practices |       | more than 90 |
-->

## Known limits

- **Quiet hosting:** on Render's free plan, the app goes to sleep when nobody uses it. The next visit can take a minute, and new articles take a moment to appear.
- **Email:** password resets and email verification need a host that can send email. Set `AUTH_EMAILS_ENABLED=false` to turn them off when it can't.
- **Short articles:** some feeds only share a summary. Cove links to the website for the rest.
- **Large feeds:** at most 200 articles are read from a feed at a time. An account can follow up to 500 feeds.
- **Settings per device:** the theme and reading settings are kept in the browser, so you choose them again on another device.

## How AI was used

I built this project together with an AI coding assistant.

- **My part:** I decided what to build and in which order, asked questions before the bigger steps, and approved each plan before work started. I also chose the hosting and the rules for commits and branches.
- **The AI's part:** it suggested plans, wrote most of the code and tests, tried features in a browser, measured performance and drafted this README.

What I took from working this way:

- **Discuss first, then build.** Talking about the risks of file uploads before building the import led to clear limits on file size and the number of feeds.
- **Ask for proof.** Tests, measurements and trying a feature in the browser say more than "it works".
- **Check the answers.** AI can be wrong with confidence. Tests that passed on my computer failed on GitHub, and its first hosting costs were incorrect.
- **Keep changes small.** One branch for each change made the work easier to review and fix.
