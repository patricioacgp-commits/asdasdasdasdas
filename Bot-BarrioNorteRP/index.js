const { Client, GatewayIntentBits, SlashCommandBuilder, REST, Routes, EmbedBuilder } = require('discord.js');
const axios = require('axios');
const cron = require('node-cron');
const config = require('./config.json');

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

let serverStatus = "OFF";

// ---------------------------
// Registrar comandos
// ---------------------------
const commands = [
  new SlashCommandBuilder()
    .setName('estado')
    .setDescription('Cambia el estado del servidor manualmente')
    .addStringOption(option =>
      option.setName('modo')
        .setDescription('ON u OFF')
        .setRequired(true)
        .addChoices(
          { name: 'ON', value: 'ON' },
          { name: 'OFF', value: 'OFF' }
        )
    )
].map(cmd => cmd.toJSON());

const rest = new REST({ version: '10' }).setToken(config.token);

(async () => {
  try {
    await rest.put(Routes.applicationGuildCommands(client.user?.id || "me", config.guildId), { body: commands });
  } catch (error) {
    console.error(error);
  }
})();

// ---------------------------
// Función para obtener jugadores del servidor
// ---------------------------
async function getPlayerCount() {
  try {
    const response = await axios.get(config.mtaApiUrl);
    return Array.isArray(response.data) ? response.data.length : 0;
  } catch {
    return 0;
  }
}

// ---------------------------
// Actualizar canal y descripción
// ---------------------------
async function updateStatus() {
  const channel = await client.channels.fetch(config.statusChannelId);
  const players = await getPlayerCount();

  const newDesc = `Servidor: ${serverStatus} | Jugadores: ${players}`;
  await client.user.setActivity(newDesc);

  if (channel) {
    const embed = new EmbedBuilder()
      .setTitle("Estado del servidor")
      .setColor(serverStatus === "ON" ? 0x00ff00 : 0xff0000)
      .setDescription(`**Estado:** ${serverStatus}\n**Jugadores:** ${players}`)
      .setTimestamp();
    channel.send({ embeds: [embed] });
  }

  console.log(`[BOT] Estado actualizado: ${newDesc}`);
}

// ---------------------------
// Cada 5 minutos actualiza jugadores
// ---------------------------
cron.schedule('*/5 * * * *', updateStatus);

// ---------------------------
// Evento: Comando /estado
// ---------------------------
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'estado') {
    const modo = interaction.options.getString('modo');
    serverStatus = modo.toUpperCase();
    await updateStatus();
    await interaction.reply(`✅ Estado cambiado a **${modo.toUpperCase()}**.`);
  }
});

// ---------------------------
// Evento: listo
// ---------------------------
client.once('ready', () => {
  console.log(`[BOT] Conectado como ${client.user.tag}`);
  updateStatus();
});

client.login(config.token);
