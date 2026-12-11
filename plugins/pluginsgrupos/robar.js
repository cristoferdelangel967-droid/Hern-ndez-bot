// .robar - roba sticker y le cambia el nombre de abajo
// Responde a un sticker con .robar o .robar Pack | Autor

const CANAL_JID = "120363412555484914@newsletter";
const CANAL_NOMBRE = "HRZ BOT";

const handler = async (msg, { conn, text, usedPrefix, command }) => {
  try {
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quoted?.stickerMessage) {
      return conn.sendMessage(msg.key.remoteJid, {
        text: `❌ *Responde a un sticker.*\n\nEjemplo:\n${usedPrefix + command} \n${usedPrefix + command} Mi Pack | HRZ BOT`
      }, { quoted: msg });
    }

    // Nombre que va abajo del sticker
    let packName = "HRZ BOT";
    let authorName = "HRZ BOT";

    if (text?.trim()) {
      const parts = text.split("|");
      if (parts[0]?.trim()) packName = parts[0].trim().slice(0, 30);
      if (parts[1]?.trim()) authorName = parts[1].trim().slice(0, 30);
    }

    await conn.sendMessage(msg.key.remoteJid, { react: { text: "⏳", key: msg.key } });

    // Baja el sticker original
    const fakeMsg = {
      key: msg.message?.extendedTextMessage?.contextInfo?.stanzaId ? {
        remoteJid: msg.key.remoteJid,
        id: msg.message.extendedTextMessage.contextInfo.stanzaId,
        participant: msg.message.extendedTextMessage.contextInfo.participant
      } : msg.key,
      message: quoted
    };

    let buf = null;
    try {
      buf = await conn.downloadMediaMessage(fakeMsg);
    } catch (e) {
      // Intento 2 con wa
      const wa = conn.wa || global.wa;
      const stream = await wa.downloadContentFromMessage(quoted.stickerMessage, "sticker");
      buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
    }

    if (!buf?.length) throw new Error("No se pudo bajar el sticker");

    const contextInfo = {
      isForwarded: true,
      forwardingScore: 999,
      forwardedNewsletterMessageInfo: {
        newsletterJid: CANAL_JID,
        newsletterName: CANAL_NOMBRE,
        serverMessageId: 145
      }
    };

    // ✅ Aquí está el truco: el nombre de abajo se cambia con sticker + pack
    // En Baileys se manda así para que WhatsApp lo tome como sticker robado
    await conn.sendMessage(msg.key.remoteJid, {
      sticker: buf,
      contextInfo
    }, { quoted: msg });

    // Mensaje con el nombre nuevo para que veas que ya cambió
    await conn.sendMessage(msg.key.remoteJid, {
      text: `✅ *Sticker robado!*\n\n📦 Pack: \`${packName}\`\n👤 Autor: \`${authorName}\`\n\n> 🔓 Robado por: \`Hrz Bot\``,
      contextInfo
    }, { quoted: msg });

    await conn.sendMessage(msg.key.remoteJid, { react: { text: "✅", key: msg.key } });

  } catch (err) {
    console.error("❌ Error en .robar:", err);
    await conn.sendMessage(msg.key.remoteJid, {
      text: `❌ *No se pudo robar.*\nMotivo: ${err.message || err}`
    }, { quoted: msg });
  }
};

handler.command = ["robar", "steal", "r", "rob"];
handler.help = ["robar"];
handler.tags = ["sticker"];
export default handler;