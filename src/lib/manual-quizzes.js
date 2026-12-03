/* Тесты к мануалам. Хранятся отдельно от manuals-data.js,
   чтобы tools/sync-manuals.cjs не перезаписывал их при синхронизации.
   Ключ — slug статьи из ManualsData. */
(function attachManualQuizzes(root) {
  root.ManualQuizzes = {
  "chaturbate-guide": {
    "title": "Final test on Chaturbate",
    "questions": [
      {
        "text": "Which browser do we use for streaming on Chaturbate and why?",
        "answers": [
          "ShineBrowser — regular browsers can block pop-ups and interfere with loading the panel",
          "Mozilla Firefox — it works best together with OBS",
          "Any browser in incognito mode so that no data is saved",
          "Google Chrome — it loads the control panel the fastest"
        ],
        "correctIndex": 0,
        "explanation": "For stable work we use only ShineBrowser: on its home page we choose the Chaturbate platform."
      },
      {
        "text": "Where is the Broadcast button that opens the broadcast control panel?",
        "answers": [
          "At the bottom of the control panel, in the Settings & Privacy block",
          "In the top right corner of the site",
          "On the ShineBrowser home page",
          "In the left menu next to the viewer list"
        ],
        "correctIndex": 1,
        "explanation": "After going to Chaturbate, look for the Broadcast button in the top right corner."
      },
      {
        "text": "Which panel element gives the RTMP address and stream key for OBS?",
        "answers": [
          "Share",
          "Content Stats",
          "Broadcast yourself",
          "Memberships"
        ],
        "correctIndex": 2,
        "explanation": "Broadcast yourself — getting the RTMP address and key for OBS."
      },
      {
        "text": "Where in the control panel do you see private messages from viewers?",
        "answers": [
          "Memberships",
          "Games",
          "Bio",
          "PM"
        ],
        "correctIndex": 3,
        "explanation": "PM — private messages from viewers."
      },
      {
        "text": "The stream has just started. When is the best time to send a notification to followers?",
        "answers": [
          "Before starting OBS, so followers arrive in advance",
          "Closer to the end of the stream, before the ticket show",
          "In the first 2–3 minutes after the stream starts",
          "After 15–20 minutes, when the room has gathered viewers"
        ],
        "correctIndex": 2,
        "explanation": "The sooner followers get the notification, the faster they come in and start tipping."
      },
      {
        "text": "Which photo IS allowed in a Chaturbate announcement?",
        "answers": [
          "A nude photo with the model’s face blurred",
          "A fully nude photo, if it is high quality",
          "Any explicit photo — only followers see the announcement",
          "A photo where the breasts are covered by a hand"
        ],
        "correctIndex": 3,
        "explanation": "Only photos without exposed genitals are allowed. A fully nude body is not."
      },
      {
        "text": "What happens if you break the photo rules in an announcement?",
        "answers": [
          "Only a warning from a moderator",
          "The announcements get blocked",
          "A fine in tokens from the model’s balance",
          "Nothing — the photo just won’t be sent"
        ],
        "correctIndex": 1,
        "explanation": "Announcements get blocked for photos with nudity."
      },
      {
        "text": "Which button do you press after uploading a photo so the announcement goes out to followers?",
        "answers": [
          "Send notifications",
          "Share",
          "Broadcast",
          "Save photo"
        ],
        "correctIndex": 0,
        "explanation": "Order: Announce you’re online → upload a photo → Send notifications."
      },
      {
        "text": "How do you open Token Stats?",
        "answers": [
          "Open Settings & Privacy and choose the Tokens tab",
          "Type the *stats command in chat",
          "Click the viewer counter and choose Statistics",
          "Click the coin icon with the balance in the top right corner of the panel, then Token Stats"
        ],
        "correctIndex": 3,
        "explanation": "The coin icon with a number is the token balance; Token Stats opens from it."
      },
      {
        "text": "Which Token Stats block shows which viewers spent the most?",
        "answers": [
          "Total token balance",
          "Recent tips",
          "Top tippers",
          "Tip history"
        ],
        "correctIndex": 2,
        "explanation": "Top tippers are the users who spent the most tokens."
      },
      {
        "text": "You installed Dream Goals. What do we do with the default goals?",
        "answers": [
          "Only change the prices, leave the names",
          "Delete them all with the cross and add our own, tailored to the specific model",
          "Keep them — the platform has already set them up",
          "Hide them from viewers and add our own below"
        ],
        "correctIndex": 1,
        "explanation": "Default goals are ineffective — we write personalized ones."
      },
      {
        "text": "Which fields are filled in the The Menu app for each paid action?",
        "answers": [
          "Menu Item and Item Price",
          "Action and Description",
          "Spy-Price and Menu Item",
          "Goal Name and Goal Tokens"
        ],
        "correctIndex": 0,
        "explanation": "Menu Item is the name of the action, Item Price is the price in tokens."
      },
      {
        "text": "What spy price do we set in Baboon’s Hidden Show (the Spy-Price field)?",
        "answers": [
          "Set 0 to attract viewers",
          "Set 30 tokens — like a premium private",
          "Change it from 50 to 12 tokens per minute",
          "Keep the default 50 tokens"
        ],
        "correctIndex": 2,
        "explanation": "In the app’s Settings change Spy-Price (Tokens/Min) from 50 to 12."
      },
      {
        "text": "Which chat commands start and stop spying?",
        "answers": [
          "*start and *stop",
          "/start and /stop",
          "*spy and *end",
          "!spy and !end"
        ],
        "correctIndex": 0,
        "explanation": "Baboon’s Hidden Show commands: *start — begin, *stop — stop."
      },
      {
        "text": "The model is afraid that acquaintances from her country will recognize her. What do you set up?",
        "answers": [
          "Disable private shows in Private Show Settings",
          "Geo-blocking: Block Access to Users in These Countries/Regions",
          "Turn off notifications to followers",
          "Raise the Fan Club price"
        ],
        "correctIndex": 1,
        "explanation": "Geo-blocking hides the stream from viewers in the selected countries."
      },
      {
        "text": "What is the Fan Club on Chaturbate?",
        "answers": [
          "A free list of the model’s friends",
          "A one-time payment for private access",
          "A chat only for viewers with tokens",
          "A paid monthly subscription with access to exclusive content"
        ],
        "correctIndex": 3,
        "explanation": "The subscription cost in tokens is set in the Fan Club Cost field."
      },
      {
        "text": "What per-minute prices are recommended for private?",
        "answers": [
          "Regular and premium — 50 tokens each",
          "Regular — 6–8 tokens, premium — 12–15 tokens",
          "Regular — 12–18 tokens, premium — 24–30 tokens",
          "Regular — 24–30 tokens, premium — 50–60 tokens"
        ],
        "correctIndex": 2,
        "explanation": "A price that is too high scares people off, one that is too low cuts income."
      },
      {
        "text": "Why turn on Spy on Private Show?",
        "answers": [
          "So viewers can watch the private for free and then go to their own",
          "So a moderator can check the private",
          "So the private is recorded in Content Stats",
          "It is extra passive income: others watch the private for a smaller fee"
        ],
        "correctIndex": 3,
        "explanation": "The spy price is set lower than the private price."
      }
    ]
  },
  "stripchat-guide": {
    "title": "Final test on Stripchat",
    "questions": [
      {
        "text": "When do we turn on Spy Mode?",
        "answers": [
          "When there are fewer than 10 viewers in the room",
          "When a private is running on one of the platforms",
          "Only during a ticket show",
          "At the very start of every stream"
        ],
        "correctIndex": 1,
        "explanation": "So that regular users don’t watch the nude model for free."
      },
      {
        "text": "How do you turn on spying?",
        "answers": [
          "Under the “Back to broadcasting via browser” button → “Spy mode” → price → “Enable spying”",
          "The “My data” section → “Show price” → “Spy”",
          "Extensions → Wheel of Fortune → Spy",
          "Type *start in chat"
        ],
        "correctIndex": 0,
        "explanation": "The *start command is for Chaturbate, not Stripchat."
      },
      {
        "text": "Which viewers do we write to?",
        "answers": [
          "Everyone in a row, starting with the grey ones",
          "Only those who wrote in chat first",
          "Only colored users; we don’t write to grey ones",
          "Only grey ones — there are the most of them"
        ],
        "correctIndex": 2,
        "explanation": "We don’t write to regular grey users — only red, gold, purple, silver and bronze."
      },
      {
        "text": "Which order of viewer types by spending power is correct (from richest to weakest)?",
        "answers": [
          "Purple → red → gold → bronze → silver",
          "Bronze → silver → gold → purple → red",
          "Gold → red → silver → purple → bronze",
          "Red → gold → purple → silver → bronze"
        ],
        "correctIndex": 3,
        "explanation": "Red is the richest, bronze is the weakest."
      },
      {
        "text": "Where do you see the viewer list and information about viewers?",
        "answers": [
          "In the “Feed” section",
          "In the notification window",
          "In the bottom right corner, where private notifications appear",
          "The “Users” panel on the left side of the site"
        ],
        "correctIndex": 3,
        "explanation": "Clicking a user shows detailed information."
      },
      {
        "text": "Stream quality shows “Poor”. What does that mean?",
        "answers": [
          "The stream is offline",
          "The sound is quiet, the picture is blurry",
          "No sound at all",
          "Everything is perfect"
        ],
        "correctIndex": 1,
        "explanation": "“Bad” means no sound or a very low bitrate."
      },
      {
        "text": "How do we set up a ticket show?",
        "answers": [
          "15 minutes to buy a ticket, price from 44 tokens",
          "No time limit, price 16 tokens",
          "60 minutes, price from 5 tokens",
          "2 minutes, price 12 tokens"
        ],
        "correctIndex": 0,
        "explanation": "A ticket show is a way to earn extra at the end of the stream."
      },
      {
        "text": "Which ticket show title is correct by our rules?",
        "answers": [
          "Neutral, for example “Show #3”",
          "Only in English and without a description",
          "As intriguing and arousing as possible",
          "The title doesn’t matter, the price does"
        ],
        "correctIndex": 2,
        "explanation": "The title sells the show."
      },
      {
        "text": "What do we do right after the stream starts to raise the viewer count?",
        "answers": [
          "Turn on spying",
          "Send a notification to followers via the newspaper icon",
          "Publish a post in the feed",
          "Start a ticket show"
        ],
        "correctIndex": 1,
        "explanation": "A feed post goes out 15–40 minutes BEFORE the stream, the notification after the start."
      },
      {
        "text": "Paid newsletter without a ready album: price per one nude photo?",
        "answers": [
          "1 token",
          "24 tokens",
          "44 tokens",
          "12–15 tokens"
        ],
        "correctIndex": 3,
        "explanation": "With an album, the price equals the album price."
      },
      {
        "text": "Regular private: who starts it?",
        "answers": [
          "It starts automatically when a goal is reached",
          "We do, with the “Start private” button",
          "The user sends it to us; the notification appears in the bottom right corner",
          "A Stripchat moderator"
        ],
        "correctIndex": 2,
        "explanation": "We cannot start a regular private ourselves."
      },
      {
        "text": "Minimum private prices in “My data”?",
        "answers": [
          "Regular — 16/18 tokens from 2 min, exclusive — 24 tokens from 3 min",
          "Regular — 24 tokens, exclusive — 16 tokens",
          "Both — 18 tokens from 1 minute",
          "Regular — 12 tokens, exclusive — 44 tokens"
        ],
        "correctIndex": 0,
        "explanation": "Exclusive is the most expensive, with C2C."
      },
      {
        "text": "In which item of “Show details” do we write masturbation?",
        "answers": [
          "In “In private shows I also do”",
          "Only in “Exclusive private”",
          "In today’s show topic",
          "In “In public shows I do”"
        ],
        "correctIndex": 1,
        "explanation": "In a regular private — nude without masturbation, in public — no nude."
      },
      {
        "text": "Which goal do we set at the start of a stream on Stripchat?",
        "answers": [
          "A 44-token goal, like a ticket show",
          "Goals are set only at the end of the stream",
          "The cheapest one, 10–15 tokens, then raise it",
          "The most expensive one — 300+ tokens"
        ],
        "correctIndex": 2,
        "explanation": "The more goals completed, the higher the Stripscore."
      },
      {
        "text": "Why must the tip menu be agreed with the model before the stream?",
        "answers": [
          "Otherwise the menu won’t show up in chat",
          "The platform requires the model’s signature under the menu",
          "So the model learns the prices by heart",
          "The model must perform everything on the menu, otherwise — a warning, a token refund and a reputation penalty"
        ],
        "correctIndex": 3,
        "explanation": "Refusing an action from the menu is penalized by the platform."
      },
      {
        "text": "When do we publish a post in the feed?",
        "answers": [
          "15–40 minutes before the stream starts",
          "An hour after the stream",
          "During a private",
          "Only on weekends"
        ],
        "correctIndex": 0,
        "explanation": "A post creates intrigue and warms up the audience."
      },
      {
        "text": "Which of these is a paid viewer vote on the model’s next action?",
        "answers": [
          "Battleship",
          "Ticket show",
          "Polls",
          "Wheel of Fortune"
        ],
        "correctIndex": 2,
        "explanation": "Polls work great together with the wheel."
      },
      {
        "text": "In which extension do viewers shoot at cells and uncover parts of the model’s body?",
        "answers": [
          "Polls",
          "Battleship",
          "Spy Mode",
          "Wheel of Fortune"
        ],
        "correctIndex": 1,
        "explanation": "Each shot costs tokens — excitement and competition."
      }
    ]
  },
  "stripchat-basics": {
    "title": "Basics — Stripchat",
    "questions": [
      {
        "text": "When do we turn on Spy Mode?",
        "answers": [
          "When a private is running on one of the platforms",
          "Only during a ticket show",
          "When there are fewer than 10 viewers in the room",
          "At the very start of every stream"
        ],
        "correctIndex": 0,
        "explanation": "So that regular users don’t watch the nude model for free."
      },
      {
        "text": "How do you turn on spying?",
        "answers": [
          "Extensions → Wheel of Fortune → Spy",
          "The “My data” section → “Show price” → “Spy”",
          "Under the “Back to broadcasting via browser” button → “Spy mode” → price → “Enable spying”",
          "Type *start in chat"
        ],
        "correctIndex": 2,
        "explanation": "The *start command is for Chaturbate, not Stripchat."
      },
      {
        "text": "Which viewers do we write to?",
        "answers": [
          "Only those who wrote in chat first",
          "Only grey ones — there are the most of them",
          "Everyone in a row, starting with the grey ones",
          "Only colored users; we don’t write to grey ones"
        ],
        "correctIndex": 3,
        "explanation": "We don’t write to regular grey users — only red, gold, purple, silver and bronze."
      },
      {
        "text": "Which order of viewer types by spending power is correct (from richest to weakest)?",
        "answers": [
          "Gold → red → silver → purple → bronze",
          "Red → gold → purple → silver → bronze",
          "Bronze → silver → gold → purple → red",
          "Purple → red → gold → bronze → silver"
        ],
        "correctIndex": 1,
        "explanation": "Red is the richest, bronze is the weakest."
      },
      {
        "text": "Where do you see the viewer list and information about viewers?",
        "answers": [
          "In the “Feed” section",
          "In the notification window",
          "The “Users” panel on the left side of the site",
          "In the bottom right corner, where private notifications appear"
        ],
        "correctIndex": 2,
        "explanation": "Clicking a user shows detailed information."
      },
      {
        "text": "Stream quality shows “Poor”. What does that mean?",
        "answers": [
          "Everything is perfect",
          "No sound at all",
          "The stream is offline",
          "The sound is quiet, the picture is blurry"
        ],
        "correctIndex": 3,
        "explanation": "“Bad” means no sound or a very low bitrate."
      },
      {
        "text": "How do we set up a ticket show?",
        "answers": [
          "2 minutes, price 12 tokens",
          "15 minutes to buy a ticket, price from 44 tokens",
          "60 minutes, price from 5 tokens",
          "No time limit, price 16 tokens"
        ],
        "correctIndex": 1,
        "explanation": "A ticket show is a way to earn extra at the end of the stream."
      },
      {
        "text": "Which ticket show title is correct by our rules?",
        "answers": [
          "As intriguing and arousing as possible",
          "The title doesn’t matter, the price does",
          "Only in English and without a description",
          "Neutral, for example “Show #3”"
        ],
        "correctIndex": 0,
        "explanation": "The title sells the show."
      }
    ]
  },
  "stripchat-newsletter": {
    "title": "Newsletter — Stripchat",
    "questions": [
      {
        "text": "Why send a newsletter after the stream starts?",
        "answers": [
          "Without a newsletter the stream won’t appear in the general list",
          "The platform fines you if there is no newsletter",
          "Some followers get the notification and come in — viewers and tips grow right away",
          "The newsletter is needed to turn on spy mode"
        ],
        "correctIndex": 2,
        "explanation": "For example, the model has 2000 followers — some of them will come in from the notification."
      },
      {
        "text": "Where is the button for creating a newsletter?",
        "answers": [
          "In the top right corner — a newspaper icon",
          "In the “My data” section",
          "Under the “Spy mode” button",
          "In the “Users” panel on the left"
        ],
        "correctIndex": 0,
        "explanation": "Newspaper → “Messages” window → green button with a pencil."
      },
      {
        "text": "The “Messages” window opened. What do we click next?",
        "answers": [
          "The gear icon in the corner of the window",
          "The “Paid newsletter” button",
          "The red “Send to all” button",
          "The green button with a pencil to the right of the text"
        ],
        "correctIndex": 3,
        "explanation": "After it, the “Newsletter” window appears in the center of the screen."
      },
      {
        "text": "Which photos do we add to a FREE newsletter?",
        "answers": [
          "Any photos from the model’s album",
          "Only non-nude photos",
          "We don’t add photos at all",
          "Nude photos, but no more than one"
        ],
        "correctIndex": 1,
        "explanation": "Nude photos go only into a paid newsletter."
      },
      {
        "text": "We are sending a paid newsletter and there is no ready album. How much do we charge per photo?",
        "answers": [
          "44 tokens per photo",
          "100 tokens for the whole newsletter",
          "1–2 tokens per photo",
          "12–15 tokens per 1 photo"
        ],
        "correctIndex": 3,
        "explanation": "If there is an album, set a price equal to the album price."
      },
      {
        "text": "We are sending a paid newsletter and the model has a ready nude album. What price do we set?",
        "answers": [
          "Always 12 tokens",
          "The same as the album price",
          "Half the album price",
          "Any — the price doesn’t matter"
        ],
        "correctIndex": 1,
        "explanation": "Paid newsletter price = album price."
      },
      {
        "text": "Whom do we select in “Choose newsletter recipients”?",
        "answers": [
          "Friends and fan club subscribers",
          "Only top tippers",
          "Only grey users",
          "Everyone who has ever visited the stream"
        ],
        "correctIndex": 0,
        "explanation": "We select friends and fan club subscribers."
      },
      {
        "text": "What do we write in the “Add a message” field?",
        "answers": [
          "The full tip menu with prices",
          "Nothing — the field can be left empty",
          "A short text saying we are waiting for the user on the stream, for example “Hi!! I’m coming!”",
          "A link to the model’s social media profile"
        ],
        "correctIndex": 2,
        "explanation": "Text is required — briefly invite them to the stream."
      }
    ]
  },
  "stripchat-my-data": {
    "title": "My data — Stripchat",
    "questions": [
      {
        "text": "What do we enter in “In public shows I do”?",
        "answers": [
          "Nude actions without masturbation",
          "Only private prices",
          "Non-nude actions: show feet, rate a dick, etc.",
          "All of the model’s actions, including masturbation"
        ],
        "correctIndex": 2,
        "explanation": "Public shows are non-nude only."
      },
      {
        "text": "What do we enter in “In private shows I also do”?",
        "answers": [
          "Absolutely all actions, including masturbation",
          "Only non-nude actions",
          "Nothing — the platform fills this item itself",
          "Nude actions, but without masturbation: down to panties, footjob, breast massage"
        ],
        "correctIndex": 3,
        "explanation": "Masturbation is listed only in the exclusive private."
      },
      {
        "text": "What do we list in the “Exclusive private” item?",
        "answers": [
          "All of the model’s actions, including masturbation and full undressing",
          "Only non-nude actions",
          "The same as in a regular private",
          "Only actions from the tip menu"
        ],
        "correctIndex": 0,
        "explanation": "Exclusive has the widest list of actions."
      },
      {
        "text": "How many kinds of private are there on Stripchat?",
        "answers": [
          "Two: regular and exclusive",
          "Three: spying, regular and exclusive private",
          "Four: spying, regular, group and ticket show",
          "One — regular private"
        ],
        "correctIndex": 1,
        "explanation": "Spying, regular and exclusive."
      },
      {
        "text": "Can we start a regular private ourselves?",
        "answers": [
          "Yes, with a button in the “My data” section",
          "No — the user sends it; the notification appears in the bottom right corner",
          "Yes, through OBS settings",
          "Yes, with a chat command"
        ],
        "correctIndex": 1,
        "explanation": "A regular private is sent to us; we don’t start it ourselves."
      },
      {
        "text": "How is an exclusive private different from a regular one?",
        "answers": [
          "Other viewers can spy on it",
          "It is free for fan club subscribers",
          "It lasts no longer than 2 minutes",
          "It is the most expensive, supports C2C, and the model does much more"
        ],
        "correctIndex": 3,
        "explanation": "Exclusive is the most expensive kind of private, with C2C support."
      },
      {
        "text": "What are the minimum price and time for a regular private show?",
        "answers": [
          "44 tokens, from 15 minutes",
          "24 tokens, from 3 minutes",
          "16 or 18 tokens, from 2 minutes",
          "12 tokens, from 1 minute"
        ],
        "correctIndex": 2,
        "explanation": "24 tokens from 3 minutes is the exclusive."
      },
      {
        "text": "What are the minimum price and time for an exclusive show?",
        "answers": [
          "24 tokens, from 3 minutes",
          "50 tokens, from 10 minutes",
          "18 tokens, from 5 minutes",
          "16 tokens, from 2 minutes"
        ],
        "correctIndex": 0,
        "explanation": "Regular — 16/18 tokens from 2 minutes, exclusive — 24 tokens from 3 minutes."
      },
      {
        "text": "What is the offline status and how do we make it?",
        "answers": [
          "Text the user sees while the model is not live; we create it with AI",
          "A message followers get after the stream",
          "A timer until the next stream, set automatically",
          "A photo of the model that we upload to the feed"
        ],
        "correctIndex": 0,
        "explanation": "We write the offline status with AI."
      }
    ]
  },
  "stripchat-show-settings": {
    "title": "Show settings — Stripchat",
    "questions": [
      {
        "text": "What does setting up the show correctly affect?",
        "answers": [
          "Nothing — it’s a formality",
          "Only who can write in chat",
          "Engagement, the number of tips and the model’s Stripscore",
          "Only video quality"
        ],
        "correctIndex": 2,
        "explanation": "Stripscore is the model’s rating on Stripchat."
      },
      {
        "text": "What are the three main sections in show settings?",
        "answers": [
          "Goal, wheel, battleship",
          "Photos, videos, albums",
          "Ticket show, spying, private",
          "Goal, today’s show theme, tip menu"
        ],
        "correctIndex": 3,
        "explanation": "Goal, Show Theme and Tip Menu."
      },
      {
        "text": "In what order do we arrange goals?",
        "answers": [
          "From the cheapest to the most expensive",
          "All goals at the same price",
          "From the most expensive to the cheapest",
          "In random order to keep it interesting"
        ],
        "correctIndex": 0,
        "explanation": "Start with a cheap one and, once it’s completed, replace it with a more expensive one."
      },
      {
        "text": "Which goal do we set at the very start of the stream?",
        "answers": [
          "The most expensive one, to set the bar",
          "The lowest one — 10–15 tokens",
          "About 300 tokens",
          "We don’t set a goal at the start of the stream"
        ],
        "correctIndex": 1,
        "explanation": "For example: Lick my lips, Show feet, Blow a kiss."
      },
      {
        "text": "A goal is completed. What do we do?",
        "answers": [
          "Remove goals until the end of the stream",
          "Immediately replace it with the next, more expensive one",
          "Set a cheaper goal so it gets completed quickly again",
          "Wait 10 minutes and set the same goal"
        ],
        "correctIndex": 1,
        "explanation": "The more goals completed during a stream, the higher the Stripscore."
      },
      {
        "text": "How many goals are recommended to prepare in advance?",
        "answers": [
          "5–7, in ascending order of price",
          "We don’t prepare in advance, we make them up as we go",
          "15–20",
          "1–2"
        ],
        "correctIndex": 0,
        "explanation": "That way goals can be changed quickly without making viewers wait."
      },
      {
        "text": "How often should the Show Theme be updated?",
        "answers": [
          "Once a month",
          "Only when the model changes",
          "Never — the theme should stay the same",
          "At least once every few days"
        ],
        "correctIndex": 3,
        "explanation": "If the stream has been in the same style for several days, change the wording."
      },
      {
        "text": "The model refused to perform an action from the tip menu. What are the consequences?",
        "answers": [
          "None — the menu is just a recommendation",
          "Only that the user leaves the stream",
          "A warning, a token refund to the user and a lower reputation",
          "An automatic start of a ticket show"
        ],
        "correctIndex": 2,
        "explanation": "That’s why we always agree the menu with the model before the stream."
      },
      {
        "text": "Which tip menu structure is correct?",
        "answers": [
          "Simple 100–200, expensive 1000+",
          "Simple 10–30, medium 50–150, expensive 300+ tokens",
          "All actions at 100 tokens",
          "Only expensive actions from 300 tokens"
        ],
        "correctIndex": 1,
        "explanation": "Start with simple, inexpensive actions and finish with expensive shows."
      }
    ]
  },
  "stripchat-feed": {
    "title": "Feed — Stripchat",
    "questions": [
      {
        "text": "Why is the feed called the “face” of the account?",
        "answers": [
          "Because only the model can see the feed",
          "Users use it to tell whether the model is active and wants to chat",
          "Because the feed is the profile avatar",
          "Because you can’t post photos without a face in the feed"
        ],
        "correctIndex": 1,
        "explanation": "Regular posts increase traffic and warm up the audience."
      },
      {
        "text": "When is the best time to publish a post before the stream?",
        "answers": [
          "2–3 minutes before the start",
          "Right after the stream ends",
          "A day before the stream",
          "15–40 minutes before the start"
        ],
        "correctIndex": 3,
        "explanation": "This is the best time for warming up."
      },
      {
        "text": "Which button do we press to create a post?",
        "answers": [
          "“Extensions”",
          "“Spy mode”",
          "“Upload”",
          "“Newsletter”"
        ],
        "correctIndex": 2,
        "explanation": "It is on the profile’s main page or in the feed section."
      },
      {
        "text": "Which photo is best for a post?",
        "answers": [
          "A bright selfie with the face — users want to see emotions and eyes",
          "A photo without the model, just the room interior",
          "A dark blurry photo for mystery",
          "A screenshot from OBS"
        ],
        "correctIndex": 0,
        "explanation": "We avoid blurry and overly dark shots."
      },
      {
        "text": "In whose voice do we write the post text?",
        "answers": [
          "In the model’s voice — lively, emotional, natural",
          "In the third person: “The model is live today”",
          "No text needed, a photo is enough",
          "In the studio’s voice, formally"
        ],
        "correctIndex": 0,
        "explanation": "The text is the key element of the post."
      },
      {
        "text": "What must the post text include?",
        "answers": [
          "The stream schedule for the week",
          "A mood, light flirting and a call to action",
          "Only hashtags",
          "Only the tip menu with prices"
        ],
        "correctIndex": 1,
        "explanation": "For example: “Join me on stream in 30 minutes!”"
      },
      {
        "text": "How do we alternate content in the feed?",
        "answers": [
          "Only humor, so as not to scare people off",
          "Post the same photo every day",
          "Only nudes, to sell more",
          "A cute selfie today, a daring nude tomorrow, humor the day after"
        ],
        "correctIndex": 3,
        "explanation": "Variety keeps the audience interested."
      },
      {
        "text": "How do you know which posts to make next?",
        "answers": [
          "Ask a Stripchat moderator",
          "Repeat other models’ posts",
          "See which posts get the most views and tips",
          "Post randomly — statistics don’t matter"
        ],
        "correctIndex": 2,
        "explanation": "We make new posts in the style of the most successful ones."
      }
    ]
  },
  "stripchat-extensions": {
    "title": "Extensions — Stripchat",
    "questions": [
      {
        "text": "How does the Wheel of Fortune work?",
        "answers": [
          "Viewers pay tokens for a spin and get prizes from the model",
          "The wheel spins for free every 10 minutes",
          "The model spins the wheel to choose whom to write to",
          "The wheel picks a random viewer for a private"
        ],
        "correctIndex": 0,
        "explanation": "The favorite extension of both models and viewers."
      },
      {
        "text": "What is the rule for wheel prizes?",
        "answers": [
          "Prizes should only be jokes",
          "The higher the price, the simpler the prize",
          "The higher the spin price, the hotter the prize",
          "All prizes should cost the same"
        ],
        "correctIndex": 2,
        "explanation": "The wheel is one of the best ways to collect tokens quickly at the start of a stream."
      },
      {
        "text": "What are Polls?",
        "answers": [
          "A moderator survey about the model’s behavior",
          "Paid votes: viewers pay to vote on what the model does next",
          "A vote for the best viewer",
          "Free surveys about stream quality"
        ],
        "correctIndex": 1,
        "explanation": "Viewers feel that they influence the show."
      },
      {
        "text": "Which extension do Polls work especially well with?",
        "answers": [
          "Battleship",
          "Spy mode",
          "Ticket show",
          "Wheel of Fortune"
        ],
        "correctIndex": 3,
        "explanation": "That’s what the Polls advantages say."
      },
      {
        "text": "How does Battleship work?",
        "answers": [
          "Viewers shoot at cells for tokens; a hit reveals a hot shot",
          "Viewers guess a word letter by letter",
          "The winner gets the model’s tokens",
          "The model plays against one viewer for free"
        ],
        "correctIndex": 0,
        "explanation": "Each cell costs tokens — this creates excitement and competition."
      },
      {
        "text": "What do we set up before starting Battleship?",
        "answers": [
          "The list of viewers who are allowed to play",
          "Only the game time",
          "Nothing — the settings are fixed",
          "What happens when the players win, and the price of each shot"
        ],
        "correctIndex": 3,
        "explanation": "For example, when they win, the model takes something off."
      },
      {
        "text": "What is the general recommendation for extensions?",
        "answers": [
          "Turn on extensions only in the last 5 minutes",
          "Combine all three in one stream and explain the rules at the start",
          "Don’t explain the rules — viewers will figure it out",
          "Use only one extension per stream"
        ],
        "correctIndex": 1,
        "explanation": "Explain it in a fun and clear way: “Who’s ready to spin the wheel first?!”"
      },
      {
        "text": "How often should prizes and conditions in extensions be updated?",
        "answers": [
          "Never — viewers get used to the same prizes",
          "Once every six months",
          "Regularly, so it doesn’t get boring",
          "Only when the model changes"
        ],
        "correctIndex": 2,
        "explanation": "We also watch the statistics to see what works best with the audience."
      }
    ]
  },
  "model-communication": {
    "title": "Talking to the model during streams",
    "questions": [
      {
        "text": "Whose nicknames do we say out loud to the model?",
        "answers": [
          "Only those who write in chat the most",
          "Colored members — those who are subscribed or spend tokens",
          "We don’t say nicknames, the model reads the chat herself",
          "Everyone without exception, including grey ones"
        ],
        "correctIndex": 1,
        "explanation": "This creates a feeling of live conversation and personal attention."
      },
      {
        "text": "How do you say a member’s nickname so the model understands?",
        "answers": [
          "Once, quickly, so as not to slow down the stream",
          "Spell it out letter by letter in English",
          "Send it to the model in private messages",
          "Repeat it 2–3 times slowly"
        ],
        "correctIndex": 3,
        "explanation": "The model must greet the member by name correctly."
      },
      {
        "text": "A member sent tokens. What do we do?",
        "answers": [
          "Always react: “[name] just tipped us! Send him an air kiss!”",
          "Nothing — we only react to large amounts",
          "Ask the model to offer him a private right away",
          "Wait until the end of the stream and thank everyone at once"
        ],
        "correctIndex": 0,
        "explanation": "Every tip must get a reaction from the model."
      },
      {
        "text": "How do you correctly give the model prompts for actions?",
        "answers": [
          "Short and strict, like commands",
          "Only when the model asks",
          "Not just giving orders, but voicing the prompt with the right emotion",
          "Only in text, without voice"
        ],
        "correctIndex": 2,
        "explanation": "We guide the model’s mood with our voice: joyfully, tenderly, playfully."
      },
      {
        "text": "The model is confused and unsure. What do we say?",
        "answers": [
          "“Pull yourself together, viewers are leaving”",
          "Suggest ending the stream",
          "Encourage her: “Everything’s great, you’re amazing, just smile at the camera — you’ve already won them over!”",
          "Stay silent so as not to distract her"
        ],
        "correctIndex": 2,
        "explanation": "Support matters more than any commands."
      },
      {
        "text": "What is the main goal when filling pauses on a stream?",
        "answers": [
          "Avoid silence and keep the conversation flowing",
          "Take a break from the stream",
          "Let the model rest in silence",
          "Turn the music up louder"
        ],
        "correctIndex": 0,
        "explanation": "We read out members’ messages, voice our actions and what will happen next."
      },
      {
        "text": "What do we do if nothing is happening on the stream right now?",
        "answers": [
          "Ask the model to undress to attract viewers",
          "Stop talking until someone writes",
          "Tell the model the stream is going badly",
          "Encourage the model: “It’s a little quiet right now, but something is about to start!”"
        ],
        "correctIndex": 3,
        "explanation": "We keep the model energized even when activity is low."
      },
      {
        "text": "When are conversations on broad topics especially useful?",
        "answers": [
          "When a member sent a big tip",
          "During calm periods, when activity is low",
          "During a private",
          "During a ticket show"
        ],
        "correctIndex": 1,
        "explanation": "The main thing is not to leave the model alone with silence."
      },
      {
        "text": "Which question is good for light conversation to keep the model busy?",
        "answers": [
          "“If you could go anywhere, where would you go?”",
          "“How much did you make yesterday?”",
          "“Are you sure you want to keep working?”",
          "“Why are there so few tokens today?”"
        ],
        "correctIndex": 0,
        "explanation": "Ask about tastes, dreams, favorite things — like a girlfriend would."
      },
      {
        "text": "Which word do we start suggestions for actions with?",
        "answers": [
          "“Faster”",
          "“Do it”",
          "“Let’s”",
          "“You have to”"
        ],
        "correctIndex": 2,
        "explanation": "So as not to give orders, but to invite her to do something together."
      },
      {
        "text": "Which word do we NOT use when talking to the model?",
        "answers": [
          "“Let’s”",
          "“Good girl”",
          "“If you’re comfortable”",
          "“Wider”"
        ],
        "correctIndex": 3,
        "explanation": "We also don’t use: “ass”, “tits”, “get undressed”, “be more erotic”, “talk dirty”."
      },
      {
        "text": "How do you softly replace “Get undressed”?",
        "answers": [
          "“Let’s talk dirty”",
          "“Let’s show a little more / if you’re comfortable, we can take this off bit by bit”",
          "“Take everything off, faster”",
          "“The viewers want you to undress”"
        ],
        "correctIndex": 1,
        "explanation": "Instead of rude words — gentle and respectful ones."
      },
      {
        "text": "What do we replace “Be more erotic” with?",
        "answers": [
          "“Let’s add a bit of play and tenderness”",
          "“Do it like last time”",
          "“Be bolder, they’re paying”",
          "“Let’s go harder”"
        ],
        "correctIndex": 0,
        "explanation": "And “let’s talk dirty” → “let’s make the atmosphere a bit bolder, if you’re ready”."
      },
      {
        "text": "Which phrase is an example of communicating through partnership and care?",
        "answers": [
          "“Other models don’t get tired”",
          "“How are you, not tired? Let’s take a break if you need one”",
          "“Don’t get distracted, we’re working”",
          "“We’ll rest after the stream”"
        ],
        "correctIndex": 1,
        "explanation": "We’re a team: if something is uncomfortable, we adapt to the model."
      },
      {
        "text": "The model is upset or tired. How do we talk?",
        "answers": [
          "Pretend we don’t notice anything",
          "Raise our voice to cheer her up",
          "Calmly and confidently: “Everything’s fine, I’m here. You’re doing great, we’ll make it — step by step”",
          "Compare her with more successful models"
        ],
        "correctIndex": 2,
        "explanation": "We remind her that we’re a team."
      }
    ]
  },
  "dictionary": {
    "title": "Glossary",
    "questions": [
      {
        "text": "What does member mean?",
        "answers": [
          "A fan club subscriber",
          "A site moderator",
          "A site visitor",
          "A studio operator"
        ],
        "correctIndex": 2,
        "explanation": "A member is any visitor to a webcam site."
      },
      {
        "text": "What is Private?",
        "answers": [
          "A closed model profile",
          "A free one-on-one chat",
          "A personal message",
          "A private chat paid by the minute"
        ],
        "correctIndex": 3,
        "explanation": "A personal message is a PM."
      },
      {
        "text": "What does PM mean?",
        "answers": [
          "An evening stream",
          "A personal message",
          "A premium member",
          "A private show"
        ],
        "correctIndex": 1,
        "explanation": "PM — private message."
      },
      {
        "text": "What does C2C (cam to cam) mean?",
        "answers": [
          "Both have their cameras on",
          "Two models in one stream",
          "A stream on two platforms at once",
          "The model switches between two cameras"
        ],
        "correctIndex": 0,
        "explanation": "The member also turns on their camera."
      },
      {
        "text": "Who is a freeloader?",
        "answers": [
          "A new user",
          "The most generous tipper",
          "A chat moderator",
          "A user who wants everything for free"
        ],
        "correctIndex": 3,
        "explanation": "Watches but doesn’t pay."
      },
      {
        "text": "What is a tip?",
        "answers": [
          "A tip (payment)",
          "A stream goal",
          "A hint",
          "A private"
        ],
        "correctIndex": 0,
        "explanation": "tip menu — the “menu” of paid actions."
      },
      {
        "text": "A member writes “flash”. What does he want?",
        "answers": [
          "Turn on the flash",
          "Take a photo",
          "A quick show",
          "Speed up the show"
        ],
        "correctIndex": 2,
        "explanation": "flash — to show quickly."
      },
      {
        "text": "What does horny mean?",
        "answers": [
          "Bored",
          "Aroused",
          "Angry",
          "Tired"
        ],
        "correctIndex": 1,
        "explanation": "horny, hard — aroused, feeling arousal."
      },
      {
        "text": "What handy option does the QTranslate translator have?",
        "answers": [
          "Real-time video translation",
          "“Active translation” — select a fragment and get a translation instantly",
          "Voice-over in the model’s voice",
          "Auto-reply to members"
        ],
        "correctIndex": 1,
        "explanation": "The most popular translator among webcam models."
      },
      {
        "text": "Where can you look up the meaning of a slang word?",
        "answers": [
          "Only in an English textbook",
          "Wikipedia",
          "In the site settings",
          "Urban Dictionary"
        ],
        "correctIndex": 3,
        "explanation": "Spoken English is very different from textbook English."
      },
      {
        "text": "Which greeting fits free chat, addressing everyone at once?",
        "answers": [
          "Hey there everyone",
          "I'll miss you",
          "Take care",
          "Join me!"
        ],
        "correctIndex": 0,
        "explanation": "A good start for free chat."
      },
      {
        "text": "Why shouldn’t you overuse the phrase “Where have you been hiding?”?",
        "answers": [
          "Moderation blocks it",
          "It’s a goodbye phrase",
          "If a member hasn’t been in touch, they had a reason for it",
          "It sounds too formal"
        ],
        "correctIndex": 2,
        "explanation": "We don’t put extra pressure on the member."
      },
      {
        "text": "Which phrase is a delicate invitation to private?",
        "answers": [
          "Take care",
          "Hope to hear from you soon",
          "BRB",
          "That should be for your eyes only"
        ],
        "correctIndex": 3,
        "explanation": "“Only you should see this!”"
      },
      {
        "text": "What does “I feel shy when the crowd is looking at me” mean?",
        "answers": [
          "I’m tired of the crowd",
          "I feel shy when a crowd is watching me",
          "The crowd turns me on",
          "I invite everyone to free chat"
        ],
        "correctIndex": 1,
        "explanation": "Another soft hint at a private."
      },
      {
        "text": "A member asks for a “tease”. What is it?",
        "answers": [
          "To moan",
          "To dance",
          "To tease",
          "To undress"
        ],
        "correctIndex": 2,
        "explanation": "dance — to dance, undress — to undress, moan — to moan."
      },
      {
        "text": "What does take off mean?",
        "answers": [
          "To remove (clothes)",
          "To show legs",
          "To put on",
          "To fly away — leave the stream"
        ],
        "correctIndex": 0,
        "explanation": "put on — to put on (clothes)."
      },
      {
        "text": "Who is a mistress?",
        "answers": [
          "A girlfriend",
          "A dominant woman",
          "A 30+ mommy",
          "A slave"
        ],
        "correctIndex": 1,
        "explanation": "dom, dominatrix, mistress — a dominant woman; slave — a slave."
      },
      {
        "text": "Which phrase fits a goodbye?",
        "answers": [
          "Hope to hear from you soon",
          "Join me!",
          "Hiya!",
          "Where have you been hiding?"
        ],
        "correctIndex": 0,
        "explanation": "“I hope you’ll get in touch soon.”"
      },
      {
        "text": "What does BRB mean?",
        "answers": [
          "Before",
          "By the way",
          "Thanks",
          "Be right back"
        ],
        "correctIndex": 3,
        "explanation": "Be right back. BTW — by the way, THX — thanks, B4 — before."
      },
      {
        "text": "What does hru mean?",
        "answers": [
          "For you",
          "Great",
          "How are you",
          "Laughing"
        ],
        "correctIndex": 2,
        "explanation": "how are you. 4u — for you, gr8 — great, LOL — laughing out loud."
      }
    ]
  }
};
})(typeof globalThis !== 'undefined' ? globalThis : this);
