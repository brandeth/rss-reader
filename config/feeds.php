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
    | The number of minutes to wait before a healthy feed is fetched again. A
    | website can ask for a longer wait through its caching headers.
    |
    */

    'refresh_interval' => (int) env('FEEDS_REFRESH_INTERVAL', 30),

    /*
    |--------------------------------------------------------------------------
    | Starter Feeds
    |--------------------------------------------------------------------------
    |
    | The curated feeds that give a new account something to read, grouped by
    | the category they are placed in.
    |
    */

    'starter' => [
        'Frontend' => [
            ['title' => 'CSS-Tricks', 'url' => 'https://css-tricks.com/feed/', 'site_url' => 'https://css-tricks.com/'],
            ['title' => 'Smashing Magazine', 'url' => 'https://www.smashingmagazine.com/feed/', 'site_url' => 'https://www.smashingmagazine.com/'],
            ['title' => 'Josh W. Comeau', 'url' => 'https://www.joshwcomeau.com/rss.xml', 'site_url' => 'https://www.joshwcomeau.com/'],
            ['title' => 'Kent C. Dodds', 'url' => 'https://kentcdodds.com/blog/rss.xml', 'site_url' => 'https://kentcdodds.com/'],
            ['title' => 'web.dev', 'url' => 'https://web.dev/static/blog/feed.xml', 'site_url' => 'https://web.dev/'],
            ['title' => 'MDN Blog', 'url' => 'https://developer.mozilla.org/en-US/blog/rss.xml', 'site_url' => 'https://developer.mozilla.org/en-US/blog/'],
        ],
        'Design' => [
            ['title' => 'Sidebar.io', 'url' => 'https://sidebar.io/feed.xml', 'site_url' => 'https://sidebar.io/'],
            ['title' => 'Nielsen Norman Group', 'url' => 'https://www.nngroup.com/feed/rss/', 'site_url' => 'https://www.nngroup.com/'],
            ['title' => 'Figma Blog', 'url' => 'https://www.figma.com/blog/feed/atom.xml', 'site_url' => 'https://www.figma.com/blog/'],
            ['title' => 'A List Apart', 'url' => 'https://alistapart.com/main/feed/', 'site_url' => 'https://alistapart.com/'],
            ['title' => 'UX Collective', 'url' => 'https://uxdesign.cc/feed', 'site_url' => 'https://uxdesign.cc/'],
        ],
        'Backend & DevOps' => [
            ['title' => 'Cloudflare Blog', 'url' => 'https://blog.cloudflare.com/rss/', 'site_url' => 'https://blog.cloudflare.com/'],
            ['title' => 'Vercel Blog', 'url' => 'https://vercel.com/atom', 'site_url' => 'https://vercel.com/blog'],
            ['title' => 'The GitHub Blog', 'url' => 'https://blog.github.com/feed/', 'site_url' => 'https://blog.github.com/'],
            ['title' => 'Netlify Blog', 'url' => 'https://www.netlify.com/feed.xml', 'site_url' => 'https://www.netlify.com/blog/'],
        ],
        'General Tech' => [
            ['title' => 'The Pragmatic Engineer', 'url' => 'https://blog.pragmaticengineer.com/rss/', 'site_url' => 'https://blog.pragmaticengineer.com/'],
            ['title' => 'Hacker News Best', 'url' => 'https://hnrss.org/best', 'site_url' => 'https://news.ycombinator.com/'],
        ],
        'AI & ML' => [
            ['title' => 'Simon Willison\'s Weblog', 'url' => 'https://simonwillison.net/atom/everything/', 'site_url' => 'https://simonwillison.net/'],
            ['title' => 'Hugging Face Blog', 'url' => 'https://huggingface.co/blog/feed.xml', 'site_url' => 'https://huggingface.co/blog'],
        ],
    ],

];
