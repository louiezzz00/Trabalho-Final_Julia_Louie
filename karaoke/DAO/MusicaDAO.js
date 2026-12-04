// karaoke/DAO/MusicaDAO.js
// Camada de Acesso a Dados (Data Access Object - DAO) — agora com o Supabase.
// Os métodos têm os MESMOS nomes da Atividade 5. O que mudou:
//   1. todos são async (falar com a nuvem leva tempo);
//   2. os dados vêm do banco, não de um array.

const supabase = require('../../supabaseClient');
const { Musica } = require('../musica');
const { Parte } = require('../parte');
const { Artista } = require('../artista');
const artistaDAO = require('./ArtistaDAO');
const parteDAO = require('./ParteDAO');

// Colunas que toda consulta de música traz.
// "artista:artistas(id, nome)" = siga a chave estrangeira artista_id até a
// tabela artistas e traga id e nome, com o apelido "artista".
const COLUNAS_MUSICA = 'id, nome, artista:artistas(id, nome)';

class MusicaDAO {

    // Mapeamento: linha do banco → objeto Musica, com um Artista dentro
    _paraMusica(linha) {
        const artista = new Artista(linha.artista.nome, linha.artista.id);
        return new Musica(linha.nome, artista, linha.id);
    }

    // Retorna todas as músicas (sem as partes, só a quantidade de cada uma)
    async listarTodas() {
        const { data, error } = await supabase
            .from('musicas')
            .select(COLUNAS_MUSICA + ', partes(count)')   // o banco conta as partes
            .order('id');

        if (error) throw new Error('Erro ao listar músicas: ' + error.message);

        return data.map(linha => {
            const musica = this._paraMusica(linha);
            musica.totalPartes = linha.partes[0]?.count ?? 0;
            return musica;
        });
    }

    // Busca uma música pelo ID, com artista e partes — ou null, se não existir
    async buscarPorId(id) {
        // "/api/musicas/abc" vira NaN: nem pergunta ao banco, a música não existe
        if (!Number.isInteger(id)) return null;

        const { data, error } = await supabase
            .from('musicas')
            .select(COLUNAS_MUSICA)
            .eq('id', id)
            .maybeSingle();

        if (error) throw new Error('Erro ao buscar música: ' + error.message);
        if (!data) return null;

        const musica = this._paraMusica(data);

        // As partes moram em outra tabela — quem sabe buscá-las é o ParteDAO
        musica.partes = await parteDAO.listarPorMusica(id);
        return musica;
    }

    // Insere uma nova música e retorna o objeto criado (com ID gerado pelo banco).
    // O artista chega como TEXTO, igual à Atividade 5: se não existir, é criado.
    async inserir(nome, nomeArtista) {
        const artista = await artistaDAO.buscarOuCriar(nomeArtista);

        const { data, error } = await supabase
            .from('musicas')
            .insert({ nome: nome, artista_id: artista.id })
            .select('id, nome')
            .single();

        if (error) throw new Error('Erro ao inserir música: ' + error.message);

        return new Musica(data.nome, artista, data.id);
    }

    // Adiciona uma Parte a uma música existente (retorna true/false, como antes)
    async adicionarPartes(idMusica, parte) {
        if (!(parte instanceof Parte)) return false;

        return Boolean(await parteDAO.inserir(idMusica, parte));
    }

    // Atualiza nome e artista de uma música existente
    async atualizar(id, nome, nomeArtista) {
        const { data: existente, error: erroBusca } = await supabase
            .from('musicas')
            .select('id')
            .eq('id', id)
            .maybeSingle();
        if (erroBusca) throw new Error('Erro ao buscar música: ' + erroBusca.message);
        if (!existente) return null;

        const artista = await artistaDAO.buscarOuCriar(nomeArtista);

        const { data, error } = await supabase
            .from('musicas')
            .update({ nome: nome, artista_id: artista.id })
            .eq('id', id)
            .select(COLUNAS_MUSICA + ', partes(id, ordem, letra, tempo_espera, tag)')
            .order('ordem', { referencedTable: 'partes' })
            .maybeSingle();

        if (error) throw new Error('Erro ao atualizar música: ' + error.message);

        if (!data) return null;

        const musica = this._paraMusica(data);
        musica.partes = data.partes.map(linha => parteDAO.paraParte(linha));
        return musica;
    }

    // Remove uma música pelo ID e retorna a música removida (ou null)
    async remover(id) {
        const musica = await this.buscarPorId(id);
        if (!musica) return null;

        // As partes somem junto: "on delete cascade" na tabela partes
        const { data, error } = await supabase
            .from('musicas')
            .delete()
            .eq('id', id)
            .select('id')
            .maybeSingle();

        if (error) throw new Error('Erro ao remover música: ' + error.message);

        return data ? musica : null;
    }

    // Desafio Extra 7.7: Obter uma música aleatória
    async obterAleatoria() {
        const musicas = await this.listarTodas();
        if (musicas.length === 0) return null;

        const indiceAleatorio = Math.floor(Math.random() * musicas.length);
        return this.buscarPorId(musicas[indiceAleatorio].id);
    }
}

// Exporta uma INSTÂNCIA única (Padrão Singleton)
module.exports = new MusicaDAO();
