# Dental Case Tracker

A responsive dashboard for tracking dental lab cases, built with HTML, CSS and plain JavaScript. All names and cases are made-up sample data.

## Features

- Add, edit and delete cases
- Search, filter by status and sort
- Overdue cases are highlighted
- Form validation with clear error messages
- Table turns into cards on phones

## Run it

**Demo mode:** open `index.html`. Data is saved in the browser.

**With a REST API** (needs Node.js):

```
npx json-server@0.17.4 --watch db.json --static .
```

Then open http://localhost:3000. The app now uses GET, POST, PATCH and DELETE on `/cases`.

## Structure

- `index.html`: page structure
- `css/style.css`: styles and responsive layout
- `js/api.js`: REST calls, with a localStorage fallback
- `js/app.js`: rendering, filters, form and validation

## Note

Built with the help of an AI assistant (Claude).
