// Revela foto, video y audio - compatible Baileys ESM/CJS

const CANAL_JID = "120363412555484914@newsletter";
const CANAL_NOMBRE = "HRZ BOT";

const handler = async (msg, ctx = {}) => {
  const { conn } = ctx;

  const wa =
    (ctx.wa && typeof ctx.wa.downloadContentFromMessage === "function")
      ? ctx.wa
      : (conn && conn.wa && typeof conn.wa.downloadContentFromMessage === "function")
        ? conn.wa
        : (global.wa && typeof global.wa.downloadContentFromMessage === "function")
          ? global.wa
          : null;

  try {
    if (!wa) {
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

    const stream = await wa.downloadContentFromMessage(mediaMsg, mediaType);
    let buf = Buffer.alloc(0);
    for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);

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
      { text: "❌ *Error:* Hubo un problema al revelar el archivo." },
      { quoted: msg }
    );
  }
};

handler.command = ["ver"];
export default handler;