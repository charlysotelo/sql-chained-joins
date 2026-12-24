-- Same data and query as the page. Run with: sqlite3 -header -column :memory: < sql/timeline.sql
CREATE TABLE users (id INTEGER PRIMARY KEY, screen_name TEXT, profile_image TEXT);
CREATE TABLE posts (id INTEGER PRIMARY KEY, sender_id INTEGER, text TEXT, timestamp INTEGER);
CREATE TABLE follows (follower_id INTEGER, followee_id INTEGER);

INSERT INTO users VALUES (12,'jack','1234567.jpg'),(34,'maya','2345678.jpg'),(56,'omar','3456789.jpg'),(17055506,'you','4567890.jpg');
INSERT INTO posts VALUES (20,12,'just setting up my twttr',1142974214),(21,34,'hello from maya',1142974300),(22,12,'second post',1142974400),(23,56,'is anyone there?',1142974500);
INSERT INTO follows VALUES (17055506,12),(17055506,34),(34,12);

SELECT posts.*, users.* FROM posts
JOIN follows ON posts.sender_id = follows.followee_id
JOIN users ON posts.sender_id = users.id
WHERE follows.follower_id = 17055506 -- current_user
ORDER BY posts.timestamp DESC
LIMIT 1000;
