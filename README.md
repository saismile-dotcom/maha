# My Baby's Little Learning World

A colourful, touch-friendly early-learning web app for toddlers.
Plain HTML + CSS + JavaScript. No frameworks, no build step, no internet needed.

## Files
    baby-learning-world/
      index.html   page structure
      style.css    all the design (mobile-first)
      script.js    content, audio, games, parent area
      assets/
        images/    your own pictures (see README.txt inside)
        audio/     your own MP3 recordings (see README.txt inside)

## Run it
Easiest: double-click `index.html` (works in Chrome, Edge, Safari, Firefox).

To try it on a phone or tablet, serve the folder on your Wi-Fi:

    cd baby-learning-world
    python3 -m http.server 8000

then open `http://<your-computer-ip>:8000` on the phone.
(Voices and microphone recording work best over http://localhost or https.)

To put it online for free, upload the folder to Netlify Drop, GitHub Pages or Cloudflare Pages.
