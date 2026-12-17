/* ============================================================
   REN'S BLOG POSTS. This is the only file you edit to post.

   TO ADD A POST: copy the template below, paste it right under
   "window.BLOG_POSTS = [", fill it in, and save.

  {
    slug:  'my-first-horror-game',        // goes in the link: lowercase, dashes, no spaces, never reuse one
    title: 'Post title here',
    date:  '2026-12-31',                  // year-month-day
    game:  'Minecraft',                   // the little tag on the card
    blurb: 'One sentence for the card.',
    video: '',                            // optional: YouTube video ID (the part after watch?v=)
    image: '',                            // optional: picture file you uploaded, like 'siege.jpg' (1200px wide or more)
    updated: '',                          // optional: date you last improved it, same format
    draft: false,                         // true hides it from the site until it's ready
    body: `
First paragraph. Leave a blank line between paragraphs.

## A heading

- a bullet
- another bullet

**bold words** and [a link](https://www.twitch.tv/inovren)

![what the picture shows](picture.jpg)
`
  },

   WHAT MAKES A POST WORK (from the research)
   - Write what only you can: what happened to you, what you tried, what went wrong.
   - One game or one question per post, and put the game's name in the title.
   - 2 or 3 of your own screenshots.
   - Answer the question first, then tell the story.
   - Improving an old post counts. Fix it up and set "updated".
   - Share the link where that game's players already hang out.

   Rules: keep the comma after the last }, use \' for an apostrophe in title or
   blurb, and don't type a backtick (the ` key) inside the body.
   ============================================================ */
window.BLOG_POSTS = [

  {
    slug:  'i-have-a-blog-now',
    title: 'I have a blog now',
    date:  '2026-12-16',
    game:  'News',
    blurb: 'The videos are the loud version. This is the written one.',
    video: '',
    image: '',
    body: `
Hi, I'm Ren. The videos are the loud version of this channel. This is the written one, for everything that doesn't survive the edit.

## What goes here

- Games I'm playing, and whether you should bother
- The story behind a video, including the parts I cut
- Achievement hunting, also known as suffering with a checklist
- Horror games I regret starting

## How often?

Same deal as my streams: no set schedule. Family comes first, and posts show up when I get some free time.

## Want me to play something?

[Email me](mailto:inovrenyt@gmail.com) a game. Bonus points if you mention the fish.
`
  },

  {
    slug:  'start-with-these-videos',
    title: 'New here? Start with these videos',
    date:  '2026-12-16',
    game:  'Videos',
    blurb: 'Four videos, one fish, zero good decisions.',
    video: 'E4xs2CHahEE',
    image: '',
    body: `
If you just found me, here's where to start.

## How to Fish

[Don't Kiss the Travis Scott Fish](https://www.youtube.com/watch?v=E4xs2CHahEE). It's the one at the top of this post. The title is also the advice.

## ScribbleIt

[Every Drawing Is a Canoe](https://www.youtube.com/watch?v=hrGI67-G-xI). Almost 15 minutes of it.

## Garry's Mod

[Gmod Prop Hunt in Minecraft Was a Mistake](https://www.youtube.com/watch?v=dbLf15sgXRA). The shortest one here, at 8:39.

## Black Ops 3 Zombies

[Killing HOMERS + Two Times!](https://www.youtube.com/watch?v=ZAvsKR5jQDM) Custom zombies, an Easter egg, and a death machine gun.

Want to catch the next one live? [Follow on Twitch](https://www.twitch.tv/inovren) and turn on notifications.
`
  },

  // DRAFT: hidden until you answer these in your own words and change draft to false.
  {
    slug:  'bo3-custom-zombies-homers',
    title: 'Black Ops 3 custom zombies: killing Homers for an Easter egg',
    date:  '2026-12-16',
    game:  'Black Ops 3 Zombies',
    blurb: 'TODO: one sentence on how it went.',
    video: 'ZAvsKR5jQDM',
    image: '',
    draft: true,
    body: `
TODO: What's the map called, who made it, and is it worth playing? Say so in the first two sentences.

## How to play it

TODO: Where did you get the map, and how do you install it?

## The Easter egg

TODO: The steps that worked for you, in order. Say where you got stuck.

## Is it worth it?

TODO: Who would love it, who should skip it, and your best moment.
`
  },

];
