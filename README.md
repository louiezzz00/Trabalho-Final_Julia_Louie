# Karaokê — Projeto Integrador de Programação III

**Instituição:** IFSul — Campus Passo Fundo
**Curso:** Técnico em Informática
**Professor:** Élder F. F. Bernardi
**Tutor:** Prof. Leonardo Constantin

## 1. Apresentação do projeto

O projeto Karaokê foi desenvolvido como parte da atividade integradora da disciplina de Programação III.

O objetivo é criar um sistema que permita consultar músicas cadastradas e acompanhar suas letras divididas em trechos, simulando o funcionamento de um karaokê.

Além da reprodução das letras, o sistema permite cadastrar novas músicas, editar e excluir músicas existentes e adicionar trechos às músicas.

## 2. Objetivos

- Aplicar conhecimentos de programação estudados na disciplina.
- Desenvolver uma aplicação que integre frontend e backend.
- Criar uma API para comunicação entre a interface e o servidor.
- Utilizar um banco de dados para armazenar informações.
- Praticar operações de cadastro, consulta, edição e exclusão (CRUD).
- Compreender a organização de um projeto utilizando Node.js.

## 3. Tecnologias utilizadas

- **HTML:** estrutura da página.
- **CSS:** estilização da interface.
- **JavaScript:** funcionalidades e interações.
- **Node.js:** ambiente de execução do JavaScript no servidor.
- **Express:** criação do servidor e das rotas da API.
- **Supabase:** serviço utilizado para armazenar os dados.
- **Git e GitHub:** versionamento e hospedagem do código.

## 4. Funcionalidades

- Listagem das músicas cadastradas.
- Consulta de músicas por identificador.
- Seleção de músicas para visualizar seus detalhes.
- Reprodução das letras divididas em trechos.
- Cadastro de músicas e artistas.
- Edição de músicas existentes.
- Exclusão de músicas.
- Adição de trechos às músicas selecionadas.
- Exibição de mensagens de sucesso e erro.

## 5. Organização dos arquivos

- `app.js`: configura o servidor Express e define as rotas da API.
- `supabaseClient.js`: realiza a conexão com o Supabase.
- `karaoke/`: contém as classes utilizadas no sistema.
- `karaoke/DAO/`: contém os arquivos responsáveis pelo acesso aos dados.
- `public/`: contém os arquivos HTML, CSS e JavaScript da interface.
- `sql/`: contém scripts de criação, configuração e diagnóstico do banco.
- `testes/`: contém os testes automatizados.
- `package.json`: apresenta as dependências e os comandos do projeto.

## 6. Banco de dados

O sistema utiliza três tabelas principais:

**artistas:** armazena os identificadores e nomes dos artistas.

**musicas:** armazena as músicas e relaciona cada uma a um artista por meio do campo `artista_id`.

**partes:** armazena os trechos das letras, incluindo a ordem de exibição, o conteúdo, a etiqueta e o tempo de espera.

Os relacionamentos permitem que um artista possua várias músicas e que cada música possua vários trechos.

## 7. Funcionamento da aplicação

A interface é responsável por apresentar as informações ao usuário e enviar requisições utilizando `fetch()`.

Essas requisições chegam ao servidor Express, que identifica a operação solicitada, valida os dados e chama os métodos dos DAOs.

Os DAOs são responsáveis por acessar o Supabase e realizar as operações no banco de dados.

Depois da operação, o servidor devolve uma resposta em JSON para a interface, que atualiza as informações apresentadas ao usuário.

## 8. Desenvolvimento do projeto

O desenvolvimento envolveu a construção de uma aplicação de karaokê integrada a uma API e a um banco de dados.

Durante a implementação, houve auxílio externo do Alysson e utilização de diferentes ferramentas de inteligência artificial.

A participação dos integrantes ocorreu em diferentes etapas do trabalho, incluindo atividades de configuração, acompanhamento do desenvolvimento, testes, ajustes e organização do projeto.

Também foi realizado um processo de estudo do código-fonte, com o objetivo de compreender a função dos arquivos, as tecnologias utilizadas e a comunicação entre a interface, a API e o banco de dados.

## 9. Uso de ferramentas de inteligência artificial

Durante o desenvolvimento do projeto, foram utilizadas diferentes ferramentas de inteligência artificial como apoio ao processo de implementação. Posteriormente, a inteligência artificial também foi utilizada como apoio ao estudo do projeto.

A utilização dessas ferramentas foi acompanhada da necessidade de estudar, configurar e testar a aplicação, buscando compreender o funcionamento do sistema desenvolvido.

## 10. Dificuldades encontradas

Durante o desenvolvimento e a configuração do projeto, foram encontradas dificuldades em diferentes etapas:

- **Supabase:** configuração da conexão entre a aplicação e o serviço de banco de dados.
- **Banco de dados:** organização das tabelas, colunas, relacionamentos e permissões necessárias para o funcionamento.
- **Testes:** execução dos testes automatizados e compreensão dos resultados apresentados.
- **GitHub:** organização dos arquivos e envio do projeto para o repositório.

Essas dificuldades exigiram atenção para identificar os problemas, realizar ajustes e verificar se as funcionalidades estavam funcionando corretamente.

## 11. Testes

O projeto possui testes automatizados para verificar o funcionamento da API e dos DAOs.

Para executar os testes, utilizar:

    npm test

Os testes da API verificam as requisições, validações e respostas do servidor. Os testes dos DAOs utilizam dados simulados, sem acessar diretamente o Supabase.

## 12. Como executar o projeto

**Requisitos:**
- Node.js versão 22 ou superior.
- Projeto configurado no Supabase.

**Passos:**

1. Instalar as dependências:

       npm ci

2. Configurar o arquivo `.env` com os dados de acesso ao Supabase, utilizando `.env.example` como modelo.

3. Configurar o banco de dados utilizando os scripts disponíveis na pasta `sql/`, conforme as orientações do projeto.

4. Iniciar o servidor:

       npm start

5. Abrir no navegador:

       http://127.0.0.1:3000

## 13. Aprendizados

O projeto proporcionou contato com diferentes tecnologias e etapas do desenvolvimento de software.

Foi possível estudar a integração entre frontend, backend e banco de dados, além do funcionamento de uma API, das operações CRUD e dos testes automatizados.

O processo também mostrou a importância de configurar corretamente o ambiente, organizar os arquivos e utilizar ferramentas de versionamento como o GitHub.

Outro aprendizado importante foi a necessidade de compreender o código desenvolvido, inclusive quando são utilizadas ferramentas de inteligência artificial ou auxílio externo.

## 14. Considerações finais

O desenvolvimento do Karaokê proporcionou a aplicação prática de conceitos estudados em Programação III.

A atividade permitiu conhecer melhor as etapas necessárias para construir uma aplicação integrada, desde a interface até o armazenamento e a consulta de informações.

Além do funcionamento do sistema, o estudo do código foi importante para compreender as tecnologias utilizadas e a relação entre as diferentes partes de um projeto.