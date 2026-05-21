# Telegram Furniture Bot - Deployment & Usage Guide

## Overview

This is a comprehensive AI-powered Telegram bot system designed for furniture sales and trend monitoring. The system includes:

- **AI Sales Bot**: Qualifies leads automatically through Telegram conversations
- **Lead Dashboard**: Elegant interface for managing client conversations
- **Admin Panel**: Configure bot responses and monitored channels
- **Trend Gallery**: Browse latest furniture designs from Uzbekistan/CIS channels
- **24/7 Polling Service**: Continuous bot operation without interruption

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Telegram Furniture Bot                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  Frontend (React + Tailwind)                                     │
│  ├─ Dashboard (Lead Management)                                 │
│  ├─ Admin Panel (Configuration)                                 │
│  └─ Trends Gallery (Design Browsing)                            │
│                                                                   │
│  Backend (Express + tRPC + MySQL)                               │
│  ├─ Bot Polling Service (24/7)                                  │
│  ├─ AI Response Generation (LLM)                                │
│  ├─ Lead Qualification Engine                                   │
│  ├─ Trend Monitoring Service                                    │
│  └─ Database (Leads, Conversations, Trends)                     │
│                                                                   │
│  External Services                                              │
│  ├─ Telegram Bot API                                            │
│  ├─ Telegram Client API (for channel monitoring)                │
│  ├─ LLM API (for AI responses)                                  │
│  └─ S3 Storage (for images)                                     │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

## Prerequisites

1. **Telegram Bot Token** - Get from @BotFather
2. **Telegram API ID & Hash** - Get from my.telegram.org
3. **Database** - MySQL/TiDB connection string
4. **LLM API Key** - For AI response generation
5. **Cloud Server** - For 24/7 bot operation

## Installation & Setup

### 1. Environment Variables

The following environment variables are automatically set by the Manus platform:

```
TELEGRAM_BOT_TOKEN=your_bot_token_here
TELEGRAM_API_ID=your_api_id_here
TELEGRAM_API_HASH=your_api_hash_here
DATABASE_URL=mysql://user:password@host/database
BUILT_IN_FORGE_API_KEY=your_llm_api_key
BUILT_IN_FORGE_API_URL=https://api.manus.im
```

### 2. Database Setup

The database schema is automatically created during deployment. Tables include:

- **leads** - Client information and qualification scores
- **conversations** - Message history between bot and clients
- **botConfig** - Bot response templates and settings
- **monitoredChannels** - Telegram channels to monitor for trends
- **trends** - Detected furniture design trends
- **trendImages** - Images from monitored channels
- **notifications** - System notifications and alerts

### 3. Start the Application

```bash
# Development
pnpm dev

# Production
pnpm build
pnpm start
```

## Bot Polling Service

### How It Works

The bot polling service runs continuously and:

1. **Polls Telegram API** every 5 seconds for new messages
2. **Processes incoming messages** from clients
3. **Qualifies leads** using AI and keyword analysis
4. **Generates responses** using LLM
5. **Saves conversations** to database
6. **Notifies owner** of high-quality leads (score ≥ 75%)

### Lead Qualification Scoring

The bot calculates a qualification score (0-100) based on:

- **Budget mention** (+25 points): Keywords like "budget", "price", "$", "сум"
- **Style preference** (+25 points): Keywords like "modern", "classic", "luxury"
- **Contact info** (+15 points): Email or phone number
- **Purchase intent** (+20 points): Keywords like "interested", "want", "buy"

**High-quality leads** (score ≥ 75%) trigger owner notifications.

### Example Conversation Flow

```
Client: "I'm interested in a modern bedroom set with a budget of 5000 USD"

Bot Analysis:
- Budget: ✓ (5000 USD)
- Style: ✓ (Modern)
- Intent: ✓ (Interested)
- Score: 85/100 → HIGH QUALITY

Bot Response: "Thank you for your interest! I'd love to help you create your dream bedroom. 
Could you tell me more about your space? What are the dimensions of your bedroom?"

Owner Notification: 🔥 Hot Lead: Client Name (Score: 85%)
```

## Admin Panel Features

### 1. Bot Configuration

**System Prompt**: Customize how the bot responds to clients

```
Example: "You are a professional furniture sales assistant. 
Be friendly, professional, and always ask about style preferences and budget."
```

**Service Description**: Information about your furniture services

```
Example: "We specialize in custom bedroom furniture sets for newlyweds. 
All pieces are handcrafted using CNC technology for precision and beauty."
```

### 2. Monitored Channels Management

Add Telegram channels to monitor for furniture design trends:

```
Channel: @uzbek_furniture_designs
Country: Uzbekistan
Category: Bedroom Furniture
```

The system will automatically:
- Check channels every 30 minutes
- Extract design images
- Categorize by style
- Notify you of new trends

### 3. Channel Actions

- **Add**: Add new channels to monitor
- **Edit**: Update channel information
- **Delete**: Stop monitoring a channel
- **Activate/Deactivate**: Pause monitoring without deleting

## Dashboard Features

### Lead Management

**Filters & Search**:
- Filter by status: New, In Progress, Converted
- Search by client name or contact info
- Sort by qualification score or date

