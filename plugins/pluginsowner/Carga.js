import { exec } from "child_process";

const handler = async (msg, { conn }) => {
  const chat = msg.key.remoteJid;

  await conn.sendMessage(chat, { text: "⏳ *Actualizando bot... guardando tus cambios...*" }, { quoted: msg });

  // ✅ FIX: guarda tus cambios, actualiza, y los regresa
  // Antes era solo "git pull" y por eso tronaba con "local changes would be overwritten"
  const cmd = `
    git fetch origin &&
    git stash push -u -m "carga-auto" || true &&
    git pull origin main &&
    git stash pop || true
  `;

  exec(cmd, async (err, stdout, stderr) => {
    if (err) {
      console.error("Error en .carga:", err);
      return conn.sendMessage(chat, {
        text: `❌ *Error al actualizar:*\n${stderr || err.message}\n\n*Tip:* Si sigue fallando, usa \`.carga2\` para forzar.`
      }, { quoted: msg });
    }

    await conn.sendMessage(chat, {
      text: `✅ *Actualizado con éxito!*\n\n${stdout.slice(0, 1500)}\n\n🔄 Reiniciando...`
    }, { quoted: msg });

    setTimeout(() => process.exit(0), 1500);
  });
};

handler.command = ["carga", "update", "actualizar"];
handler.owner = true;
export default handler;