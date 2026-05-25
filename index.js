const { Client, GatewayIntentBits, Partials, EmbedBuilder, SlashCommandBuilder, REST, Routes } = require('discord.js');

const TOKEN = process.env.TOKEN;
const CLIENT_ID = '1508418782840881172';
const GUILD_ID = '1492290721691078788';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction]
});

const reactionRoles = new Map();

const commands = [
  new SlashCommandBuilder().setName('create-role').setDescription('Create a role')
    .addStringOption(o => o.setName('name').setDescription('Role name').setRequired(true))
    .addStringOption(o => o.setName('color').setDescription('Hex color').setRequired(false)),
  
  new SlashCommandBuilder().setName('add-role').setDescription('Add role to member')
    .addUserOption(o => o.setName('user').setDescription('User').setRequired(true))
    .addRoleOption(o => o.setName('role').setDescription('Role').setRequired(true)),

  new SlashCommandBuilder().setName('create-reaction').setDescription('إنشاء قائمة رياكشن رول')
    .addStringOption(o => o.setName('title').setDescription('عنوان القائمة').setRequired(true))
    .addStringOption(o => o.setName('description').setDescription('وصف القائمة').setRequired(true))
    .addStringOption(o => o.setName('data').setDescription('الصيغة: ايموجي-رولID,ايموجي-رولID').setRequired(true))
];

const rest = new REST({ version: '10' }).setToken(TOKEN);
(async () => {
  try {
    await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
    console.log('Slash commands registered');
  } catch (err) { console.error(err); }
})();

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'create-reaction') {
    const title = interaction.options.getString('title');
    const description = interaction.options.getString('description');
    const data = interaction.options.getString('data');

    const embed = new EmbedBuilder()
      .setTitle(title)
      .setDescription(description)
      .setColor('#0b0f1a');

    const message = await interaction.channel.send({ embeds: [embed] });

    const pairs = data.split(',');
    for (const pair of pairs) {
        const [emoji, roleId] = pair.split('-');
        const cleanRoleId = roleId.trim();
        
        // استخراج الـ ID فقط من الإيموجي (سواء كان مخصص أو عادي)
        const emojiId = emoji.match(/\d+/) ? emoji.match(/\d+/)[0] : emoji.trim();

        try {
            await message.react(emojiId);
            reactionRoles.set(`${message.id}-${emojiId}`, cleanRoleId);
        } catch (e) {
            console.error(`خطأ في الإيموجي ${emojiId}:`, e);
        }
    }
    await interaction.reply({ content: '✅ تم إنشاء القائمة!', ephemeral: true });
  }
});

client.on('messageReactionAdd', async (reaction, user) => {
  if (user.bot) return;
  const emojiKey = reaction.emoji.id || reaction.emoji.name;
  const roleId = reactionRoles.get(`${reaction.message.id}-${emojiKey}`);
  if (roleId) {
    const member = await reaction.message.guild.members.fetch(user.id);
    await member.roles.add(roleId).catch(console.error);
  }
});

client.on('messageReactionRemove', async (reaction, user) => {
  if (user.bot) return;
  const emojiKey = reaction.emoji.id || reaction.emoji.name;
  const roleId = reactionRoles.get(`${reaction.message.id}-${emojiKey}`);
  if (roleId) {
    const member = await reaction.message.guild.members.fetch(user.id);
    await member.roles.remove(roleId).catch(console.error);
  }
});

client.login(TOKEN);