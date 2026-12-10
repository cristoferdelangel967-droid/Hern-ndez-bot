// Revela foto, video y audio - fix downloadMediaMessage

const CANAL_JID = "120363412555484914@newsletter";
const CANAL_NOMBRE = "HRZ BOT";

const handler = async (msg, ctx = {}) => {
  const { conn } = ctx;

  // wa o conn, lo que tenga el helper
  const wa =
    (ctx.wa && typeof ctx.wa.downloadContentFromMessage === "function")
      ? ctx.wa
      : (conn && conn.wa && typeof conn.wa.downloadContentFromMessage === "function")
        ? conn.wa
        : (global.wa && typeof global.wa.downloadContentFromMessage === "function")
          ? global.wa
          : null;

  const downloader = conn || wa;

  try {
    if (!downloader) {
      return await conn.sendMessage(
        msg.key.remoteJid,
        { text: "⚠️ Falta el helper de medios. Reinicia el bot." },
        { quoted: msg }
      );
    }

    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quoted) {
      return conn.sendMessage(
        msg.key.remoteJid,
        { text: "❌ *Error:* Responde a una foto, video o audio para revelarlo." },
        { quoted: msg }
      );
    }

    // Desencapsula viewOnce/ephemeral
    const unwrap = (m) => {
      let node = m;
      while (
        node?.viewOnceMessage?.message ||
        node?.viewOnceMessageV2?.message ||
        node?.viewOnceMessageV2Extension?.message ||
        node?.ephemeralMessage?.message
      ) {
        node =
          node.viewOnceMessage?.message ||
          node.viewOnceMessageV2?.message ||
          node.viewOnceMessageV2Extension?.message ||
          node.ephemeralMessage?.message;
      }
      return node;
    };

    const inner = unwrap(quoted);

    let mediaType, mediaMsg;
    if (inner?.imageMessage) {
      mediaType = "image";
      mediaMsg = inner.imageMessage;
    } else if (inner?.videoMessage) {
      mediaType = "video";
      mediaMsg = inner.videoMessage;
    } else if (inner?.audioMessage || inner?.voiceMessage || inner?.pttMessage) {
      mediaType = "audio";
      mediaMsg = inner.audioMessage || inner.voiceMessage || inner.pttMessage;
    } else {
      return conn.sendMessage(
        msg.key.remoteJid,
        { text: "❌ *Error:* Eso no es foto, video ni audio." },
        { quoted: msg }
      );
    }

    await conn.sendMessage(msg.key.remoteJid, { react: { text: "⏳", key: msg.key } });

    // ✅ FIX: Arma un mensaje completo para bajar el medio
    // downloadMediaMessage es el que sí funciona con viewOnce en Baileys nuevo
    let buf = null;

    const fakeMsg = {
      key: msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.key || msg.key,
      message: quoted
    };

    try {
      // Intento 1: downloadMediaMessage (el bueno para viewOnce)
      const fn = downloader.downloadMediaMessage || wa?.downloadMediaMessage || conn?.downloadMediaMessage;
      if (fn) {
        buf = await fn.call(downloader, fakeMsg);
      }
    } catch (e1) {
      console.log("downloadMediaMessage falló, intento 2:", e1.message);
    }

    // Intento 2: downloadContentFromMessage clásico
    if (!buf) {
      const stream = await wa.downloadContentFromMessage(mediaMsg, mediaType);
      buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
    }

    if (!buf || !buf.length) throw new Error("Buffer vacío - no se pudo bajar el medio");

    const contextInfo = {
      isForwarded: true,
      forwardingScore: 999,
      forwardedNewsletterMessageInfo: {
        newsletterJid: CANAL_JID,
        newsletterName: CANAL_NOMBRE,
        serverMessageId: 145
      }
    };

    const credit = "> 🔓 Recuperado por:\n`Hrz Bot`";
    const opts = { mimetype: mediaMsg.mimetype, contextInfo };

    if (mediaType === "image") {
      opts.image = buf;
      opts.caption = credit;
    } else if (mediaType === "video") {
      opts.video = buf;
      opts.caption = credit;
    } else {
      opts.audio = buf;
      opts.ptt = mediaMsg.ptt ?? true;
      if (mediaMsg.seconds) opts.seconds = mediaMsg.seconds;
    }

    await conn.sendMessage(msg.key.remoteJid, opts, { quoted: msg });

    if (mediaType === "audio") {
      await conn.sendMessage(msg.key.remoteJid, { text: credit, contextInfo }, { quoted: msg });
    }

    await conn.sendMessage(msg.key.remoteJid, { react: { text: "✅", key: msg.key } });

  } catch (err) {
    console.error("❌ Error en comando ver:", err);
    await conn.sendMessage(
      msg.key.remoteJid,
      { text: `❌ *Error:* No se pudo revelar.\nMotivo: ${err.message || err}` },
      { quoted: msg }
    );
  }
};

handler.command = ["ver"];
export default handler;