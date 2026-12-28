# Cove

The web you follow, in calmer water.

Cove is a feed reader. It collects articles from the blogs, newsletters and changelogs you follow, and shows them in one calm list. You can try it as a guest, without an account.

A cove is a small, sheltered bay: the sea still comes in, but the water is calm. The app does the same for reading. Everything you follow arrives, without the ads, trackers and noise around it.

It is built as a [Frontend Mentor](https://www.frontendmentor.io) Product Challenge.

## What it does

- **Follow any site:** paste a website address and Cove finds its RSS or Atom feed. You can also pick from suggested feeds.
- **Read in one place:** browse all articles, one category or one feed, as a list, cards or compact rows.
- **Catch up quickly:** the digest picks a short selection from the last day or week.
- **Keep and find articles:** save them for later, or search through everything.
- **Move your feeds:** import and export them as an OPML file, the format most feed readers use.
- **Know when a feed breaks:** see which feeds stopped updating, and why.
- **Use the keyboard:** press `?` to see the shortcuts, or `Ctrl+K` to jump anywhere.
- **Read comfortably:** choose the font, text size, spacing and contrast. The app's Accessibility page explains what is supported.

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

## What you can learn from it

Each topic points to the code where it happens.

- **Fetching pages safely:** people can enter any address, so the server must never open private ones. See [`CheckPublicUrl`](app/Actions/Feeds/CheckPublicUrl.php) and [`DownloadFeed`](app/Actions/Feeds/DownloadFeed.php).
- **Showing HTML from strangers:** articles are cleaned before they are shown, so that they cannot run scripts. See [`PrepareArticle`](app/Actions/Feeds/PrepareArticle.php).
- **Handling messy data:** real feeds have missing dates, broken formats and odd details. See [`ParseFeed`](app/Actions/Feeds/ParseFeed.php) and [its tests](tests/Feature/Feeds/ParseFeedTest.php).
- **Working in the background:** feeds are fetched by a queue, so that pages stay fast. See [`RefreshFeed`](app/Actions/Feeds/RefreshFeed.php).
- **Searching with PostgreSQL:** an index makes search quick without a separate search service. See [`ItemSearch`](app/Actions/Feeds/ItemSearch.php).
- **Counting efficiently:** one query counts the unread articles of all feeds at once, instead of feed by feed. See [`BuildSidebar`](app/Actions/Feeds/BuildSidebar.php).
- **Testing accessibility:** a small test checks that the text colors of every theme have enough contrast. See [`contrast.test.ts`](resources/js/lib/contrast.test.ts).

## How AI was used

I built this project together with an AI coding assistant.

- **My part:** I decided what to build and in which order, asked questions before the bigger steps, and approved each plan before work started. I also chose the hosting and the rules for commits and branches.
- **The AI's part:** it suggested plans, wrote most of the code and tests, tried features in a browser, measured performance and drafted this README.

What I took from working this way:

- **Discuss first, then build.** Talking about the risks of file uploads before building the import led to clear limits on file size and the number of feeds.
- **Ask for proof.** Tests, measurements and trying a feature in the browser say more than "it works".
- **Check the answers.** AI can be wrong with confidence. Tests that passed on my computer failed on GitHub, and its first hosting costs were incorrect.
- **Keep changes small.** One branch for each change made the work easier to review and fix.
