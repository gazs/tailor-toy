# Writing a diary entry

Create a folder here named for the date, e.g. `2026-12-19`. For multiple posts
on one day, use `2026-12-19-01`, `2026-12-19-02`, etc. Keep the folder name
stable because it determines the public URL. Add an `index.md` and put your
screenshots and photos beside it. A title is optional.

```md
# A change to the lapel

The difference is easiest to see from below.

![Lapel before and after pressing](lapel.png)

*The same jacket viewed from below.*
```

Use local PNG, JPEG, WebP or AVIF images. For filenames with spaces, use
`![Side view](<Side view.jpg>)`. VS Code's Markdown editor can paste a clipboard
image directly into the folder and insert the link.

Run `npm run dev` and open `/diary/`. Refresh after editing. Click a date for
the permanent link. Commit the entry folder including its images and push to
`main` to publish. Every non-empty dated entry is published, even future dates.

The site includes only optimised WebP copies of referenced images. **The Git
repository contains the originals**, so remove sensitive details and photo
location metadata before committing. Keep private drafts outside the repository.
