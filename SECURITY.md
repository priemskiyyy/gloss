# Security

Report a vulnerability privately through [GitHub's private vulnerability reporting](https://github.com/priemskiyyy/gloss/security/advisories/new), not in a public issue. Include the version and the smallest example that shows the problem, with personal data removed.

What Gloss promises:

- **A value is a text and never code.** `<b>`, `{name}` or `$t(key)` that somebody typed is shown as they typed it. In React it goes through React, and never through `dangerouslySetInnerHTML`.
- **A translation cannot bring a tag of its own.** `<script>` in a catalog is shown as its words, and only a tag that you pass a function for becomes one. The attributes that somebody wrote into a tag are thrown away.
- **An error holds no value.** `GlossError` names the text, its language and what is wrong with it.

What it cannot promise: outside React `t` gives you a string. Whoever puts it into HTML has to escape it, as with any other string.
