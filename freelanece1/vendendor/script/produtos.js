
"use strict";

(() => {

    // ==========================================
    // ELEMENTOS DO FORMULÁRIO
    // ==========================================

    const formProduto = document.getElementById("formProduto");

    const imagemProduto = document.getElementById("imagemProduto");
    const tituloProduto = document.getElementById("tituloProduto");
    const descricaoProduto = document.getElementById("descricaoProduto");
    const precoProduto = document.getElementById("precoProduto");

    const imagemComplemento = document.getElementById("imagemComplemento");
    const nomeComplemento = document.getElementById("nomeComplemento");
    const precoComplemento = document.getElementById("precoComplemento");

    const adicionarComplemento = document.getElementById("adicionarComplemento");

    const previewProduto = document.getElementById("previewProduto");
    const previewComplemento = document.getElementById("previewComplemento");

    const textoPreviewProduto = document.getElementById("textoPreviewProduto");
    const textoPreviewComplemento = document.getElementById("textoPreviewComplemento");

    const complementosAdicionados = document.getElementById("complementosAdicionados");
    const listaProdutos = document.getElementById("listaProdutos");
    const mensagemFormulario = document.getElementById("mensagemFormulario");

    // ==========================================
    // CONFIGURAÇÕES DA LOJA
    // ==========================================

    const ativarDelivery = document.getElementById("ativarDelivery");
    const textoDelivery = document.getElementById("textoDelivery");

    const modoFuncionamento = document.getElementById("modoFuncionamento");
    const configuracaoHorarios = document.getElementById("configuracaoHorarios");
    const salvarFuncionamento = document.getElementById("salvarFuncionamento");
    const mensagemFuncionamento = document.getElementById("mensagemFuncionamento");

    // ==========================================
    // SUPABASE
    // ==========================================

    const bancoDados = window.supabaseClient;
    const BUCKET = "acai-sisters";

    // ==========================================
    // ESTADO DAS CONFIGURAÇÕES
    // ==========================================

    let idConfiguracao = null;

    let configuracoesLoja = {
        funcionamento: {
            modo: "automatico",
            horarios: {}
        },
        delivery_ativo: true
    };

    // ==========================================
    // ARMAZENAMENTO TEMPORÁRIO
    // ==========================================

    let complementos = [];

    let fotoProduto = null;
    let fotoComplemento = null;

    let previewProdutoURL = "";
    let previewComplementoURL = "";

    // ==========================================
    // VERIFICAR AUTENTICAÇÃO
    // ==========================================

    async function verificarLogin() {

        if (!bancoDados) {
            console.error("Conexão com o Supabase não encontrada.");
            alert("A conexão com o Supabase não foi encontrada.");
            return false;
        }

        const { data, error } = await bancoDados.auth.getSession();

        if (error || !data.session) {
            window.location.href = "index.html";
            return false;
        }

        return true;
    }

    // ==========================================
    // FUNÇÕES GERAIS
    // ==========================================

    function formatarPreco(valor) {

        return Number(valor).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });

    }

    function mostrarMensagem(mensagem, erro = false) {

        mensagemFormulario.textContent = mensagem;
        mensagemFormulario.style.color = erro ? "red" : "green";

    }

    function validarImagem(arquivo) {

        if (!arquivo) {
            throw new Error("Selecione uma imagem.");
        }

        const tiposPermitidos = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!tiposPermitidos.includes(arquivo.type)) {
            throw new Error("Utilize uma imagem JPG, PNG ou WEBP.");
        }

        if (arquivo.size > 5 * 1024 * 1024) {
            throw new Error("A imagem deve ter no máximo 5 MB.");
        }

    }

    // ==========================================
    // SUPABASE STORAGE
    // ==========================================

    async function enviarImagem(arquivo, pasta) {

        validarImagem(arquivo);

        const extensao = arquivo.name.split(".").pop().toLowerCase();
        const caminho = `${pasta}/${crypto.randomUUID()}.${extensao}`;

        const { error } = await bancoDados.storage
            .from(BUCKET)
            .upload(caminho, arquivo, {
                contentType: arquivo.type,
                upsert: false
            });

        if (error) {
            throw error;
        }

        const { data } = bancoDados.storage
            .from(BUCKET)
            .getPublicUrl(caminho);

        return {
            caminho: caminho,
            url: data.publicUrl
        };

    }

    async function removerImagens(caminhos) {

        const caminhosValidos = caminhos.filter(Boolean);

        if (caminhosValidos.length === 0) {
            return;
        }

        const { error } = await bancoDados.storage
            .from(BUCKET)
            .remove(caminhosValidos);

        if (error) {
            throw error;
        }

    }

    // ==========================================
    // PRÉ-VISUALIZAÇÃO DO AÇAÍ
    // ==========================================

    imagemProduto.addEventListener("change", function () {

        const arquivo = imagemProduto.files[0];

        if (!arquivo) {
            return;
        }

        try {

            validarImagem(arquivo);

            fotoProduto = arquivo;

            if (previewProdutoURL) {
                URL.revokeObjectURL(previewProdutoURL);
            }

            previewProdutoURL = URL.createObjectURL(arquivo);

            previewProduto.src = previewProdutoURL;
            previewProduto.style.display = "block";

            textoPreviewProduto.style.display = "none";

        } catch (erro) {

            fotoProduto = null;
            imagemProduto.value = "";

            mostrarMensagem(erro.message, true);

        }

    });

    // ==========================================
    // PRÉ-VISUALIZAÇÃO DO COMPLEMENTO
    // ==========================================

    imagemComplemento.addEventListener("change", function () {

        const arquivo = imagemComplemento.files[0];

        if (!arquivo) {
            return;
        }

        try {

            validarImagem(arquivo);

            fotoComplemento = arquivo;

            if (previewComplementoURL) {
                URL.revokeObjectURL(previewComplementoURL);
            }

            previewComplementoURL = URL.createObjectURL(arquivo);

            previewComplemento.src = previewComplementoURL;
            previewComplemento.style.display = "block";

            textoPreviewComplemento.style.display = "none";

        } catch (erro) {

            fotoComplemento = null;
            imagemComplemento.value = "";

            mostrarMensagem(erro.message, true);

        }

    });

    // ==========================================
    // ADICIONAR COMPLEMENTO
    // ==========================================

    adicionarComplemento.addEventListener("click", function () {

        const nome = nomeComplemento.value.trim();
        const preco = Number(precoComplemento.value);

        if (
            !nome ||
            precoComplemento.value === "" ||
            !Number.isFinite(preco) ||
            preco < 0
        ) {
            alert("Informe o nome e um preço válido para o complemento.");
            return;
        }

        if (!fotoComplemento) {
            alert("Selecione uma imagem para o complemento.");
            return;
        }

        complementos.push({

            id: crypto.randomUUID(),
            nome: nome,
            preco: preco,
            arquivo: fotoComplemento,
            imagemPreview: previewComplementoURL

        });

        renderizarComplementos();

        nomeComplemento.value = "";
        precoComplemento.value = "";
        imagemComplemento.value = "";

        fotoComplemento = null;
        previewComplementoURL = "";

        previewComplemento.src = "";
        previewComplemento.style.display = "none";

        textoPreviewComplemento.style.display = "block";

    });

    // ==========================================
    // MOSTRAR COMPLEMENTOS TEMPORÁRIOS
    // ==========================================

    function renderizarComplementos() {

        complementosAdicionados.innerHTML = "";

        if (complementos.length === 0) {

            complementosAdicionados.innerHTML =
                '<p class="mensagemVazia">Nenhum complemento adicionado.</p>';

            return;
        }

        complementos.forEach(function (complemento) {

            const item = document.createElement("article");
            item.classList.add("itemComplemento");

            const imagem = document.createElement("img");
            imagem.src = complemento.imagemPreview;
            imagem.alt = complemento.nome;

            const informacoes = document.createElement("div");
            informacoes.classList.add("infoComplemento");

            const nome = document.createElement("h5");
            nome.textContent = complemento.nome;

            const preco = document.createElement("span");
            preco.textContent = formatarPreco(complemento.preco);

            const botaoRemover = document.createElement("button");
            botaoRemover.type = "button";
            botaoRemover.classList.add("removerComplemento");
            botaoRemover.textContent = "Remover";

            botaoRemover.addEventListener("click", function () {

                URL.revokeObjectURL(complemento.imagemPreview);

                complementos = complementos.filter(function (item) {
                    return item.id !== complemento.id;
                });

                renderizarComplementos();

            });

            informacoes.append(nome, preco);
            item.append(imagem, informacoes, botaoRemover);

            complementosAdicionados.appendChild(item);

        });

    }

    // ==========================================
    // LIMPAR FORMULÁRIO
    // ==========================================

    function limparFormulario() {

        formProduto.reset();

        fotoProduto = null;
        fotoComplemento = null;

        complementos.forEach(function (complemento) {
            URL.revokeObjectURL(complemento.imagemPreview);
        });

        complementos = [];

        if (previewProdutoURL) {
            URL.revokeObjectURL(previewProdutoURL);
        }

        if (previewComplementoURL) {
            URL.revokeObjectURL(previewComplementoURL);
        }

        previewProdutoURL = "";
        previewComplementoURL = "";

        previewProduto.src = "";
        previewProduto.style.display = "none";

        previewComplemento.src = "";
        previewComplemento.style.display = "none";

        textoPreviewProduto.style.display = "block";
        textoPreviewComplemento.style.display = "block";

        renderizarComplementos();

    }

    // ==========================================
    // CADASTRAR AÇAÍ
    // ==========================================

    formProduto.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (!fotoProduto) {
            mostrarMensagem("Selecione uma imagem para o açaí.", true);
            return;
        }

        const nome = tituloProduto.value.trim();
        const descricao = descricaoProduto.value.trim();
        const preco = Number(precoProduto.value);

        if (
            !nome ||
            !descricao ||
            precoProduto.value === "" ||
            !Number.isFinite(preco) ||
            preco <= 0
        ) {
            mostrarMensagem("Confira os dados do produto.", true);
            return;
        }

        const botaoEnviar = formProduto.querySelector('button[type="submit"]');
        const textoOriginal = botaoEnviar.textContent;

        const caminhosEnviados = [];
        let produtoCadastrado = null;

        botaoEnviar.disabled = true;
        botaoEnviar.textContent = "Cadastrando...";

        mostrarMensagem("Enviando produto...");

        try {

            const imagemEnviada = await enviarImagem(fotoProduto, "produtos");

            caminhosEnviados.push(imagemEnviada.caminho);

            const complementosPreparados = [];

            for (const complemento of complementos) {

                const imagem = await enviarImagem(
                    complemento.arquivo,
                    "complementos"
                );

                caminhosEnviados.push(imagem.caminho);

                complementosPreparados.push({

                    produto_id: null,
                    nome: complemento.nome,
                    preco: complemento.preco,
                    imagem_url: imagem.url,
                    imagem_path: imagem.caminho

                });

            }

            const { data: produto, error: erroProduto } = await bancoDados
                .from("produtos")
                .insert({

                    nome: nome,
                    descricao: descricao,
                    preco: preco,
                    imagem_url: imagemEnviada.url,
                    imagem_path: imagemEnviada.caminho,
                    ativo: true

                })
                .select()
                .single();

            if (erroProduto) {
                throw erroProduto;
            }

            produtoCadastrado = produto;

            if (complementosPreparados.length > 0) {

                const dadosComplementos = complementosPreparados.map(function (complemento) {

                    return {
                        ...complemento,
                        produto_id: produto.id
                    };

                });

                const { error: erroComplementos } = await bancoDados
                    .from("complementos")
                    .insert(dadosComplementos);

                if (erroComplementos) {
                    throw erroComplementos;
                }

            }

            limparFormulario();

            mostrarMensagem("Açaí cadastrado com sucesso!");

            await renderizarProdutos();

        } catch (erro) {

            console.error("Erro ao cadastrar:", erro);

            if (produtoCadastrado) {

                const { error: erroExclusao } = await bancoDados
                    .from("produtos")
                    .delete()
                    .eq("id", produtoCadastrado.id);

                if (erroExclusao) {
                    console.error("Erro ao desfazer cadastro do produto:", erroExclusao);
                }

            }

            try {

                await removerImagens(caminhosEnviados);

            } catch (erroImagem) {

                console.error("Erro ao remover imagens:", erroImagem);

            }

            mostrarMensagem(
                "Não foi possível cadastrar. Verifique o Console para identificar o erro.",
                true
            );

        } finally {

            botaoEnviar.disabled = false;
            botaoEnviar.textContent = textoOriginal;

        }

    });

    // ==========================================
    // MOSTRAR PRODUTOS CADASTRADOS
    // ==========================================

    async function renderizarProdutos() {

        listaProdutos.innerHTML = "<p>Carregando produtos...</p>";

        try {

            const { data: produtos, error } = await bancoDados
                .from("produtos")
                .select("id, nome, descricao, preco, imagem_url, imagem_path")
                .order("created_at", { ascending: false });

            if (error) {
                throw error;
            }

            listaProdutos.innerHTML = "";

            if (!produtos || produtos.length === 0) {

                listaProdutos.innerHTML =
                    '<p class="mensagemVazia">Nenhum produto cadastrado.</p>';

                return;
            }

            produtos.forEach(function (produto) {

                const card = document.createElement("article");
                card.classList.add("cardProduto");

                const imagem = document.createElement("img");
                imagem.src = produto.imagem_url;
                imagem.alt = produto.nome;

                const informacoes = document.createElement("div");
                informacoes.classList.add("infoProduto");

                const titulo = document.createElement("h3");
                titulo.textContent = produto.nome;

                const descricao = document.createElement("p");
                descricao.textContent = produto.descricao;

                const preco = document.createElement("strong");
                preco.textContent = formatarPreco(produto.preco);

                const acoes = document.createElement("div");
                acoes.classList.add("acoesProduto");

                const link = document.createElement("a");
                link.classList.add("linkProduto");
                link.href = `../cliente/opcoes.html?id=${encodeURIComponent(produto.id)}`;
                link.textContent = "Visualizar produto";

                const botaoExcluir = document.createElement("button");
                botaoExcluir.type = "button";
                botaoExcluir.classList.add("botaoExcluirProduto");
                botaoExcluir.textContent = "Apagar produto";

                botaoExcluir.addEventListener("click", async function () {

                    const confirmar = confirm(
                        `Deseja realmente apagar "${produto.nome}"?`
                    );

                    if (!confirmar) {
                        return;
                    }

                    botaoExcluir.disabled = true;
                    botaoExcluir.textContent = "Apagando...";

                    try {

                        const { data: adicionais, error: erroAdicionais } =
                            await bancoDados
                                .from("complementos")
                                .select("id, imagem_path")
                                .eq("produto_id", produto.id);

                        if (erroAdicionais) {
                            throw erroAdicionais;
                        }

                        const { error: erroExcluirComplementos } = await bancoDados
                            .from("complementos")
                            .delete()
                            .eq("produto_id", produto.id);

                        if (erroExcluirComplementos) {
                            throw erroExcluirComplementos;
                        }

                        const { data: produtoExcluido, error: erroExcluirProduto } =
                            await bancoDados
                                .from("produtos")
                                .delete()
                                .eq("id", produto.id)
                                .select("id");

                        if (erroExcluirProduto) {
                            throw erroExcluirProduto;
                        }

                        if (!produtoExcluido || produtoExcluido.length === 0) {
                            throw new Error(
                                "Nenhum produto foi excluído. Verifique as permissões DELETE."
                            );
                        }

                        const caminhos = [
                            produto.imagem_path,
                            ...(adicionais || []).map(function (item) {
                                return item.imagem_path;
                            })
                        ].filter(Boolean);

                        try {
                            await removerImagens(caminhos);
                        } catch (erroImagem) {
                            console.error("Erro ao remover imagens:", erroImagem);

                            alert(
                                "Produto e complementos apagados, mas algumas imagens podem permanecer no armazenamento."
                            );
                        }

                        await renderizarProdutos();

                    } catch (erro) {

                        console.error("Erro ao excluir produto:", erro);

                        alert(
                            "Não foi possível apagar o produto. Verifique o Console do navegador."
                        );

                        botaoExcluir.disabled = false;
                        botaoExcluir.textContent = "Apagar produto";

                    }

                });

                informacoes.append(titulo, descricao, preco);
                acoes.append(link, botaoExcluir);
                card.append(imagem, informacoes, acoes);

                listaProdutos.appendChild(card);

            });

        } catch (erro) {

            console.error("Erro ao carregar produtos:", erro);

            listaProdutos.innerHTML =
                '<p class="mensagemVazia">Erro ao carregar os produtos.</p>';

        }

    }

    // ==========================================
    // CONFIGURAÇÕES NO SUPABASE
    // ==========================================

    async function carregarConfiguracoes() {

        const { data, error } = await bancoDados
            .from("configuracoes")
            .select("id, funcionamento, delivery_ativo")
            .order("id", { ascending: true })
            .limit(1);

        if (error) {
            throw error;
        }

        if (data && data.length > 0) {

            const registro = data[0];

            idConfiguracao = registro.id;

            configuracoesLoja = {
                funcionamento: registro.funcionamento || {
                    modo: "automatico",
                    horarios: {}
                },
                delivery_ativo: registro.delivery_ativo
            };

        } else {

            idConfiguracao = null;

            configuracoesLoja = {
                funcionamento: {
                    modo: "automatico",
                    horarios: {}
                },
                delivery_ativo: true
            };

        }

        carregarFuncionamento();
        carregarDelivery();

    }

    async function salvarConfiguracoes() {

        const dados = {
            funcionamento: configuracoesLoja.funcionamento,
            delivery_ativo: configuracoesLoja.delivery_ativo,
            atualizado_em: new Date().toISOString()
        };

        let resultado;

        if (idConfiguracao !== null) {

            resultado = await bancoDados
                .from("configuracoes")
                .update(dados)
                .eq("id", idConfiguracao)
                .select("id")
                .single();

        } else {

            resultado = await bancoDados
                .from("configuracoes")
                .insert(dados)
                .select("id")
                .single();

        }

        if (resultado.error) {
            throw resultado.error;
        }

        idConfiguracao = resultado.data.id;

    }

    // ==========================================
    // HORÁRIOS DE FUNCIONAMENTO
    // ==========================================

    function carregarFuncionamento() {

        const funcionamento = configuracoesLoja.funcionamento || {};

        modoFuncionamento.value = funcionamento.modo || "automatico";

        const horarios = funcionamento.horarios || {};

        document.querySelectorAll(".linhaHorario").forEach(function (linha) {

            const dia = linha.dataset.dia;
            const horario = horarios[dia] || {};

            const checkbox = linha.querySelector(".diaAtivo");
            const abertura = linha.querySelector(".horaAbertura");
            const fechamento = linha.querySelector(".horaFechamento");

            checkbox.checked = horario.ativo === true;

            abertura.value = horario.abertura || "";
            fechamento.value = horario.fechamento || "";

            atualizarCamposHorario(linha);

        });

        atualizarVisibilidadeHorarios();

    }

    function atualizarCamposHorario(linha) {

        const checkbox = linha.querySelector(".diaAtivo");
        const abertura = linha.querySelector(".horaAbertura");
        const fechamento = linha.querySelector(".horaFechamento");

        abertura.disabled = !checkbox.checked;
        fechamento.disabled = !checkbox.checked;

        if (!checkbox.checked) {
            abertura.value = "";
            fechamento.value = "";
        }

    }

    function atualizarVisibilidadeHorarios() {

        configuracaoHorarios.style.display =
            modoFuncionamento.value === "automatico" ? "block" : "none";

    }

    modoFuncionamento.addEventListener("change", function () {
        atualizarVisibilidadeHorarios();
    });

    document.querySelectorAll(".linhaHorario").forEach(function (linha) {

        const checkbox = linha.querySelector(".diaAtivo");

        checkbox.addEventListener("change", function () {
            atualizarCamposHorario(linha);
        });

    });

    // ==========================================
    // SALVAR FUNCIONAMENTO
    // ==========================================

    salvarFuncionamento.addEventListener("click", async function () {

        const horarios = {};
        let horarioInvalido = false;

        document.querySelectorAll(".linhaHorario").forEach(function (linha) {

            const dia = linha.dataset.dia;

            const ativo = linha.querySelector(".diaAtivo").checked;
            const abertura = linha.querySelector(".horaAbertura").value;
            const fechamento = linha.querySelector(".horaFechamento").value;

            if (ativo && (!abertura || !fechamento || abertura === fechamento)) {
                horarioInvalido = true;
            }

            horarios[dia] = {
                ativo: ativo,
                abertura: abertura,
                fechamento: fechamento
            };

        });

        if (horarioInvalido && modoFuncionamento.value === "automatico") {

            mensagemFuncionamento.textContent =
                "Confira os horários dos dias ativados. A abertura e o fechamento precisam ser diferentes.";

            mensagemFuncionamento.style.color = "red";

            return;

        }

        const botao = salvarFuncionamento;
        const textoOriginal = botao.textContent;

        botao.disabled = true;
        botao.textContent = "Salvando...";

        configuracoesLoja.funcionamento = {
            modo: modoFuncionamento.value,
            horarios: horarios
        };

        try {

            await salvarConfiguracoes();

            mensagemFuncionamento.textContent =
                "Configurações de funcionamento salvas com sucesso.";

            mensagemFuncionamento.style.color = "green";

        } catch (erro) {

            console.error("Erro ao salvar funcionamento:", erro);

            mensagemFuncionamento.textContent =
                "Não foi possível salvar as configurações. Verifique o Console.";

            mensagemFuncionamento.style.color = "red";

        } finally {

            botao.disabled = false;
            botao.textContent = textoOriginal;

        }

    });

    // ==========================================
    // CONFIGURAÇÃO DE DELIVERY
    // ==========================================

    function carregarDelivery() {

        ativarDelivery.checked = configuracoesLoja.delivery_ativo === true;

        atualizarTextoDelivery();

    }

    function atualizarTextoDelivery() {

        textoDelivery.textContent = ativarDelivery.checked
            ? "Delivery ativado"
            : "Delivery desativado";

    }

    ativarDelivery.addEventListener("change", async function () {

        const estadoAnterior = configuracoesLoja.delivery_ativo;

        configuracoesLoja.delivery_ativo = ativarDelivery.checked;

        ativarDelivery.disabled = true;

        try {

            await salvarConfiguracoes();

            atualizarTextoDelivery();

        } catch (erro) {

            console.error("Erro ao salvar delivery:", erro);

            configuracoesLoja.delivery_ativo = estadoAnterior;
            ativarDelivery.checked = estadoAnterior;

            atualizarTextoDelivery();

            alert("Não foi possível salvar a configuração de delivery.");

        } finally {

            ativarDelivery.disabled = false;

        }

    });

    // ==========================================
    // INICIAR PAINEL
    // ==========================================

    async function iniciarPainel() {

        if (
            !formProduto ||
            !imagemProduto ||
            !imagemComplemento ||
            !adicionarComplemento ||
            !listaProdutos
        ) {
            console.error("Não foi possível encontrar todos os elementos do painel.");
            return;
        }

        const autenticado = await verificarLogin();

        if (!autenticado) {
            return;
        }

        renderizarComplementos();

        await renderizarProdutos();

        try {

            await carregarConfiguracoes();

        } catch (erro) {

            console.error("Erro ao carregar configurações da loja:", erro);

            mensagemFuncionamento.textContent =
                "Não foi possível carregar as configurações da loja.";

            mensagemFuncionamento.style.color = "red";

        }

    }

    // ==========================================
    // MENU
    // ==========================================

    const menuBtn = document.getElementById("menuBtn");
    const menu = document.getElementById("menu");

    if (menuBtn && menu) {

        menuBtn.addEventListener("click", () => {

            menu.classList.toggle("ativo");

            const aberto = menu.classList.contains("ativo");

            menuBtn.setAttribute("aria-expanded", aberto);

            menuBtn.setAttribute(
                "aria-label",
                aberto ? "Fechar menu" : "Abrir menu"
            );

        });

    }

    iniciarPainel();

})();
