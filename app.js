// Programação III — IFSul Passo Fundo. Rotas pedem dados ao DAO.
const express = require('express');
const path = require('node:path');
const { Parte } = require('./karaoke/parte');
const parteDAO = require('./karaoke/DAO/ParteDAO');

function criarApp(musicaDAO) {
    const app = express();
    app.use(express.json({ limit: '64kb' }));
    app.use(express.static(path.join(__dirname, 'public')));

    function camposMusica(body) {
        if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
        if (typeof body.nome !== 'string' || typeof body.artista !== 'string') return null;
        const nome = body.nome.trim();
        const artista = body.artista.trim();
        if (!nome || !artista || nome.length > 200 || artista.length > 200) return null;
        return { nome, artista };
    }

    function idValido(id) {
        return Number.isSafeInteger(id) && id > 0;
    }

    app.get('/api/musicas', async (req, res) => {
        const musicas = await musicaDAO.listarTodas();
        res.json(musicas.map(function (musica) {
            return { id: musica.id, nome: musica.nome, artista: musica.artista, totalPartes: musica.totalPartes };
        }));
    });

    app.get('/api/musicas/:id', async (req, res) => {
        const id = Number(req.params.id);
        const musica = idValido(id) ? await musicaDAO.buscarPorId(id) : null;
        if (!musica) return res.status(404).json({ erro: 'Música não encontrada' });
        res.json(musica);
    });

    app.post('/api/musicas', async (req, res) => {
        const campos = camposMusica(req.body);
        if (!campos) return res.status(400).json({ erro: 'Informe nome e artista com 1 a 200 caracteres cada' });
        const musica = await musicaDAO.inserir(campos.nome, campos.artista);
        res.status(201).json(musica);
    });

    app.put('/api/musicas/:id', async (req, res) => {
        const campos = camposMusica(req.body);
        if (!campos) return res.status(400).json({ erro: 'Informe nome e artista com 1 a 200 caracteres cada' });
        const id = Number(req.params.id);
        const musica = idValido(id) ? await musicaDAO.atualizar(id, campos.nome, campos.artista) : null;
        if (!musica) return res.status(404).json({ erro: 'Música não encontrada' });
        res.json(musica);
    });

    app.delete('/api/musicas/:id', async (req, res) => {
        const id = Number(req.params.id);
        const musica = idValido(id) ? await musicaDAO.remover(id) : null;
        if (!musica) return res.status(404).json({ erro: 'Música não encontrada' });
        res.json({ mensagem: 'Música removida', musica });
    });

    // Mantém o ponto de integração de partes já conhecido; não é tarefa do núcleo.
    app.post('/api/musicas/:id/partes', async (req, res) => {
        const letra = typeof req.body?.letra === 'string' ? req.body.letra.trim() : '';
        const tag = typeof req.body?.tag === 'string' ? req.body.tag.trim() : '';
        const tempo = req.body?.tempoEspera;
        if (!letra || letra.length > 5000 || !tag || tag.length > 100
            || !Number.isInteger(tempo) || tempo < 1 || tempo > 2147483647) {
            return res.status(400).json({ erro: 'Informe letra (até 5000 caracteres), etiqueta (até 100) e tempo inteiro de 1 a 2147483647 ms' });
        }
        const id = Number(req.params.id);
        if (!idValido(id) || !await musicaDAO.adicionarPartes(id, new Parte(letra, tempo, tag))) {
            return res.status(404).json({ erro: 'Música não encontrada' });
        }
        const musica = await musicaDAO.buscarPorId(id);
        if (!musica) return res.status(404).json({ erro: 'Música não encontrada' });
        res.status(201).json(musica);
    });

    app.put('/api/partes/:id', async (req, res) => {
    const id = Number(req.params.id);
    const letra = typeof req.body?.letra === 'string'
        ? req.body.letra.trim()
        : '';

    if (!idValido(id) || !letra || letra.length > 5000) {
        return res.status(400).json({
            erro: 'Informe um ID válido e uma letra de até 5000 caracteres.'
        });
    }

    const parte = await parteDAO.atualizar(id, letra);

    if (!parte) {
        return res.status(404).json({
            erro: 'Trecho não encontrado.'
        });
    }

    res.json(parte);
});

    app.use('/api', function (req, res) {
        res.status(404).json({ erro: 'Rota não encontrada' });
    });

    app.use(function (erro, req, res, next) {
        if (res.headersSent) return next(erro);
        if (erro.type === 'entity.parse.failed') {
            return res.status(400).json({ erro: 'JSON inválido no corpo da requisição' });
        }
        if (erro.type === 'entity.too.large') {
            return res.status(413).json({ erro: 'Corpo da requisição muito grande' });
        }
        if (erro.status === 415) {
            return res.status(415).json({ erro: 'Formato ou codificação da requisição não suportado' });
        }
        console.error('Falha na API:', erro.message);
        res.status(500).json({ erro: 'Não foi possível concluir a operação' });
    });
    return app;
}

// Importar criarApp nos testes não inicia servidor nem conecta ao banco.
if (require.main === module) {
    const musicaDAO = require('./karaoke/DAO/MusicaDAO');
    const app = criarApp(musicaDAO);
    const porta = Number(process.env.PORT || 3000);
    if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
        throw new Error('Configure PORT com um número inteiro entre 1 e 65535');
    }
    app.listen(porta, '0.0.0.0', function () {
        console.log('Karaokê disponível em http://127.0.0.1:' + porta);
    });
}
module.exports = criarApp;
