require('dotenv').config();
const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const config = require('./config.json');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent // necessário para ler o conteúdo da primeira mensagem
  ]
});

client.once('ready', () => {
  console.log(`🤖 ${client.user.tag} está online e pronto para encaminhar posts!`);
});

// Evento disparado quando um novo post (thread) é criado em um canal de fórum
client.on('threadCreate', async (thread) => {
  // Verifica se o thread pertence a algum fórum monitorado
  const parentId = thread.parentId;
  if (!parentId) return;

  let tipo = null;
  let destChannelId = null;

  if (parentId === config.source.reportBugs) {
    tipo = '🐛 Bug';
    destChannelId = config.dest.reportBugs;
  } else if (parentId === config.source.suggestions) {
    tipo = '💡 Sugestão';
    destChannelId = config.dest.suggestions;
  } else {
    // Não é um fórum monitorado, ignore
    return;
  }

  try {
    // Pega a mensagem inicial (a descrição do post)
    const starterMessage = await thread.fetchStarterMessage();
    if (!starterMessage) return;

    const titulo = thread.name;
    const descricao = starterMessage.content || '*Sem descrição*';
    const link = thread.url;

    // Busca o canal de texto de destino no servidor 2
    const destChannel = await client.channels.fetch(destChannelId);
    if (!destChannel || !destChannel.isTextBased()) {
      console.error('❌ Canal de destino não encontrado ou não é um canal de texto.');
      return;
    }

    // Cria uma embed bonita com as informações
    const embed = new EmbedBuilder()
      .setColor(tipo.includes('Bug') ? 0xff0000 : 0x00ff00) // vermelho p/ bugs, verde p/ sugestões
      .setTitle(`📢 Novo ${tipo}`)
      .addFields(
        { name: '📌 Título', value: titulo },
        { name: '📝 Descrição', value: descricao.length > 1024 ? descricao.slice(0, 1021) + '...' : descricao },
        { name: '🔗 Link do post', value: `[Clique aqui](${link})` }
      )
      .setTimestamp()
      .setFooter({ text: 'Lethal Bot • Encaminhamento automático' });

    // Envia a embed no canal de destino
    await destChannel.send({ embeds: [embed] });
    console.log(`✅ Post "${titulo}" encaminhado para o canal de ${tipo}.`);
  } catch (error) {
    console.error('❌ Erro ao encaminhar o post:', error);
  }
});

// Tratamento de erros não capturados
process.on('unhandledRejection', (error) => {
  console.error('Erro não tratado:', error);
});

client.login(process.env.TOKEN);