/**
 * Discord Bot for DIG RSO
 * Handles role management and member verification
 *
 * Note: Role management is primarily handled by the Stripe webhook worker.
 * This bot provides manual admin commands and monitoring.
 */

import { Client, GatewayIntentBits, Events, ChatInputCommandInteraction, REST, Routes } from 'discord.js';
import * as dotenv from 'dotenv';

dotenv.config();

const BOT_TOKEN = process.env.DISCORD_BOT_TOKEN!;
const GUILD_ID = process.env.DISCORD_GUILD_ID!;
const MEMBER_ROLE_ID = process.env.DISCORD_MEMBER_ROLE_ID!;
const OFFICER_ROLE_ID = process.env.DISCORD_OFFICER_ROLE_ID;
const ADMIN_ROLE_ID = process.env.DISCORD_ADMIN_ROLE_ID;

// Create Discord client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
  ],
});

// Slash commands
const commands = [
  {
    name: 'dig-info',
    description: 'Get information about DIG @ UCF',
  },
  {
    name: 'membership',
    description: 'Get information about DIG membership',
  },
  {
    name: 'verify-role',
    description: '[Admin] Manually verify and add member role to a user',
    options: [
      {
        name: 'user',
        description: 'The user to verify',
        type: 6, // USER type
        required: true,
      },
    ],
  },
  {
    name: 'remove-role',
    description: '[Admin] Manually remove member role from a user',
    options: [
      {
        name: 'user',
        description: 'The user to remove role from',
        type: 6, // USER type
        required: true,
      },
    ],
  },
];

// Register slash commands
async function registerCommands() {
  const rest = new REST({ version: '10' }).setToken(BOT_TOKEN);

  try {
    console.log('Started refreshing application (/) commands.');

    await rest.put(
      Routes.applicationGuildCommands(client.user!.id, GUILD_ID),
      { body: commands }
    );

    console.log('Successfully reloaded application (/) commands.');
  } catch (error) {
    console.error('Error registering commands:', error);
  }
}

// Bot ready event
client.once(Events.ClientReady, async (c) => {
  console.log(`✅ Discord bot logged in as ${c.user.tag}`);
  console.log(`📊 Serving ${c.guilds.cache.size} guilds`);

  await registerCommands();
});

// Handle slash commands
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const command = interaction.commandName;

  try {
    switch (command) {
      case 'dig-info':
        await handleDigInfo(interaction);
        break;

      case 'membership':
        await handleMembershipInfo(interaction);
        break;

      case 'verify-role':
        await handleVerifyRole(interaction);
        break;

      case 'remove-role':
        await handleRemoveRole(interaction);
        break;
    }
  } catch (error) {
    console.error('Command error:', error);
    await interaction.reply({
      content: 'An error occurred while processing your command.',
      ephemeral: true,
    });
  }
});

/**
 * Command: /dig-info
 */
async function handleDigInfo(interaction: ChatInputCommandInteraction) {
  await interaction.reply({
    embeds: [{
      title: '🚀 Digital Innovation Group @ UCF',
      description: 'Welcome to DIG! We are a student organization focused on modern software development, innovation, and technology.',
      color: 0x5865F2,
      fields: [
        {
          name: '🌐 Website',
          value: 'Visit our website to learn more and join!',
          inline: false,
        },
        {
          name: '📅 Events',
          value: 'Check out our upcoming workshops, hackathons, and tech talks.',
          inline: false,
        },
        {
          name: '💼 Get Involved',
          value: 'Log in with Discord on our website to access member resources and join the community!',
          inline: false,
        },
      ],
      timestamp: new Date().toISOString(),
    }],
  });
}

/**
 * Command: /membership
 */
async function handleMembershipInfo(interaction: ChatInputCommandInteraction) {
  await interaction.reply({
    embeds: [{
      title: '🎫 DIG Membership',
      description: 'Become an active member of DIG and unlock exclusive benefits!',
      color: 0x5865F2,
      fields: [
        {
          name: '📋 Membership Plans',
          value: '**Semester Plan**: $X per semester\n**Yearly Plan**: $Y per year (save 20%!)',
          inline: false,
        },
        {
          name: '✨ Member Benefits',
          value: '• Access to exclusive workshops and events\n• Priority registration for hackathons\n• Member-only Discord channels\n• Resume reviews and career support\n• Networking opportunities',
          inline: false,
        },
        {
          name: '🔗 How to Join',
          value: 'Visit our website and log in with Discord to subscribe!',
          inline: false,
        },
      ],
      timestamp: new Date().toISOString(),
    }],
  });
}

/**
 * Command: /verify-role (Admin only)
 */
async function handleVerifyRole(interaction: ChatInputCommandInteraction) {
  // Check if user has admin permissions
  if (!isAdmin(interaction)) {
    await interaction.reply({
      content: '❌ You do not have permission to use this command.',
      ephemeral: true,
    });
    return;
  }

  const targetUser = interaction.options.getUser('user', true);
  const member = await interaction.guild!.members.fetch(targetUser.id);

  try {
    await member.roles.add(MEMBER_ROLE_ID);
    await interaction.reply({
      content: `✅ Added Active Member role to ${targetUser.tag}`,
      ephemeral: true,
    });
  } catch (error) {
    console.error('Error adding role:', error);
    await interaction.reply({
      content: `❌ Failed to add role to ${targetUser.tag}`,
      ephemeral: true,
    });
  }
}

/**
 * Command: /remove-role (Admin only)
 */
async function handleRemoveRole(interaction: ChatInputCommandInteraction) {
  // Check if user has admin permissions
  if (!isAdmin(interaction)) {
    await interaction.reply({
      content: '❌ You do not have permission to use this command.',
      ephemeral: true,
    });
    return;
  }

  const targetUser = interaction.options.getUser('user', true);
  const member = await interaction.guild!.members.fetch(targetUser.id);

  try {
    await member.roles.remove(MEMBER_ROLE_ID);
    await interaction.reply({
      content: `✅ Removed Active Member role from ${targetUser.tag}`,
      ephemeral: true,
    });
  } catch (error) {
    console.error('Error removing role:', error);
    await interaction.reply({
      content: `❌ Failed to remove role from ${targetUser.tag}`,
      ephemeral: true,
    });
  }
}

/**
 * Check if user is an admin
 */
function isAdmin(interaction: ChatInputCommandInteraction): boolean {
  const member = interaction.member;
  if (!member || !('roles' in member)) return false;

  // Check for admin role or administrator permission
  if (ADMIN_ROLE_ID && member.roles.cache.has(ADMIN_ROLE_ID)) {
    return true;
  }

  if (OFFICER_ROLE_ID && member.roles.cache.has(OFFICER_ROLE_ID)) {
    return true;
  }

  // Check for administrator permission
  if ('permissions' in member && member.permissions.has('Administrator')) {
    return true;
  }

  return false;
}

// Handle errors
client.on(Events.Error, (error) => {
  console.error('Discord client error:', error);
});

process.on('unhandledRejection', (error) => {
  console.error('Unhandled rejection:', error);
});

// Start the bot
client.login(BOT_TOKEN);

console.log('🤖 Starting DIG Discord Bot...');
