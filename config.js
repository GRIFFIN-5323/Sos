/**
 * ========================================================
 * 💌 LOVE CONFESSION CONFIGURATION
 * ========================================================
 * Everything here updates automatically in your letter!
 */

window.LOVE_CONFIG = {
  // Recipient details
  recipientName: "My Dearest",
  envelopeText: "A Letter Straight From My Heart",
  dateText: "", // Automatically uses today's date

  // Letter Salutation
  salutation: "To you,",

  // The Heartfelt Letter Paragraphs (typed line-by-line with natural emotional pauses)
  letterParagraphs: [
    "I don't know how to say this...",
    "I don't even know what's happening to me or why I feel this way.",
    "I don't know anything else; all I know is that I love you, and I don't even know why.",
    "Does love really need a reason? I know nothing happens without a cause, yet does there have to be a reason to love someone?",
    "I know you probably don't have that kind of love or attraction for me right now. And I know love never happens in a single moment—it takes time.",
    "So for you, I'm willing to wait... even my whole life.",
    "Maybe I'm not your Prince Charming, but I want to love you, and I want to experience your love."
  ],

  // Closing Sign-off
  signoff: "With all my heart,",
  senderName: "Yours truly",

  // The Confession Question & Buttons
  question: "Will you give me a chance to love you?",
  yesButtonText: "Yes, I will give you a chance ❤️",
  noButtonText: "No",

  // Playful reactions when she tries to hover or click "No"
  noButtonReactions: [
    "Are you sure? 🥺",
    "Think about it again! 😉",
    "I told you, I'm willing to wait! ❤️",
    "Don't break my heart! 💔",
    "Give me just one chance... 🥰",
    "You know I'll never give up on you! ✨"
  ],

  // Celebration Finale Screen
  celebrationTitle: "You just made my whole world brighter! 💖✨",
  celebrationMessage: "Thank you for giving me this chance. I promise to cherish you, respect you, and prove my love to you every single day.",

  // Typing speed configuration
  typingSpeed: 40,           // Milliseconds per character
  punctuationPause: 450,     // Gentle pause at commas and semicolons
  sentencePause: 800,        // Pause at periods and question marks
  paragraphPause: 1200,      // Thoughtful pause between paragraphs

  // Audio settings
  enableSoundEffects: true,  // Keystroke clicks over your background music

  // Instant tap notifications via ntfy.sh (subscribe to this topic in the ntfy app or website)
  enableSignals: true,
  ntfyTopic: "griffin-sos-9a4f7c2e8b1d"
};
