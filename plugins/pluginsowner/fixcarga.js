// .fixcarga - arregla el error de .carga sin usar consola
import { exec } from "child_process";

const handler = async (msg, { conn }) => {
  const chat = msg.key.remoteJid;

  await conn.sendMessage(chat, {
    text: "⏳ *Arreglando .carga...*\n\nGuardando tus cambios, actualizando y regresándolos..."
  }, { quoted: msg });

  const cmd = `git stash push -u -m "fixcarga-auto" || true
git pull origin main
git stash pop || true`;

  exec(cmd, async (err, stdout, stderr) => {
    if (err) {
      return conn.sendMessage(chat, {
        text: `❌ *Sigue fallando:*\n${stderr?.slice(0, 1000) || err.message}\n\nMándale \`.fixcarga2\` para forzar.`
      }, { quoted: msg });
    }

    await conn.sendMessage(chat, {
      text: `✅ *Ya quedó arreglado!*\n\nAhora sí puedes usar \`.carga\` normal.\n\n🔄 Reiniciando...`
    }, { quoted: msg });

    setTimeout(() => process.exit(0), 1500);
  });
};

handler.command = ["fixcarga"];
handler.owner = true;
export default handler;