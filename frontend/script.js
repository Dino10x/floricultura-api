// Front-end simples da Floricultura (consome a API em http://localhost:3000)
const API = 'http://localhost:3000';

const NOMES_OCASIAO = {
    aniversario: 'Aniversário', casamento: 'Casamento', namorados: 'Dia dos Namorados',
    maes: 'Dia das Mães', funeral: 'Funeral', decoracao: 'Decoração',
};

// ---------- utilidades ----------
function mostrarMensagem(elemento, texto, ok) {
    elemento.textContent = texto;
    elemento.className = 'msg ' + (ok ? 'ok' : 'erro');
}

// cria elementos usando textContent (evita injetar HTML vindo da API)
function criar(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
}

async function chamarApi(caminho, opcoes) {
    const resposta = await fetch(API + caminho, opcoes);
    const dados = resposta.status === 204 ? {} : await resposta.json();
    return { resposta, dados };
}

const json = (metodo, corpo) => ({
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
});

// ---------- abas ----------
document.querySelectorAll('.aba').forEach((aba) => {
    aba.addEventListener('click', () => {
        document.querySelectorAll('.aba').forEach((a) => a.classList.toggle('ativa', a === aba));
        document.querySelectorAll('[data-painel]').forEach((f) => {
            f.hidden = f.dataset.painel !== aba.dataset.alvo;
        });
    });
});

// ---------- catálogo ----------
const catalogo = document.getElementById('catalogo');
const msgCatalogo = document.getElementById('msg-catalogo');

async function carregarFlores() {
    try {
        const { resposta, dados } = await chamarApi('/flores');
        if (!resposta.ok) return mostrarMensagem(msgCatalogo, dados.erro, false);

        catalogo.replaceChildren();
        msgCatalogo.textContent = '';
        if (dados.length === 0) {
            return mostrarMensagem(msgCatalogo, 'Nenhuma flor cadastrada. Use o painel ao lado para cadastrar a primeira.', true);
        }
        dados.forEach((flor) => catalogo.appendChild(montarCartao(flor)));
    } catch (e) {
        mostrarMensagem(msgCatalogo, 'Não foi possível falar com a API. O servidor está rodando (npm start)?', false);
    }
}

function montarCartao(flor) {
    const cartao = criar('article', 'cartao');
    cartao.appendChild(criar('h3', '', flor.nome));
    cartao.appendChild(criar('span', 'preco', 'R$ ' + flor.preco.toFixed(2).replace('.', ',')));
    cartao.appendChild(criar('p', 'detalhes',
        `${NOMES_OCASIAO[flor.ocasiao] || flor.ocasiao} - dura ${flor.diasDurabilidade} dia(s)`));
    cartao.appendChild(criar('p', 'descricao', flor.descricao || 'Sem descrição.'));

    const acoes = criar('div', 'acoes');
    const editar = criar('button', 'secundario', 'Editar');
    editar.type = 'button';
    editar.addEventListener('click', () => iniciarEdicao(flor));
    const excluir = criar('button', 'perigo', 'Excluir');
    excluir.type = 'button';
    excluir.addEventListener('click', () => excluirFlor(flor));
    acoes.append(editar, excluir);
    cartao.appendChild(acoes);
    return cartao;
}

async function excluirFlor(flor) {
    if (!confirm(`Excluir "${flor.nome}"?`)) return;
    const { resposta, dados } = await chamarApi(`/flores/${flor.id}`, { method: 'DELETE' });
    if (!resposta.ok) return mostrarMensagem(msgCatalogo, dados.erro, false);
    mostrarMensagem(msgCatalogo, `"${flor.nome}" excluída.`, true);
    carregarFlores();
}

// ---------- cadastro / edição de flor ----------
const formFlor = document.getElementById('form-flor');
const msgFlor = document.getElementById('msg-flor');
const btnCancelar = document.getElementById('btn-cancelar');

function iniciarEdicao(flor) {
    document.querySelector('.aba[data-alvo="painel-flor"]').click();
    document.getElementById('flor-id').value = flor.id;
    document.getElementById('flor-nome').value = flor.nome;
    document.getElementById('flor-preco').value = flor.preco;
    document.getElementById('flor-ocasiao').value = flor.ocasiao;
    document.getElementById('flor-durabilidade').value = flor.diasDurabilidade;
    document.getElementById('flor-descricao').value = flor.descricao || '';
    document.getElementById('titulo-form-flor').textContent = `Editar flor #${flor.id}`;
    document.getElementById('btn-salvar-flor').textContent = 'Salvar alterações';
    btnCancelar.hidden = false;
    msgFlor.textContent = '';
    document.getElementById('flor-nome').focus();
}

function sairDaEdicao() {
    formFlor.reset();
    document.getElementById('flor-id').value = '';
    document.getElementById('titulo-form-flor').textContent = 'Cadastrar flor';
    document.getElementById('btn-salvar-flor').textContent = 'Cadastrar flor';
    btnCancelar.hidden = true;
}
btnCancelar.addEventListener('click', () => { sairDaEdicao(); msgFlor.textContent = ''; });

formFlor.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const id = document.getElementById('flor-id').value;
    const corpo = {
        nome: document.getElementById('flor-nome').value,
        preco: parseFloat(document.getElementById('flor-preco').value),
        ocasiao: document.getElementById('flor-ocasiao').value,
        diasDurabilidade: parseInt(document.getElementById('flor-durabilidade').value, 10),
        descricao: document.getElementById('flor-descricao').value,
    };

    const { resposta, dados } = id
        ? await chamarApi(`/flores/${id}`, json('PUT', corpo))
        : await chamarApi('/flores', json('POST', corpo));

    if (!resposta.ok) return mostrarMensagem(msgFlor, dados.erro, false);

    mostrarMensagem(msgFlor, dados.mensagem, true);
    sairDaEdicao();
    carregarFlores();
});

// ---------- usuários e login ----------
const sessao = document.getElementById('sessao');

function atualizarSessao() {
    const nome = localStorage.getItem('nomeUsuario');
    sessao.textContent = nome ? `Logado como ${nome}` : 'Você não está logado.';
}

document.getElementById('form-usuario').addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const msg = document.getElementById('msg-usuario');
    const { resposta, dados } = await chamarApi('/usuarios', json('POST', {
        nome: document.getElementById('usuario-nome').value,
        email: document.getElementById('usuario-email').value,
        senha: document.getElementById('usuario-senha').value,
    }));
    if (!resposta.ok) return mostrarMensagem(msg, dados.erro, false);
    mostrarMensagem(msg, dados.mensagem + ' Agora é só entrar.', true);
    evento.target.reset();
});

document.getElementById('form-login').addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const msg = document.getElementById('msg-login');
    const { resposta, dados } = await chamarApi('/login', json('POST', {
        email: document.getElementById('login-email').value,
        senha: document.getElementById('login-senha').value,
    }));
    if (!resposta.ok) return mostrarMensagem(msg, dados.erro, false);
    localStorage.setItem('token', dados.token);
    localStorage.setItem('nomeUsuario', dados.usuario.nome);
    mostrarMensagem(msg, dados.mensagem, true);
    evento.target.reset();
    atualizarSessao();
});

document.getElementById('btn-sair').addEventListener('click', () => {
    localStorage.removeItem('token');
    localStorage.removeItem('nomeUsuario');
    mostrarMensagem(document.getElementById('msg-login'), 'Você saiu.', true);
    atualizarSessao();
});

atualizarSessao();
carregarFlores();
