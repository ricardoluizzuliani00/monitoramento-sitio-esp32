// ======================================================
// MODELO DO SEGREDOS.H - SITIO 4 IRMAOS
// Copie este arquivo para "segredos.h" (mesma pasta do .ino)
// e preencha com os seus valores reais.
// O segredos.h esta no .gitignore e NUNCA deve ir para o GitHub.
// ======================================================

#ifndef SEGREDOS_H
#define SEGREDOS_H

// ---------------- WIFI ----------------

struct RedeWiFi {
  const char* ssid;
  const char* senha;
};

const RedeWiFi REDES_WIFI[] = {
  { "NOME_DA_REDE_1", "SENHA_DA_REDE_1" },
  { "NOME_DA_REDE_2", "SENHA_DA_REDE_2" }
};

// ---------------- FIREBASE ----------------

const char* FIREBASE_URL = "https://SEU-PROJETO-default-rtdb.firebaseio.com";

const char* FIREBASE_API_KEY = "SUA_API_KEY_DO_FIREBASE";

const char* FIREBASE_EMAIL = "email-do-esp32@exemplo.com";

const char* FIREBASE_PASSWORD = "SENHA_DO_USUARIO_DO_ESP32";

// ---------------- TELEGRAM ----------------
// Token do bot (BotFather) e o seu chat_id.

const char* TELEGRAM_BOT_TOKEN = "TOKEN_DO_BOT";
const char* TELEGRAM_CHAT_ID = "SEU_CHAT_ID";

#endif
