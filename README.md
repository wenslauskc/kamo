# Kamo

A study partner for college and university students that plans your study around your life. Four places: Today, Plan, Learn and Ask.

## How it fits together

- **The app** (this folder) is built with Expo and React Native. Everything a student adds stays on their phone.
- **The answer server** (`server`) holds the Claude key, shares questions out fairly and stops at a daily budget. The app asks it, and it asks Claude.
- **The store kit** (`store`) has the Google Play listing, pictures and form answers.
- `website` holds the web version.

## Set up the answer server

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/wenslauskc/kamo/tree/main/server)

It asks for two secrets: your Claude API key, and a password you choose for reading reported answers. Never put either in this repository.

## Build the app

    npm install
    EXPO_PUBLIC_KAMO_SERVER=https://your-server.workers.dev npx expo run:android

Leave the address out and Kamo asks for a Claude key on the phone instead.

## Checks

    npm test
    npm test --prefix server
