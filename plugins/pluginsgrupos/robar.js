// .wm - cambia el nombre de abajo del sticker (pack y autor)
// Responde a un sticker con .wm Pack | Autor

import { Sticker, StickerTypes } from 'wa-sticker-formatter';

const CANAL_JID = "120363412555484914@newsletter";
const CANAL_NOMBRE = "HRZ BOT";

const handler = async (msg, { conn, text, usedPrefix, command }) => {
  try {
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const ctxInfo = msg.message?.extendedTextMessage?.contextInfo;

    // Puede ser sticker, foto o video
    const isSticker = !!quoted?.stickerMessage;
    const isImage = !!quoted?.imageMessage;
    const isVideo = !!quoted?.videoMessage;

    if (!isSticker && !isImage && !isVideo) {
      return conn.sendMessage(msg.key.remoteJid, {
        text: `❌ *Responde a un sticker, foto o video.*\n\nEjemplos:\n${usedPrefix + command}\n${usedPrefix + command} Mi Pack | HRZ BOT\n${usedPrefix + command} HRZ BOT`
      }, { quoted: msg });
    }

    // Nombre de abajo - por defecto tu bot
    let packName = "HRZ BOT";
    let authorName = "HRZ BOT";

    if (text?.trim()) {
      const parts = text.split("|");
      if (parts[0]?.trim()) packName = parts[0].trim().slice(0, 30);
      if (parts[1]?.trim()) authorName = parts[1].trim().slice(0, 30);
      else if (parts[0]?.trim()) authorName = parts[0].trim().slice(0, 30);
    }

    await conn.sendMessage(msg.key.remoteJid, { react: { text: "⏳", key: msg.key } });

    // Baja el archivo original
    const fakeMsg = {
      key: {
        remoteJid: msg.key.remoteJid,
        id: ctxInfo?.stanzaId || msg.key.id,
        participant: ctxInfo?.participant || msg.key.participant
      },
      message: quoted
    };

    let buf = null;
    try {
      buf = await conn.downloadMediaMessage(fakeMsg);
    } catch (e) {
      const wa = conn.wa || global.wa;
      const mediaMsg = quoted.stickerMessage || quoted.imageMessage || quoted.videoMessage;
      const type = isSticker ? "sticker" : isImage ? "image" : "video";
      const stream = await wa.downloadContentFromMessage(mediaMsg, type);
      buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
    }

    if (!buf?.length) throw new Error("No se pudo bajar el archivo");

    // ✅ Aquí se cambia el nombre de abajo de verdad, se re-escribe el sticker
    const sticker = new Sticker(buf, {
      pack: packName,
      author: authorName,
      type: StickerTypes.FULL,
      quality: 100
    });

    const stickerBuf = await sticker.toBuffer();

    const contextInfo = {
      isForwarded: true,
      forwardingScore: 999,
      forwardedNewsletterMessageInfo: {
        newsletterJid: CANAL_JID,
        newsletterName: CANAL_NOMBRE,
        serverMessageId: 145
      }
    };

    await conn.sendMessage(msg.key.remoteJid, {
      sticker: stickerBuf,
      contextInfo
    }, { quoted: msg });

    await conn.sendMessage(msg.key.remoteJid, { react: { text: "✅", key: msg.key } });

  } catch (err) {
    console.error("❌ Error en .wm:", err);
    await conn.sendMessage(msg.key.remoteJid, {
      text: `❌ *No se pudo cambiar el wm.*\nMotivo: ${err.message || err}\n\nSi dice "Cannot find module 'wa-sticker-formatter'", ve a la Console y pon:\n\`npm install wa-sticker-formatter\``
    }, { quoted: msg });
  }
};

handler.command = ["wm", "watermark", "wmsticker"];
handler.help = ["wm"];
handler.tags = ["sticker"];
export default handler;