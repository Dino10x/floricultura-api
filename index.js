// ============================================================
// API da Floricultura - Atividade Final de Desenvolvimento WEB
// Base: código trabalhado em aula (Node.js + Express)
// Dados salvos em arquivos JSON na pasta data/
// ============================================================
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const NOME_PROJETO = 'Floricultura Pétala Viva - Grupo 01'; // <-- TROQUE pelo nome do seu grupo
const app = express();
const port = 3000;

const caminhoFlores = path.join(__dirname, 'data', 'flores.json');
const caminhoUsuarios = path.join(__dirname, 'data', 'usuarios.json');

// ---------- Funções auxiliares ----------
// Lemos o arquivo a cada requisição (e não com require) para sempre ter o dado atualizado
const lerJSON = (caminho) => JSON.parse(fs.readFileSync(caminho, 'utf-8'));
const salvarJSON = (caminho, dados) =>
    fs.writeFileSync(caminho, JSON.stringify(dados, null, 2), 'utf-8');
const proximoId = (lista) =>
    lista.length > 0 ? Math.max(...lista.map((i) => i.id || 0)) + 1 : 1;

// ============================================================
// MIDDLEWARES GLOBAIS
// ============================================================
app.use(cors());
app.use(express.json());

// Log global: nome do projeto/grupo, horário, método e rota
app.use((req, res, next) => {
    const horario = new Date().toLocaleString('pt-BR');
    console.log(`[${NOME_PROJETO}] ${horario} | ${req.method} ${req.originalUrl}`);
    next();
});

// Serve o front-end simples (frontend/index.html) em http://localhost:3000
app.use(express.static(path.join(__dirname, 'frontend')));

// ============================================================
// MIDDLEWARES DE ROTA
// ============================================================

// Confere se o arquivo JSON existe no disco (500 se não existir)
const verificarArquivo = (caminho) => (req, res, next) => {
    if (!fs.existsSync(caminho)) {
        return res.status(500).json({ erro: 'Arquivo de dados não encontrado no servidor.' });
    }
    next();
};

// Bloqueia IDs que não sejam numéricos (400)
const validarId = (req, res, next) => {
    if (!/^\d+$/.test(req.params.id)) {
        return res.status(400).json({ erro: 'ID inválido. Use apenas números.' });
    }
    next();
};

// Validação padrão da flor: nome preenchido e preço > 0 (400)
const validarFlor = (req, res, next) => {
    const { nome, preco } = req.body || {};
    if (typeof nome !== 'string' || nome.trim() === '') {
        return res.status(400).json({ erro: 'Nome é obrigatório' });
    }
    if (typeof preco !== 'number' || preco <= 0) {
        return res.status(400).json({ erro: 'Preço inválido: informe um número maior que 0' });
    }
    next();
};

// REGRA DE NEGÓCIO DO TEMA (floricultura):
//  - a ocasião precisa ser uma das ocasiões que a loja atende;
//  - flor é perecível: a durabilidade deve ser um número inteiro de 1 a 30 dias.
const OCASIOES_VALIDAS = ['aniversario', 'casamento', 'namorados', 'maes', 'funeral', 'decoracao'];
const validarRegraFloricultura = (req, res, next) => {
    const { ocasiao, diasDurabilidade } = req.body || {};

    if (!OCASIOES_VALIDAS.includes(ocasiao)) {
        return res.status(400).json({
            erro: `Ocasião inválida. Use uma destas: ${OCASIOES_VALIDAS.join(', ')}.`,
        });
    }
    if (!Number.isInteger(diasDurabilidade) || diasDurabilidade < 1 || diasDurabilidade > 30) {
        return res.status(400).json({
            erro: 'Durabilidade inválida: flores duram de 1 a 30 dias (número inteiro).',
        });
    }
    next();
};

// Usuário: campos obrigatórios, "@" no e-mail e senha com 4+ caracteres (400)
const validarUsuario = (req, res, next) => {
    const { nome, email, senha } = req.body || {};

    if (!nome || !email || !senha) {
        return res.status(400).json({ erro: 'Nome, e-mail e senha são obrigatórios' });
    }
    if (!String(email).includes('@')) {
        return res.status(400).json({ erro: 'E-mail inválido: falta o @' });
    }
    if (String(senha).length < 4) {
        return res.status(400).json({ erro: 'A senha deve ter pelo menos 4 caracteres' });
    }
    next();
};

