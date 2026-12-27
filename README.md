# Chained joins, step by step

A small web page that runs a SQL query with two chained inner joins one row at a time. The query is the home timeline example from chapter 2 of *Designing Data-Intensive Applications*.

```sql
SELECT posts.*, users.* FROM posts
JOIN follows ON posts.sender_id = follows.followee_id
JOIN users ON posts.sender_id = users.id
WHERE follows.follower_id = current_user
ORDER BY posts.timestamp DESC
LIMIT 1000
```

## Run it

Open `index.html` in a browser. There is nothing to install or build.

- **Next / Back** or the arrow keys move one step. **Play** runs through them.
- Select a line of the query to jump to it.
- **current_user** changes whose timeline is built.
- Each step is animated: matched rows light up, values fly into the new running result, dropped rows are struck through, the follows columns fold away and rows slide into sorted order. With *reduce motion* turned on in the system settings, the page skips straight to each state.
- The sun and moon button switches between light and dark. The choice is shared with the home page.
- **Order** switches between the order the query is written in and *Filter first*, which starts from the current user's follows. The result is the same, with fewer rows along the way.

## What to look for

| Step | Rows | What happens |
| --- | --- | --- |
| `FROM posts` | 4 | Every post |
| `JOIN follows` | 5 | Jack's two posts are copied, because he has two followers. Omar's is dropped, because he has none. |
| `JOIN users` | 5 | Each post has one sender, so rows only get wider |
| `WHERE` | 3 | Only the current user's follows stay |

The page follows the logical order of the query. A real database picks its own order and usually uses indexes.

## Files

- `src/data.js`: the three tables
- `src/engine.js`: runs the query and records each step
- `src/app.js`: draws the steps
- `src/motion.js`: animates the change each step makes
- `src/theme.js`: the light and dark theme toggle
- `styles.css`: the look, which matches [charlysotelo.github.io](https://charlysotelo.github.io/) (same fonts, colors and light and dark themes)
- `sql/timeline.sql`: the same data and query for SQLite

Run the tests with `npm test` (Node 22).

## Publish with GitHub Pages

In the repository, go to Settings → Pages and deploy from the `main` branch, root folder.
