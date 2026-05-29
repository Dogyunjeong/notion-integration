# Notion Integration Test

## What I Used

All code was generated with Claude Code. I need to double-check whether using a coding agent is allowed or not.

### Stacks

I chose TypeScript, Next.js, MongoDB, and OpenAI Image Generation API.

TypeScript is the language I am most familiar with, so I chose it in case I needed to debug alongside the coding agent.

I chose OpenAI Image Generation API because, in my opinion, it gives the best result from the first prompt and does not require much modification for the generated result.

## How I Approached It

There are three projects in this repo.

- ./notion-emoji
- ./notion-analytics
- ./notion-integration

./notion-emoji and ./notion-analytics are PoCs, and ./notion-integration is the end-to-end project.

I chose this approach to test each functionality first. If Claude Code could not handle the project from the beginning, it would also have been easier to see what things were missing, and I could handle them from there.

However, Claude Code with Opus 4.7 did really well, so I did not need to touch the code directly.

Because of that, I did not modify the code manually and only changed it through Claude Code. The folder structure looks a bit out of the box, but I left it as it was good enough to demonstrate the ideas.

I focused more on the UX of connecting the integration and making users able to use it without technical knowledge.

This was one of my biggest friction points whenever I used third-party services. I often wished they guided users with better UI and more detailed steps.

### Caveats

- Simple email login
  - I used simple email login mainly to demonstrate user-level isolation.
  - I did not implement OAuth because it would add extra setup effort for this PoC.

- Simple cron job and Cloudflare Tunnel
  - I used a simple cron job and Cloudflare Tunnel for the demo environment.
  - For a production deployment, this would need a more robust setup, but I intentionally kept it lightweight to focus on the core integration flow.

## UX I Wanted to Highlight

### Connecting steps

- Mimic Notion webhook subscription UI to indicate what events to subscribe to.
- Use HTTP polling to show the webhook token for verification after the user registers the webhook path.

### Icon generation

- Display commands and usage, so users can test immediately.

### Analytics integration

- Let users set the database name they want.

## Icon Generation

### How it works

- Once the connected page is updated, the subscribed webhook will be fired.
- Then the service parses the text blocks to find icon generation commands.
- If a command is found, it generates an image using the OpenAI Image Generation API with prompts based on the command.
- Then it replaces the page content with the generated images according to the command.

There is also a running button for a designated page ID for test purposes.

### Example commands

- /page-icon-gen is for a page icon.
- /thumbnail-gen is for a page cover.
- /image-gen is for an image block.
- /icon-gen was intended for an icon in an inline text block, but I was not able to achieve it through the Notion API.

### What I imagined

I wished this command could be integrated into the Notion command menu or the page icon setting UI.

Then it could run immediately while showing some loading indicator, instead of relying on a webhook.

## Google Analytics Integration

This would be a more realistic use case for integrating an external service.

### How it works

- Connect to a Notion page.
- Generate a database with the name the user wants.
  - It could also have been implemented by selecting an existing database.
- Sync Google Analytics data using a service account.
- Sync data periodically using a cron job.

## Notes

This project was built mainly to demonstrate the integration idea, the user flow, and the technical approach.

The code and folder structure can be improved further, but I kept the current version because the main goal was to show the PoC, the end-to-end flow, and the UX direction.
