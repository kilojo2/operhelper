/* Вкладка «Решение проблем»: быстрые инструкции по частым ситуациям.
   Каждая ситуация — короткий мини-мануал + ссылки на полные статьи из ManualsData.
   source у блока: откуда взято (название мануала) или 'рекомендация', если в мануалах этого нет.
   Чтобы добавить ситуацию — добавьте объект в situations; slug в links должен существовать в ManualsData. */
(function attachTroubleshootData(root) {
  root.TroubleshootData = {
    situations: [
      {
        id: 'ban',
        title: 'Got banned',
        tone: 'danger',
        icon: 'ts-ban',
        lead: 'The model’s account was blocked, the newsletter was disabled, or you were kicked out of someone else’s room.',
        keywords: ['ban', 'banned', 'is banned', 'blocked', 'blocking', 'block', 'account blocked',
          'suspended', 'banned', 'violation', 'warning', 'moderator', 'kicked', 'kicked out'],
        blocks: [
          {
            title: 'What to do right now',
            kind: 'steps',
            source: 'recommendation',
            items: [
              'Write to your coach right away: the platform, the model’s nickname and what you see on the screen.',
              'Take a screenshot of the ban notification or the email from the site — it shows the reason and the duration.',
              'Don’t create a new account and don’t try to get around the ban — the block may become permanent.',
              'A letter to the site’s support — only if agreed with your coach.',
              'Find the reason in the list below so it doesn’t happen again.'
            ]
          },
          {
            title: 'What gets you banned',
            kind: 'list',
            source: 'Site rules',
            items: [
              'Childhood and childhood photos — a 30-day ban.',
              'Asking to send money to a card or another site — a permanent ban.',
              'Blood and periods, any bodily fluids except semen and lube.',
              'Alcohol, drugs, streaming while intoxicated.',
              'Violence, racism, incest, zoophilia, weapons, religion, uniform costumes.',
              'Nude photos in a Chaturbate newsletter — the newsletter gets blocked.'
            ]
          },
          {
            title: 'Banned in someone else’s room',
            kind: 'text',
            source: 'Raising the viewer count',
            text: 'This happens when we visit other models’ streams for viewers: many notice and ban. It’s no big deal — visit carefully, don’t stay long, and go to another room.'
          }
        ],
        links: [
          { slug: 'site-rules', why: 'full list of bans' },
          { slug: 'chaturbate-announcements', why: 'which photos are allowed in the newsletter' },
          { slug: 'online-boost', why: 'how to visit other streams' }
        ]
      },
      {
        id: 'online',
        title: 'Viewer count dropped',
        tone: 'warn',
        icon: 'ts-online',
        lead: 'There are few viewers, nobody comes into the room, or everyone leaves quickly.',
        keywords: ['viewers', 'viewer count dropped', 'few viewers', 'no viewers', 'viewers leave', 'nobody comes in',
          'empty room', 'empty', 'traffic', 'views', 'viewers', 'raise viewer count', 'newsletter', 'nobody watches'],
        blocks: [
          {
            title: 'First check the broadcast',
            kind: 'steps',
            source: 'Stripchat basics',
            items: [
              'The stream is online and the quality is “Excellent”. “Poor” means quiet sound and a blurry picture, “Bad” means no sound or a very low bitrate.',
              'If the quality is bad, fix the sound and picture first; raise the viewer count later.'
            ]
          },
          {
            title: 'Call your followers',
            kind: 'steps',
            source: 'Newsletter',
            items: [
              'Stripchat: the newspaper icon in the top right corner → the green pencil button → a newsletter to friends and fan club subscribers.',
              'Chaturbate: Announce you’re online → a photo without nudity → Send notifications. Best in the first 2–3 minutes of the stream.'
            ]
          },
          {
            title: '4 working methods',
            kind: 'steps',
            source: 'Raising the viewer count',
            items: [
              'Increase visual teasing: shoulders, top and panty straps. Tease, don’t undress right away.',
              'Change poses and angle: closer to the camera, lift the breasts with your hands, “I’m about to pull my top down”.',
              'Review the goals: from cheap to expensive. If nobody reacts to a goal, see which goals other models get completed quickly.',
              'Visit a stream with a lot of viewers — some viewers will come over to you. Carefully and briefly: models notice and ban.'
            ]
          },
          {
            title: 'Keep those who came in',
            kind: 'list',
            source: 'The first 20 seconds',
            items: [
              'The room has to “live”: light movements, changing poses, a short look into the camera.',
              'Hooks: “mmm, nice timing…”, “come closer for a sec”, playing with fabric and hair.',
              'Don’t invite to private right away (“let’s go pvt”) and don’t keep adjusting the camera.'
            ]
          }
        ],
        links: [
          { slug: 'online-boost', why: 'all 4 methods in detail' },
          { slug: 'first-20-seconds', why: 'how to keep a viewer' },
          { slug: 'stripchat-newsletter', why: 'newsletter on Stripchat' },
          { slug: 'chaturbate-announcements', why: 'newsletter on Chaturbate' },
          { slug: 'goals', why: 'which goals to set' }
        ]
      },
      {
        id: 'toy',
        title: 'The toy isn’t working',
        tone: 'cyan',
        icon: 'ts-toy',
        lead: 'Lovense / Lush doesn’t connect, doesn’t vibrate from tips, or isn’t visible on the site.',
        keywords: ['toy', 'toys', 'toy not working', 'lovense', 'lovense', 'lush', 'lush', 'vibration',
          'doesn’t vibrate', 'doesn’t react to tips', 'won’t connect', 'connected', 'qr', 'bluetooth', 'bluetooth',
          'extension', 'cam extension', 'control link', 'give control', 'toy control'],
        blocks: [
          {
            title: 'Quick check',
            kind: 'steps',
            source: 'Lovense manual',
            items: [
              'The toy is charged (at least 70–80%), turned on and blinking.',
              'In the Lovense account the toy status is Connected and it shows in “Toy Status”.',
              'Lovense is visible on the broadcast site (green indicator). Send a test tip at the minimum level.'
            ]
          },
          {
            title: 'Find your problem',
            kind: 'cases',
            source: 'Lovense manual',
            items: [
              { q: 'Won’t connect via QR code', a: ['Check that Bluetooth and Wi‑Fi are on on the model’s phone.', 'Generate the QR again: “other modes” → new code.'] },
              { q: 'Status doesn’t change to Connected', a: ['Have the model fully close and reopen Lovense Connect.', 'Check the toy’s charge.'] },
              { q: 'Tips come in, but the toy doesn’t vibrate', a: ['Check that the right site is selected in the “Cam site” section.', 'Tip levels must be set up for this specific platform.'] },
              { q: 'The Lovense Cam Extension isn’t visible in the browser', a: ['In ShineBrowser, turn on “Developer mode” and load the extension from the “Lovense” folder.'] },
              { q: 'The member got the control link, but it doesn’t work', a: ['The link is single-use and time-limited: create a new one and send it again.', 'Only in private messages, not in the public chat.'] }
            ]
          },
          {
            title: 'Didn’t help',
            kind: 'text',
            source: 'Lovense manual',
            text: 'Take screenshots of the Lovense account (toy status and the “Cam site” tab) and contact a senior operator or Lovense support.'
          }
        ],
        links: [
          { slug: 'lovense-guide', why: 'connection, tip levels and checklist' }
        ]
      },
      {
        id: 'member',
        title: 'Problems with a member',
        tone: 'accent',
        icon: 'ts-member',
        lead: 'Gets offended, demands things for free, accuses, stays silent or asks for something the model doesn’t do.',
        keywords: ['member', 'user', 'problems with a member', 'got offended', 'offense', 'grudges', 'jealous', 'jealousy', 'left',
          'leaving', 'freebie', 'for free', 'bonus', 'friends', 'freeloader', 'only for the tokens', 'accuses',
          'manipulation', 'take off your panties', 'asks to undress', 'no money', 'silent', 'quiet', 'objection', 'forbidden',
          'rude', 'insolent', 'insults', 'conflict'],
        blocks: [
          {
            title: 'Find the situation',
            kind: 'cases',
            source: 'Top 3 grudges, Handling objections, General communication rules',
            items: [
              {
                q: '“I see you’re busy, I’m leaving” — jealousy',
                note: 'Passive aggression, an attempt to get attention.',
                a: [
                  '“You don’t have to leave. But if you want to, it’s your choice. I’ll be ready to talk later, when you’ve dealt with your emotions.”',
                  '“If you’re missing something, say it directly, I don’t understand hints.”',
                  '“Drama and emotional swings are definitely not the way to my heart. You know what you really need to do so I can focus on you.”'
                ]
              },
              {
                q: '“Haven’t I earned a bonus? I thought we were friends” — a freebie',
                note: 'If you give in, he’ll lose respect.',
                a: [
                  '“Wow, I didn’t expect that from you. That’s a sad surprise, I imagined you differently.”',
                  '“Friends? You want to stay in the friend zone? 🫢”',
                  '“I’ll tell you a secret: girls get turned on when someone can move mountains for them. Hinting at freeloading is not sexy at all.”'
                ]
              },
              {
                q: '“You only talk to me for the tokens” — an accusation',
                note: 'Manipulation. Don’t defend yourself or make excuses.',
                a: [
                  '“Strange, I’ve never noticed that in you before. Hmm, that’s not like you.”',
                  '“I’d be happy to keep our warm relationship going, so I’ll pretend this conversation never happened.”'
                ]
              },
              {
                q: 'Asks for something the model doesn’t do (“take off your panties”)',
                note: 'Offer an alternative: change of lingerie, pull down the panty straps.',
                a: [
                  '“I’m on my period right now, I hope that’s not a problem.”',
                  '“I don’t do that on a first meeting, I need to trust the person.”',
                  'To a regular: “It’s forbidden in my country”.'
                ]
              },
              {
                q: '“No money”',
                a: ['Say you like him and you’ll give him a gift next time.']
              },
              {
                q: 'Silent in private — a “quiet” member',
                a: ['Offer your own scenario, take pauses, change the format.']
              },
              {
                q: 'Asks for forbidden things: childhood, violence, incest, racism',
                a: ['We refuse and don’t support the topic — this gets you banned. The full list is in “Site rules”.']
              }
            ]
          },
          {
            title: 'General rules',
            kind: 'list',
            source: 'General communication rules, Aftercare after the show',
            items: [
              'A member left — figure out why.',
              'Don’t have empty conversations and don’t be a bot: give detailed answers and ask a question back.',
              'Don’t say goodbye right after the show: ask whether he liked it — people often leave tips.'
            ]
          }
        ],
        links: [
          { slug: 'top-3-grievances', why: 'ready answers to grudges' },
          { slug: 'objections', why: 'handling objections' },
          { slug: 'communication-rules', why: 'general communication rules' },
          { slug: 'private-mistakes', why: 'mistakes in private' },
          { slug: 'site-rules', why: 'forbidden topics' }
        ]
      }
    ]
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
