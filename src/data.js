// Rows marked "book" come from Figure 2-1 of Designing Data-Intensive Applications.
// The others are made up so that rows can be copied, dropped and sorted.
(function (root) {
  const data = {
    users: [
      { id: 12, screen_name: 'jack', profile_image: '1234567.jpg' }, // book
      { id: 34, screen_name: 'maya', profile_image: '2345678.jpg' },
      { id: 56, screen_name: 'omar', profile_image: '3456789.jpg' },
      { id: 17055506, screen_name: 'you', profile_image: '4567890.jpg' }, // id from book
    ],
    posts: [
      { id: 20, sender_id: 12, text: 'just setting up my twttr', timestamp: 1142974214 }, // book
      { id: 21, sender_id: 34, text: 'hello from maya', timestamp: 1142974300 },
      { id: 22, sender_id: 12, text: 'second post', timestamp: 1142974400 },
      { id: 23, sender_id: 56, text: 'is anyone there?', timestamp: 1142974500 },
    ],
    follows: [
      { follower_id: 17055506, followee_id: 12 }, // book
      { follower_id: 17055506, followee_id: 34 },
      { follower_id: 34, followee_id: 12 },
    ],
  };
  if (typeof module !== 'undefined') module.exports = data;
  else root.JoinData = data;
})(globalThis);
