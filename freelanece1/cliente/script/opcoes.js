
"use strict";

(() => {

    // ======================================
    // SUPABASE
    // ======================================

    const clienteSupabase = window.supabaseClient;

    // ======================================
    // ELEMENTOS DO HTML
    // ======================================

    const tituloAcai = document.querySelector(".tituloDoAcai");
    const descricaoAcai = document.querySelector(".descricaoDoAcai");
    const precoOriginal = document.querySelector(".valorDoacai");
    const imagemProduto = document.querySelector(".fotoDaOpcaoSelecionada img");

    const listaAdicionais = document.querySelector(".opcoesDeAdicionais");
    const valorTotalFixado = document.getElementById("valorTotalFixado");
    const barraFixa = document.getElementById("sectionValorTotalFixado");
    const botaoAvancar = document.querySelector(".AvancarOPedido");

    // ======================================
    // VARIÁVEIS
    // ======================================

    let produtoAtual = null;
    let complementosAtuais = [];
    let quantidades = {};

    // ======================================
    // FUNÇÕES GERAIS
    // ======================================

    function formatarPreco(valor) {
        return Number(valor).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
    }

    function obterIdProduto() {
        const parametros = new URLSearchParams(window.location.search);
        return parametros.get("id");
    }

    // ======================================
    // CARREGAR PRODUTO
    // ======================================

    async function carregarProduto() {
        const idProduto = obterIdProduto();

        if (!idProduto) {
            alert("Produto não identificado.");
            window.location.href = "produtos.html";
            return;
        }

        if (!clienteSupabase) {
            alert("Não foi possível conectar ao servidor.");
            console.error("window.supabaseClient não foi encontrado.");
            return;
        }

        try {
            const { data: produto, error } = await clienteSupabase
                .from("produtos")
                .select("id, nome, descricao, preco, imagem_url, ativo")
                .eq("id", idProduto)
                .eq("ativo", true)
                .single();

            if (error || !produto) {
                throw error || new Error("Produto não encontrado.");
            }

            produtoAtual = produto;

            tituloAcai.textContent = produto.nome;
            descricaoAcai.textContent = produto.descricao;
            precoOriginal.textContent =
                `Valor: ${formatarPreco(produto.preco)}`;

            imagemProduto.src = produto.imagem_url;
            imagemProduto.alt = produto.nome;

            imagemProduto.onerror = function () {
                console.error("Não foi possível carregar a imagem do produto.");
            };

            await carregarComplementos();

        } catch (erro) {
            console.error("Erro ao carregar produto:", erro);

            alert("Não foi possível encontrar esse produto.");
            window.location.href = "produtos.html";
        }
    }

    // ======================================
    // CARREGAR COMPLEMENTOS
    // ======================================

    async function carregarComplementos() {
        listaAdicionais.innerHTML = "<p>Carregando adicionais...</p>";

        try {
            const { data: complementos, error } = await clienteSupabase
                .from("complementos")
                .select("id, nome, preco, imagem_url")
                .eq("produto_id", produtoAtual.id);

            if (error) {
                throw error;
            }

            complementosAtuais = complementos || [];

            listaAdicionais.innerHTML = "";

            if (complementosAtuais.length === 0) {
                listaAdicionais.innerHTML =
                    '<p class="mensagemVazia">Este produto não possui adicionais.</p>';
            } else {
                complementosAtuais.forEach(criarCardComplemento);
            }

            calcularTotal();

        } catch (erro) {
            console.error("Erro ao carregar complementos:", erro);

            listaAdicionais.innerHTML =
                '<p class="mensagemVazia">Não foi possível carregar os adicionais.</p>';
        }
    }

    // ======================================
    // CRIAR CARD DE COMPLEMENTO
    // ======================================

    function criarCardComplemento(complemento) {
        const card = document.createElement("article");
        card.classList.add("adicional");
        card.dataset.id = complemento.id;

        const imagemContainer = document.createElement("div");
        imagemContainer.classList.add("imagemAdicional");

        const imagem = document.createElement("img");
        imagem.src = complemento.imagem_url;
        imagem.alt = complemento.nome;
        imagem.loading = "lazy";

        imagem.onerror = function () {
            console.error("Erro ao carregar imagem do complemento:", complemento.nome);
        };

        imagemContainer.appendChild(imagem);

        const informacoes = document.createElement("div");
        informacoes.classList.add("informacoesAdicional");

        const nome = document.createElement("h3");
        nome.classList.add("nomeAdicional");
        nome.textContent = complemento.nome;

        const preco = document.createElement("span");
        preco.classList.add("precoAdicional");
        preco.dataset.preco = complemento.preco;
        preco.textContent = formatarPreco(complemento.preco);

        informacoes.append(nome, preco);

        const quantidadeContainer = document.createElement("div");
        quantidadeContainer.classList.add("quantidadeAdicional");

        const diminuir = document.createElement("button");
        diminuir.type = "button";
        diminuir.classList.add("diminuir");
        diminuir.textContent = "−";
        diminuir.setAttribute("aria-label", `Diminuir ${complemento.nome}`);

        const quantidade = document.createElement("span");
        quantidade.classList.add("quantidade");
        quantidade.textContent = "0";

        const aumentar = document.createElement("button");
        aumentar.type = "button";
        aumentar.classList.add("aumentar");
        aumentar.textContent = "+";
        aumentar.setAttribute("aria-label", `Aumentar ${complemento.nome}`);

        diminuir.addEventListener("click", function () {
            const atual = quantidades[complemento.id] || 0;

            if (atual > 0) {
                quantidades[complemento.id] = atual - 1;
                quantidade.textContent = quantidades[complemento.id];
                calcularTotal();
            }
        });

        aumentar.addEventListener("click", function () {
            const atual = quantidades[complemento.id] || 0;

            quantidades[complemento.id] = atual + 1;
            quantidade.textContent = quantidades[complemento.id];

            calcularTotal();
        });

        quantidadeContainer.append(diminuir, quantidade, aumentar);

        card.append(imagemContainer, informacoes, quantidadeContainer);

        listaAdicionais.appendChild(card);
    }

    // ======================================
    // CALCULAR TOTAL
    // ======================================

    function calcularTotal() {
        if (!produtoAtual) return 0;

        let total = Number(produtoAtual.preco);

        complementosAtuais.forEach(function (complemento) {
            const quantidade = quantidades[complemento.id] || 0;
            total += Number(complemento.preco) * quantidade;
        });

        precoOriginal.textContent = `Valor: ${formatarPreco(total)}`;
        valorTotalFixado.textContent = `Preço: ${formatarPreco(total)}`;

        return total;
    }

    // ======================================
    // AVANÇAR PARA FINALIZAÇÃO
    // ======================================

    botaoAvancar.addEventListener("click", function () {
        if (!produtoAtual) {
            alert("Aguarde o carregamento do produto.");
            return;
        }

        const adicionaisEscolhidos = [];

        complementosAtuais.forEach(function (complemento) {
            const quantidade = quantidades[complemento.id] || 0;

            if (quantidade > 0) {
                adicionaisEscolhidos.push({
                    id: complemento.id,
                    nome: complemento.nome,
                    preco: Number(complemento.preco),
                    quantidade: quantidade,
                    subtotal: Number(complemento.preco) * quantidade
                });
            }
        });

        const subtotalAdicionais = adicionaisEscolhidos.reduce(
            (total, adicional) => total + adicional.subtotal,
            0
        );

        const pedido = {
            produto: {
                id: produtoAtual.id,
                nome: produtoAtual.nome,
                descricao: produtoAtual.descricao,
                imagem: produtoAtual.imagem_url,
                precoBase: Number(produtoAtual.preco),
                quantidade: 1
            },

            adicionais: adicionaisEscolhidos,

            subtotalAdicionais: subtotalAdicionais,

            total: Number(produtoAtual.preco) + subtotalAdicionais
        };

        try {
            localStorage.setItem("pedido", JSON.stringify(pedido));
            window.location.href = "finalizar.html";
        } catch (erro) {
            console.error("Erro ao salvar pedido:", erro);
            alert("Não foi possível avançar. Tente novamente.");
        }
    });

    // ======================================
    // BARRA FIXA DE PREÇO
    // ======================================

    if ("IntersectionObserver" in window && precoOriginal && barraFixa) {
        const observador = new IntersectionObserver(function (entradas) {
            entradas.forEach(function (entrada) {
                barraFixa.classList.toggle("visivel", !entrada.isIntersecting);
            });
        });

        observador.observe(precoOriginal);
    }

    // ======================================
    // INICIAR
    // ======================================

    carregarProduto();

})();
