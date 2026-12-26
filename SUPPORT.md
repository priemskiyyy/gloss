# Getting help

[Troubleshooting](docs/troubleshooting.md) has what goes wrong most often. [What was checked](docs/verification.md) says what nobody has seen on a real device yet.

A bug belongs in an [issue](https://github.com/priemskiyyy/gloss/issues), with:

- The text in your code, its translation, and what was shown.
- What `onError` says: `code`, `language` and `text`. It holds no values.
- The adapter, and the versions of Gloss, of Lingui or i18next, and of React Native, Node or the browser.
- The phone and its version, and whether it was a real one.

Does Lingui or i18next say the same without Gloss? Then the bug is probably there. Say so, and we can still work around it.

A vulnerability does not belong in an issue. [SECURITY.md](SECURITY.md) says where it goes.
