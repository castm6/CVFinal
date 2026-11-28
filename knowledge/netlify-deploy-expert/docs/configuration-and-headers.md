# netlify.toml and headers

Source: <https://docs.netlify.com/build/configure-builds/file-based-configuration.md>
Source: <https://docs.netlify.com/manage/routing/headers/>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- `[build] publish` sets the published folder; settings in `netlify.toml` override the same UI settings.
- Add `[[headers]]` with `for` and `[headers.values]`, or use `_headers` in the publish folder.
- Header rules are global across deploy contexts.
- They apply to files Netlify serves itself. Some headers, such as `Content-Encoding`, are controlled by Netlify.
