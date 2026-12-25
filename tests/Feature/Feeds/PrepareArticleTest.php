<?php

use App\Actions\Feeds\PrepareArticle;
use App\Models\FeedItem;

/**
 * Get the safe HTML for the content of an item.
 */
function prepareArticle(?string $content, string $title = 'Title'): ?string
{
    return app(PrepareArticle::class)->handle(
        FeedItem::factory()->make(['title' => $title, 'url' => 'https://example.com/blog/post', 'content' => $content]),
    );
}

test('scripts and other active content are removed', function (string $html) {
    expect((string) prepareArticle("<p>Safe</p>{$html}"))
        ->toContain('<p>Safe</p>')
        ->not->toMatch('/alert|javascript|<script|<style|<svg|<form|<input|<iframe|<object|\son\w+=|style=/i');
})->with([
    'script' => '<script>alert(1)</script>',
    'event handler' => '<img src="x.png" onerror="alert(1)">',
    'javascript link' => '<a href="javascript:alert(1)">x</a>',
    'obfuscated javascript link' => '<a href=" java&#x0A;script:alert(1)">x</a>',
    'data link' => '<a href="data:text/html,<script>alert(1)</script>">x</a>',
    'svg' => '<svg onload="alert(1)"><script>alert(1)</script></svg>',
    'math' => '<math><mi xlink:href="javascript:alert(1)">x</mi></math>',
    'noscript breakout' => '<noscript><p title="</noscript><img src=x onerror=alert(1)>"></noscript>',
    'inline style' => '<p style="position:fixed;inset:0">x</p>',
    'form' => '<form action="https://evil.test"><input name="password"></form>',
    'frame with a script' => '<iframe src="javascript:alert(1)"></iframe>',
    'object' => '<object data="x.swf"></object>',
]);

test('classes and ids from the feed are removed', function () {
    expect(prepareArticle('<p class="fixed inset-0" id="app">Text</p>'))->toBe('<p>Text</p>');
});

test('the structure of an article is kept', function () {
    $html = '<h2>Part</h2><p>Some <strong>bold</strong> and <em>soft</em> text</p><ul><li>One</li></ul><blockquote><p>Quote</p></blockquote>';

    expect(prepareArticle($html))->toBe($html);
});

test('text is kept as it is', function () {
    expect(prepareArticle('<p>Café “quoted” — 日本</p>'))->toBe('<p>Café “quoted” — 日本</p>');
});

test('headings start below the title without gaps', function (string $html, string $expected) {
    expect(prepareArticle($html))->toBe($expected);
})->with([
    'h1 becomes h2' => ['<h1>A</h1><h2>B</h2>', '<h2>A</h2><h3>B</h3>'],
    'gap is closed' => ['<h2>A</h2><h5>B</h5>', '<h2>A</h2><h3>B</h3>'],
    'starts too low' => ['<h4>A</h4><p>x</p>', '<h2>A</h2><p>x</p>'],
    'repeated title' => ['<h1>Title</h1><h2>A</h2>', '<h2>A</h2>'],
]);

test('text between blocks becomes a paragraph', function (string $html, string $expected) {
    expect(prepareArticle($html))->toBe($expected);
})->with([
    'between paragraphs' => ['<p>A</p>Loose <em>text</em><p>B</p>', '<p>A</p><p>Loose <em>text</em></p><p>B</p>'],
    'inside a section' => ['<section>Loose<p>B</p></section>', '<div><p>Loose</p><p>B</p></div>'],
    'only whitespace' => ["<p>A</p>\n<p>B</p>", "<p>A</p>\n<p>B</p>"],
    'only text' => ['Just text', 'Just text'],
]);

test('links are completed and open in a new tab', function () {
    expect(prepareArticle('<p><a href="/about">About</a> <a href="#note">Note</a></p>'))
        ->toContain('href="https://example.com/about" target="_blank" rel="noopener noreferrer nofollow"')
        ->toContain('href="https://example.com/blog/post#note"');
});

test('images are completed and marked as decorative without a description', function () {
    expect(prepareArticle('<img src="a.png"><img src="b.png" alt="A chart">'))
        ->toContain('src="https://example.com/blog/a.png" alt loading="lazy"')
        ->toContain('alt="A chart"');
});

test('images that load while scrolling use their real address', function () {
    expect(prepareArticle('<img src="data:image/gif;base64,R0lGOD" data-src="/real.png" alt="Real">'))
        ->toContain('src="https://example.com/real.png"')
        ->not->toContain('data:');
});

test('a link around an image without a description is removed', function () {
    expect(prepareArticle('<a href="/full.png"><img src="/a.png"></a>'))->not->toContain('<a');
    expect(prepareArticle('<a href="/full.png"><img src="/a.png" alt="A chart"></a>'))->toContain('<a');
});

test('tracking images are removed', function (string $image) {
    expect(prepareArticle("<p>Text</p>{$image}"))->toBe('<p>Text</p>');
})->with([
    'one pixel' => '<img src="https://example.com/t.gif" width="1" height="1">',
    'known tracker' => '<img src="https://pixel.wp.com/b.gif?x=1">',
]);

test('clutter is removed', function (string $clutter) {
    expect(prepareArticle('<p>'.str_repeat('Article text. ', 20)."</p>{$clutter}"))->not->toContain('Clutter');
})->with([
    'navigation' => '<nav><a href="/">Clutter</a></nav>',
    'share buttons' => '<div class="sharedaddy sd-block">Clutter</div>',
    'advertisement' => '<aside class="c-ad">Clutter</aside>',
    'newsletter form' => '<div class="newsletter-signup">Clutter</div>',
    'WordPress footer' => '<p>The post <a href="/">Clutter</a> appeared first on <a href="/">Example</a>.</p>',
]);

test('an article is kept when its wrapper looks like clutter', function () {
    expect(prepareArticle('<div class="social"><p>The whole article</p></div>'))->toContain('The whole article');
});

test('embedded videos become links', function (string $embed) {
    expect(html_entity_decode((string) prepareArticle($embed)))
        ->toContain('href="https://www.youtube.com/watch?v=abc_123"')
        ->toContain('Open embedded content on youtube.com: Demo');
})->with([
    'frame' => '<iframe src="//www.youtube.com/embed/abc_123?rel=0" title="Demo"></iframe>',
    'lite-youtube' => '<lite-youtube videoid="abc_123" title="Demo"></lite-youtube>',
]);

test('videos do not play by themselves', function () {
    expect(prepareArticle('<video autoplay loop src="/v.mp4"></video>'))
        ->toContain('controls')
        ->toContain('preload="none"')
        ->not->toContain('autoplay');
});

test('code and tables can be scrolled with the keyboard', function () {
    expect(prepareArticle('<pre><code>&lt;table&gt;</code></pre><table><tr><td>1</td></tr></table>'))
        ->toContain('<pre tabindex="0" role="group" aria-label="Code"><code>&lt;table&gt;</code></pre>')
        ->toContain('<div class="article-table" tabindex="0" role="group" aria-label="Table"><table>');
});

test('there is no article without readable content', function (?string $content) {
    expect(prepareArticle($content))->toBeNull();
})->with(['nothing' => null, 'only a script' => '<script>alert(1)</script>']);