// Login: exige email e senha no corpo (400)
const validarLogin = (req, res, next) => {
    const { email, senha } = req.body || {};
    if (!email || !senha) {
        return res.status(400).json({ erro: 'E-mail e senha são obrigatórios' });
    }
    next();
};

// ============================================================
// ROTAS - FLORES
// ============================================================

// LISTAR todas as flores
app.get('/flores', verificarArquivo(caminhoFlores), (req, res) => {
    res.status(200).json(lerJSON(caminhoFlores));
});

// BUSCAR flor por ID
app.get('/flores/:id', validarId, (req, res) => {
    const flor = lerJSON(caminhoFlores).find((f) => f.id === Number(req.params.id));
    if (!flor) {
        return res.status(404).json({ erro: 'Flor não encontrada' });
    }
    res.status(200).json(flor);
});

// Monta o objeto da flor só com os campos permitidos (ignora lixo enviado no body)
const montarFlor = (id, body) => ({
    id,
    nome: body.nome.trim(),
    preco: body.preco,
    ocasiao: body.ocasiao,
    diasDurabilidade: body.diasDurabilidade,
    descricao: typeof body.descricao === 'string' ? body.descricao.trim() : '',
});

// CADASTRAR flor (id automático)
app.post('/flores', validarFlor, validarRegraFloricultura, (req, res) => {
    const flores = lerJSON(caminhoFlores);
    const novaFlor = montarFlor(proximoId(flores), req.body);

    flores.push(novaFlor);
    salvarJSON(caminhoFlores, flores);

    res.status(201).json({ mensagem: 'Flor cadastrada!', flor: novaFlor });
});

// EDITAR flor
app.put('/flores/:id', validarId, validarFlor, validarRegraFloricultura, (req, res) => {
    const idBuscado = Number(req.params.id);
    const flores = lerJSON(caminhoFlores);
    const index = flores.findIndex((f) => f.id === idBuscado);

    if (index === -1) {
        return res.status(404).json({ erro: 'Flor não encontrada' });
    }

    flores[index] = montarFlor(idBuscado, req.body);
    salvarJSON(caminhoFlores, flores);

    res.status(200).json({ mensagem: 'Flor atualizada!', flor: flores[index] });
});

// EXCLUIR flor
app.delete('/flores/:id', validarId, (req, res) => {
    const idBuscado = Number(req.params.id);
    const flores = lerJSON(caminhoFlores);
    const index = flores.findIndex((f) => f.id === idBuscado);

    if (index === -1) {
        return res.status(404).json({ erro: 'Flor não encontrada' });
    }

    flores.splice(index, 1);
    salvarJSON(caminhoFlores, flores);

    res.status(204).send();
});

// ============================================================
// ROTAS - USUÁRIOS E LOGIN
// ============================================================

// CADASTRAR usuário
app.post('/usuarios', validarUsuario, (req, res) => {
    const usuarios = lerJSON(caminhoUsuarios);
    const { nome, email, senha } = req.body;

    const jaExiste = usuarios.some((u) => u.email.toLowerCase() === email.toLowerCase());
    if (jaExiste) {
        return res.status(409).json({ erro: 'E-mail já cadastrado' });
    }

    const id = proximoId(usuarios);
    usuarios.push({ id, nome, email, senha });
    salvarJSON(caminhoUsuarios, usuarios);

    // regra de ouro: a senha nunca volta na resposta
    res.status(201).json({ mensagem: 'Usuário cadastrado!', usuario: { id, nome, email } });
});

// LOGIN
app.post('/login', validarLogin, (req, res) => {
    const { email, senha } = req.body;

    const usuario = lerJSON(caminhoUsuarios).find(
        (u) => u.email.toLowerCase() === email.toLowerCase() && String(u.senha) === String(senha)
    );

    if (!usuario) {
        return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
    }

    // token simples (didático): em produção usaríamos JWT
    res.status(200).json({
        mensagem: `Bem-vindo(a), ${usuario.nome}!`,
        token: `token-flor-${usuario.id}`,
        usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email },
    });
});

// ============================================================
// TRATAMENTO DE ERROS
// ============================================================
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ erro: 'JSON inválido no corpo da requisição.' });
    }
    console.error(err);
    res.status(500).json({ erro: 'Erro interno no servidor.' });
});

app.listen(port, () => {
    console.log(`[${NOME_PROJETO}] Servidor rodando em http://localhost:${port}`);
});
