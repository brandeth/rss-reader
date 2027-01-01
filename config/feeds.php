<?php

return [

    /*
    |--------------------------------------------------------------------------
    | User Agent
    |--------------------------------------------------------------------------
    |
    | How the application introduces itself to the websites it fetches feeds
    | from. In production, include a link to the application so that website
    | owners can find out who is making the requests.
    |
    */

    'user_agent' => env('FEEDS_USER_AGENT', 'Mozilla/5.0 (compatible; FeedReader/1.0)'),

    /*
    |--------------------------------------------------------------------------
    | Refresh Interval
    |--------------------------------------------------------------------------
    |
    | The number of minutes to wait before a healthy starter feed is fetched
    | again. Users choose the interval for the feeds they follow. A website
    | can ask for a longer wait through its caching headers.
    |
    */

    'refresh_interval' => (int) env('FEEDS_REFRESH_INTERVAL', 30),

    /*
    |--------------------------------------------------------------------------
    | Last Visit File
    |--------------------------------------------------------------------------
    |
    | A file that is touched on every visit. The start scripts for Railway and
    | Render set it, and only update feeds while the app is used. Leave it empty when a
    | queue worker and the scheduler run all the time.
    |
    */

    'last_visit_file' => env('LAST_VISIT_FILE'),

    /*
    |--------------------------------------------------------------------------
    | Starter Feeds
    |--------------------------------------------------------------------------
    |
    | The curated feeds that guests start with, grouped by the category they
    | are placed in. They are always kept up to date.
    |
    */

    'starter' => [
        'Frontend' => [
            ['title' => 'CSS-Tricks', 'url' => 'https://css-tricks.com/feed/', 'site_url' => 'https://css-tricks.com/', 'description' => 'Tips, tutorials and guides about CSS and frontend'],
            ['title' => 'Smashing Magazine', 'url' => 'https://www.smashingmagazine.com/feed/', 'site_url' => 'https://www.smashingmagazine.com/', 'description' => 'In-depth articles on design, code and UX'],
            ['title' => 'Josh W. Comeau', 'url' => 'https://www.joshwcomeau.com/rss.xml', 'site_url' => 'https://www.joshwcomeau.com/', 'description' => 'Friendly, visual explanations of CSS and React'],
            ['title' => 'Kent C. Dodds', 'url' => 'https://kentcdodds.com/blog/rss.xml', 'site_url' => 'https://kentcdodds.com/', 'description' => 'React, testing and career advice'],
            ['title' => 'web.dev', 'url' => 'https://web.dev/static/blog/feed.xml', 'site_url' => 'https://web.dev/', 'description' => 'News and guidance on building for the modern web'],
            ['title' => 'MDN Blog', 'url' => 'https://developer.mozilla.org/en-US/blog/rss.xml', 'site_url' => 'https://developer.mozilla.org/en-US/blog/', 'description' => 'Web platform news from the makers of MDN'],
        ],
        'Design' => [
            ['title' => 'Sidebar.io', 'url' => 'https://sidebar.io/feed.xml', 'site_url' => 'https://sidebar.io/', 'description' => 'Five hand-picked design links every weekday'],
            ['title' => 'Nielsen Norman Group', 'url' => 'https://www.nngroup.com/feed/rss/', 'site_url' => 'https://www.nngroup.com/', 'description' => 'Research-based advice on user experience'],
            ['title' => 'Figma Blog', 'url' => 'https://www.figma.com/blog/feed/atom.xml', 'site_url' => 'https://www.figma.com/blog/', 'description' => 'Product news and stories about design work'],
            ['title' => 'A List Apart', 'url' => 'https://alistapart.com/main/feed/', 'site_url' => 'https://alistapart.com/', 'description' => 'Essays on web design, content and standards'],
            ['title' => 'UX Collective', 'url' => 'https://uxdesign.cc/feed', 'site_url' => 'https://uxdesign.cc/', 'description' => 'Stories about UX and product design'],
        ],
        'Backend & DevOps' => [
            ['title' => 'Cloudflare Blog', 'url' => 'https://blog.cloudflare.com/rss/', 'site_url' => 'https://blog.cloudflare.com/', 'description' => 'Networking, security and performance at scale'],
            ['title' => 'Vercel Blog', 'url' => 'https://vercel.com/atom', 'site_url' => 'https://vercel.com/blog', 'description' => 'Product updates and frontend infrastructure'],
            ['title' => 'The GitHub Blog', 'url' => 'https://blog.github.com/feed/', 'site_url' => 'https://blog.github.com/', 'description' => 'Engineering, open source and product news'],
            ['title' => 'Netlify Blog', 'url' => 'https://www.netlify.com/feed.xml', 'site_url' => 'https://www.netlify.com/blog/', 'description' => 'Building and deploying modern websites'],
        ],
        'General Tech' => [
            ['title' => 'The Pragmatic Engineer', 'url' => 'https://blog.pragmaticengineer.com/rss/', 'site_url' => 'https://blog.pragmaticengineer.com/', 'description' => 'How big tech and startups build software'],
            ['title' => 'Hacker News Best', 'url' => 'https://hnrss.org/best', 'site_url' => 'https://news.ycombinator.com/', 'description' => 'The highest-voted stories on Hacker News'],
        ],
        'AI & ML' => [
            ['title' => 'Simon Willison\'s Weblog', 'url' => 'https://simonwillison.net/atom/everything/', 'site_url' => 'https://simonwillison.net/', 'description' => 'Practical notes on AI tools and open source'],
            ['title' => 'Hugging Face Blog', 'url' => 'https://huggingface.co/blog/feed.xml', 'site_url' => 'https://huggingface.co/blog', 'description' => 'Open models, datasets and machine learning tools'],
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Suggested Feeds
    |--------------------------------------------------------------------------
    |
    | More feeds to choose from when someone signs up or looks for something
    | new. They are listed after the starter feeds of the same category, and
    | are only fetched once somebody follows them.
    |
    */

    'suggested' => [
        'Frontend' => [
            ['title' => 'React Blog', 'url' => 'https://react.dev/rss.xml', 'site_url' => 'https://react.dev/blog', 'description' => 'Official news about React releases'],
            ['title' => 'Chrome for Developers', 'url' => 'https://developer.chrome.com/static/blog/feed.xml', 'site_url' => 'https://developer.chrome.com/blog', 'description' => 'New browser features and developer tools'],
            ['title' => 'WebKit', 'url' => 'https://webkit.org/feed/', 'site_url' => 'https://webkit.org/blog/', 'description' => 'What is new in Safari and web standards'],
            ['title' => 'Ahmad Shadeed', 'url' => 'https://ishadeed.com/feed.xml', 'site_url' => 'https://ishadeed.com/', 'description' => 'Detailed, visual articles about CSS'],
            ['title' => 'Piccalilli', 'url' => 'https://piccalil.li/feed.xml', 'site_url' => 'https://piccalil.li/', 'description' => 'Practical frontend tutorials and courses'],
            ['title' => 'Adrian Roselli', 'url' => 'https://adrianroselli.com/feed', 'site_url' => 'https://adrianroselli.com/', 'description' => 'Accessibility, tested in real browsers'],
        ],
        'Design' => [
            ['title' => 'Codrops', 'url' => 'https://tympanus.net/codrops/feed/', 'site_url' => 'https://tympanus.net/codrops/', 'description' => 'Creative web design demos and tutorials'],
            ['title' => 'UX Planet', 'url' => 'https://uxplanet.org/feed', 'site_url' => 'https://uxplanet.org/', 'description' => 'Short reads about UX and interface design'],
        ],
        'Backend & DevOps' => [
            ['title' => 'Laravel News', 'url' => 'https://feed.laravel-news.com/', 'site_url' => 'https://laravel-news.com/', 'description' => 'Releases, packages and tutorials for Laravel'],
            ['title' => 'Stripe Blog', 'url' => 'https://stripe.com/blog/feed.rss', 'site_url' => 'https://stripe.com/blog', 'description' => 'Payments, engineering and business'],
            ['title' => 'Fly.io Blog', 'url' => 'https://fly.io/blog/feed.xml', 'site_url' => 'https://fly.io/blog/', 'description' => 'Candid posts about running apps close to users'],
            ['title' => 'Martin Fowler', 'url' => 'https://martinfowler.com/feed.atom', 'site_url' => 'https://martinfowler.com/', 'description' => 'Software design and architecture'],
            ['title' => 'Kubernetes Blog', 'url' => 'https://kubernetes.io/feed.xml', 'site_url' => 'https://kubernetes.io/blog/', 'description' => 'Releases and guides for Kubernetes'],
        ],
        'General Tech' => [
            ['title' => 'Ars Technica', 'url' => 'https://feeds.arstechnica.com/arstechnica/index', 'site_url' => 'https://arstechnica.com/', 'description' => 'Technology, science and policy news'],
            ['title' => 'The Verge', 'url' => 'https://www.theverge.com/rss/index.xml', 'site_url' => 'https://www.theverge.com/', 'description' => 'Consumer technology news and reviews'],
            ['title' => 'Lobsters', 'url' => 'https://lobste.rs/rss', 'site_url' => 'https://lobste.rs/', 'description' => 'Community links about computing'],
            ['title' => 'Stack Overflow Blog', 'url' => 'https://stackoverflow.blog/feed/', 'site_url' => 'https://stackoverflow.blog/', 'description' => 'Essays and interviews for developers'],
        ],
        'AI & ML' => [
            ['title' => 'OpenAI News', 'url' => 'https://openai.com/news/rss.xml', 'site_url' => 'https://openai.com/news/', 'description' => 'Product and research announcements'],
            ['title' => 'Google DeepMind', 'url' => 'https://deepmind.google/blog/rss.xml', 'site_url' => 'https://deepmind.google/blog/', 'description' => 'Research and model announcements'],
            ['title' => 'Berkeley AI Research', 'url' => 'https://bair.berkeley.edu/blog/feed.xml', 'site_url' => 'https://bair.berkeley.edu/blog/', 'description' => 'Research explained by its authors'],
            ['title' => 'Interconnects', 'url' => 'https://www.interconnects.ai/feed', 'site_url' => 'https://www.interconnects.ai/', 'description' => 'Analysis of open models and AI research'],
            ['title' => 'Lil’Log', 'url' => 'https://lilianweng.github.io/index.xml', 'site_url' => 'https://lilianweng.github.io/', 'description' => 'Long, thorough surveys of AI topics'],
        ],
    ],

];
