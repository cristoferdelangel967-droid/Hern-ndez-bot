import { mediaBuffer } from '../../libs/media.js';

const handler = async (msg, { conn }) => {
  const chatId = msg.key.remoteJid;
  const pref = global.prefixes?.[0] || ".";

  // Reacción al iniciar
  await conn.sendMessage(chatId, {
    react: { text: "🧠", key: msg.key }
  });

  const caption = `
*🌐INFORMACIÓN DEL BOT🌐*

💫 *Este es un bot privado en desarrollo.*
Actualmente está en *fase BETA* y *no está disponible al público*.

📌 Puedes usar el comando ${pref}menu para descubrir mis funciones actuales y futuras.

🎬 Para estar al tanto de noticias, actualizaciones y lanzamientos:
🔗 *Sigue el canal de HRZ BOT:*  
https://whatsapp.com/channel/0029VbE5Bgg1t90dxEn8nh2k

╰────────────────╯
`.trim();

  await conn.sendMessage(chatId, {
    image: mediaBuffer('info'),
    caption
  }, { quoted: msg });
};

handler.command = ['info', 'help'];
handler.tags = ['info'];
handler.help = ['info'];
handler.register = true;

export default handler;
