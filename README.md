# NitroUI Directory

Browse open-source NitroUI packages and compare repository and npm stats.

## Development

Requires [Bun](https://bun.sh/).

```sh
bun i
bun dev
```

Run `bun lint` before submitting your changes.

## Contributing

Add or update a package in `nitroui-libraries.json5` with its GitHub URL and supported platforms. Run `bun data:update` to refresh `public/data.json`, use `bun data:validate` to validates entries against `nitroui-libraries.schema.json`.

> [!tip]
> You can set `GITHUB_TOKEN` environmental variable in `.env` to get higher GitHub API rate limits. See [https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) for more information.
