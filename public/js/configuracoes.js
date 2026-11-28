import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase, ref, get, set } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

// Configuracao publica do aplicativo web Firebase (nao incluir senha administrativa aqui).
const firebaseConfig = {
  apiKey: "AIzaSyAVZ54IvjMVxydNMszFw06oFEfcRAtDbB0",
  authDomain: "sitio-4-irmaos.firebaseapp.com",
  databaseURL: "https://sitio-4-irmaos-default-rtdb.firebaseio.com",
  projectId: "sitio-4-irmaos",
  storageBucket: "sitio-4-irmaos.firebasestorage.app",
  messagingSenderId: "638501718411",
  appId: "1:638501718411:web:66ac7d32da48f5f85b078e"
};

// UID administrativo que ja possui permissao de escrita no historico pelas regras atuais.
const UID_ADMIN = "05A7NtRNbJXLvSIOj2hLGVBPrUs1";
const app = initializeApp(firebaseConfig, "configuracoesCaixas");
const db = getDatabase(app);
const auth = getAuth(app);
const $ = (id) => document.getElementById(id);
let usuarioAutorizado = false;

const padrao = {
  caixa1: { capacidade_litros: 500, distancia_cheia_cm: 20, distancia_vazia_cm: 100 },
  caixa2: { capacidade_litros: 500, distancia_cheia_cm: 20, distancia_vazia_cm: 100 },
  caixa3: { capacidade_litros: 1000, distancia_cheia_cm: 20, distancia_vazia_cm: 100 }
};

function mostrarMensagem(texto, tipo = "ok") {
  const el = $("mensagem");
  el.textContent = texto;
  el.className = `config-status ${tipo}`;
}

function limparMensagem() {
  const el = $("mensagem");
  el.textContent = "";
  el.className = "config-status";
}

function preencherFormulario(config) {
  for (let n = 1; n <= 3; n++) {
    const chave = `caixa${n}`;
    const item = config?.[chave] || padrao[chave];
    $(`c${n}-cap`).value = item.capacidade_litros ?? padrao[chave].capacidade_litros;
    $(`c${n}-cheia`).value = item.distancia_cheia_cm ?? padrao[chave].distancia_cheia_cm;
    $(`c${n}-vazia`).value = item.distancia_vazia_cm ?? padrao[chave].distancia_vazia_cm;
  }
}

async function carregarConfiguracoes() {
  try {
    const snapshot = await get(ref(db, "configuracoes/caixas"));
    preencherFormulario(snapshot.exists() ? snapshot.val() : padrao);
    mostrarMensagem(snapshot.exists()
      ? "Configurações carregadas do Firebase."
      : "Ainda não há configurações salvas. Os valores exibidos são os padrões atuais do firmware.");
  } catch (erro) {
    console.error("Falha ao carregar configurações:", erro);
    mostrarMensagem("Não foi possível ler as configurações. Confira a conexão e as regras do Firebase.", "error");
  }
}

$("form-login").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  limparMensagem();
  const botao = $("entrar");
  botao.disabled = true;
  try {
    const credencial = await signInWithEmailAndPassword(auth, $("email-admin").value.trim(), $("senha-admin").value);
    if (credencial.user.uid !== UID_ADMIN) {
      await signOut(auth);
      throw new Error("Esta conta não é a conta administrativa autorizada para configurar as caixas.");
    }
    usuarioAutorizado = true;
    $("cartao-login").style.display = "none";
    $("painel-config").style.display = "block";
    $("botao-sair").style.display = "inline-block";
    await carregarConfiguracoes();
  } catch (erro) {
    console.error("Falha no login administrativo:", erro);
    mostrarMensagem(erro.message || "Falha ao entrar. Confira o e-mail e a senha.", "error");
  } finally {
    botao.disabled = false;
  }
});

$("form-config").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  limparMensagem();
  if (!usuarioAutorizado || auth.currentUser?.uid !== UID_ADMIN) {
    mostrarMensagem("Entre novamente com a conta administrativa autorizada.", "error");
    return;
  }

  const configuracoes = {};
  for (let n = 1; n <= 3; n++) {
    const capacidade = Number($(`c${n}-cap`).value);
    const cheia = Number($(`c${n}-cheia`).value);
    const vazia = Number($(`c${n}-vazia`).value);
    if (!Number.isFinite(capacidade) || capacidade < 1 || capacidade > 50000 ||
        !Number.isFinite(cheia) || cheia < 1 || cheia > 450 ||
        !Number.isFinite(vazia) || vazia > 500 || vazia <= cheia + 5) {
      mostrarMensagem(`Confira os valores da Caixa ${n}. A distância de vazia precisa ser pelo menos 5 cm maior que a de cheia.`, "error");
      return;
    }
    configuracoes[`caixa${n}`] = {
      capacidade_litros: capacidade,
      distancia_cheia_cm: cheia,
      distancia_vazia_cm: vazia
    };
  }

  const botao = $("salvar");
  botao.disabled = true;
  botao.textContent = "Salvando...";
  try {
    await set(ref(db, "configuracoes/caixas"), configuracoes);
    mostrarMensagem("Configurações salvas no Firebase. O ESP32 deve buscá-las em até 30 segundos; acompanhe o Monitor Serial na primeira atualização.");
  } catch (erro) {
    console.error("Falha ao salvar configurações:", erro);
    mostrarMensagem("Não foi possível salvar. Verifique se as regras do Firebase autorizam o UID administrativo.", "error");
  } finally {
    botao.disabled = false;
    botao.textContent = "Salvar configurações";
  }
});

$("botao-sair").addEventListener("click", async () => {
  await signOut(auth);
  usuarioAutorizado = false;
  $("painel-config").style.display = "none";
  $("cartao-login").style.display = "block";
  $("botao-sair").style.display = "none";
  $("senha-admin").value = "";
  mostrarMensagem("Você saiu da conta administrativa.");
});

onAuthStateChanged(auth, async (usuario) => {
  // Nao restaura acesso apenas porque havia uma sessao antiga: confirma o UID permitido.
  if (usuario && usuario.uid === UID_ADMIN) {
    usuarioAutorizado = true;
    $("cartao-login").style.display = "none";
    $("painel-config").style.display = "block";
    $("botao-sair").style.display = "inline-block";
    await carregarConfiguracoes();
  } else {
    usuarioAutorizado = false;
    $("painel-config").style.display = "none";
    $("cartao-login").style.display = "block";
    $("botao-sair").style.display = "none";
  }
});