**Lead Details**:
- Client information (name, username, contact)
- Conversation history
- Extracted preferences (style, budget)
- Qualification score
- Lead status

**Status Workflow**:
1. **New** - Just received from Telegram
2. **In Progress** - You're actively working with the client
3. **Converted** - Successfully closed the deal

### Conversation History

View full message history with each client:
- Timestamps for each message
- Message type (text, photo, document)
- Bot responses and reasoning
- Extracted data (style, budget, contact info)

## Trends Gallery

### Features

- **Browse** latest furniture designs from monitored channels
- **Filter** by design style (Modern, Classic, Luxury, etc.)
- **Sort** by date, channel, or style
- **View** source channel and post details
- **Download** images for inspiration

### Design Styles Supported

- Modern
- Contemporary
- Minimalist
- Classic
- Neoclassical
- Traditional
- Rustic
- Luxury
- Scandinavian
- Industrial
- Bohemian
- Art Deco

## 24/7 Operation

### Deployment Options

#### Option 1: Manus Platform (Recommended)

The application is automatically deployed on Manus with:
- Automatic scaling
- 24/7 uptime monitoring
- Automatic restarts
- Built-in logging

#### Option 2: Custom Cloud Server

For persistent 24/7 operation on your own server:

```bash
# Install PM2 for process management
npm install -g pm2

# Start the bot
pm2 start "pnpm start" --name "telegram-furniture-bot"

# Monitor
pm2 monit

# View logs
pm2 logs telegram-furniture-bot

# Restart on reboot
pm2 startup
pm2 save
```

### Health Monitoring

Monitor bot health via logs:

```bash
# View recent logs
tail -f .manus-logs/devserver.log

# Check for errors
grep "ERROR" .manus-logs/devserver.log

# Monitor polling activity
grep "Polled" .manus-logs/devserver.log
```

## API Endpoints

All bot functionality is exposed via tRPC:

### Leads

```typescript
// Get all leads
trpc.leads.list.useQuery()

// Get leads by status
trpc.leads.getByStatus.useQuery({ status: 'new' })

// Update lead status
trpc.leads.updateStatus.useMutation({ telegramUserId, status })

// Get lead by ID
trpc.leads.getById.useQuery({ id })
```

### Conversations

```typescript
// Get conversation history
trpc.conversations.getHistory.useQuery({ leadId })
```

### Bot Configuration

```typescript
// Get all config
trpc.botConfig.getAll.useQuery()

// Get specific config
trpc.botConfig.get.useQuery({ key: 'system_prompt' })

// Set config
trpc.botConfig.set.useMutation({ key, value, description })
```

### Monitored Channels

```typescript
// List channels
trpc.monitoredChannels.list.useQuery()

// Add channel
trpc.monitoredChannels.add.useMutation({ channelUsername, channelName, ... })

// Delete channel
trpc.monitoredChannels.delete.useMutation({ id })

// Update channel
trpc.monitoredChannels.update.useMutation({ id, isActive, ... })
```

### Trends

```typescript
// Get recent trends
trpc.trends.recent.useQuery()
```

## Troubleshooting

### Bot Not Responding

1. **Check bot token**: Verify `TELEGRAM_BOT_TOKEN` is correct
2. **Check polling service**: Look for "Polled" messages in logs
3. **Check database**: Ensure database connection is working
4. **Restart service**: `pm2 restart telegram-furniture-bot`

### No Leads Being Created

1. **Check message format**: Bot only processes text messages
2. **Check qualification score**: Messages need relevant keywords
3. **Check database**: Verify leads table has data
4. **Check LLM API**: Ensure AI response generation is working

### Trends Not Updating

1. **Check monitored channels**: Verify channels are configured
2. **Check API credentials**: Ensure Telegram API ID/Hash are correct
3. **Check monitoring interval**: Trends are checked every 30 minutes
4. **Check logs**: Look for trend monitoring errors

## Testing

Run the test suite:

```bash
pnpm test
```

Tests cover:
- Telegram bot token validation
- Lead qualification scoring
- Message processing
- Database operations
- API endpoints

## Performance Metrics

### Expected Performance

- **Bot Response Time**: < 2 seconds
- **Lead Creation**: < 1 second
- **Trend Detection**: Every 30 minutes
- **Concurrent Users**: Unlimited (cloud-based)

### Optimization Tips

1. **Database Indexes**: Ensure indexes on frequently queried fields
2. **Caching**: Cache bot config and monitored channels
3. **Batch Operations**: Process multiple messages in batches
4. **Image Optimization**: Compress trend images before storage

## Security

### Best Practices

1. **Never share bot token** - Keep it confidential
2. **Use HTTPS** - All API calls use HTTPS
3. **Validate input** - All user input is validated
4. **Rate limiting** - Implement rate limiting for API endpoints
5. **Database security** - Use strong passwords and SSL connections

### Data Privacy

- Client messages are stored securely in the database
- Images are stored in S3 with access control
- All API calls are encrypted
- Regular backups are maintained

## Support & Documentation

- **Telegram Bot API**: https://core.telegram.org/bots/api
- **Manus Documentation**: https://docs.manus.im
- **LLM API**: https://api.manus.im/docs

## License

This project is proprietary and confidential.

## Contact

For support or questions, contact the development team.
