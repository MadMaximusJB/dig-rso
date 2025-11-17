# DIG Discord Bot

Discord bot for Digital Innovation Group @ UCF. Handles role management and provides member information.

## Features

- **Automatic Role Management**: Roles are automatically assigned/removed via Stripe webhooks
- **Manual Commands**: Admin commands for manual role management
- **Information Commands**: Public commands to learn about DIG

## Commands

### Public Commands
- `/dig-info` - Get information about DIG @ UCF
- `/membership` - Learn about membership plans and benefits

### Admin Commands
- `/verify-role <user>` - Manually add Active Member role to a user
- `/remove-role <user>` - Manually remove Active Member role from a user

## Setup

1. Create a Discord Application at https://discord.com/developers/applications
2. Create a bot and copy the bot token
3. Enable required intents in the Discord Developer Portal:
   - Guilds
   - Guild Members
4. Invite the bot to your server with these permissions:
   - Manage Roles
   - Send Messages
   - Use Slash Commands
5. Copy `.env.example` to `.env` and fill in the values
6. Run the bot:

```bash
npm install
npm run dev   # Development with auto-reload
npm start     # Production
```

## Deployment

This bot needs to run continuously. Deploy options:

1. **VPS/Cloud Server**: Run with PM2 or systemd
2. **Railway.app**: Free tier available
3. **Heroku**: Deploy as a worker dyno
4. **Docker**: Build and deploy container

### Docker Deployment

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
CMD ["npm", "start"]
```

## Environment Variables

See `.env.example` for required configuration.

## Notes

- Role management is primarily automated via Stripe webhooks
- This bot provides fallback/manual management capabilities
- Requires bot to have permission to manage roles
- Ensure the bot's role is higher than the member role in Discord's role hierarchy
