# Update Workflow

## Site design changes

Edit files in:

```text
public/index.html
public/styles.css
public/app.js
```

Commit changes to GitHub. Netlify redeploys automatically.

## Report type or daily activity changes

Edit:

```text
google-apps-script/Code.gs
```

Then copy the updated `Code.gs` into the bound Google Sheet Apps Script project and run:

```text
setup
```

## File upload changes

Upload behavior is controlled by:

```text
public/app.js
netlify/functions/submit-report.mjs
netlify/functions/upload-chunk.mjs
netlify/functions/download-attachment.mjs
```

Current upload limits:

```text
Max file size: 50 MB per file
Large files: uploaded in chunks through Netlify Functions
Storage: Netlify Blobs
```

## Environment variables

Keep these in Netlify only:

```text
GAS_BACKEND_URL
GAS_API_TOKEN
# Older aliases still accepted:
# APPS_SCRIPT_URL
# APPS_SCRIPT_TOKEN
```
