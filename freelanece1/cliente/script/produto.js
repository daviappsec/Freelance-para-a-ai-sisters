
"use strict";

(() => {

    // ==========================================
    // CONEXÃO COM O SUPABASE
    // ==========================================

    const clienteSupabase = window.supabaseClient;

    // ==========================================
    // ELEMENTOS DA PÁGINA
    // ==========================================

    const listaProdutos = document.querySelector(".produtosAdcionados");

    // ==========================================
    // FORMATAR PREÇO
    // ==========================================

    function formatarPreco(valor) {

        return Number(valor).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });

    }

    // ==========================================
    // CARREGAR PRODUTOS DO SUPABASE
    // ==========================================

    async function carregarProdutos() {

        if (!clienteSupabase) {
            console.error("Conexão com o Supabase não encontrada.");
            return;
        }

        if (!listaProdutos) {
            console.error("Elemento .produtosAdcionados não encontrado.");
            return;
        }

        listaProdutos.innerHTML = "<p>Carregando produtos...</p>";

        try {

            const { data: produtos, error } = await clienteSupabase
                .from("produtos")
                .select("id, nome, descricao, preco, imagem_url")
                .eq("ativo", true)
                .order("created_at", { ascending: false });

            if (error) {
                throw error;
            }

            listaProdutos.innerHTML = "";

            if (!produtos || produtos.length === 0) {

                listaProdutos.innerHTML =
                    '<p class="mensagemVazia">Nenhum produto disponível no momento.</p>';

                return;
            }

            produtos.forEach(function (produto) {

                const card = document.createElement("article");
                card.classList.add("produtoAcai");

                const imagem = document.createElement("img");
                imagem.src = produto.imagem_url;
                imagem.alt = produto.nome;
                imagem.loading = "lazy";

                imagem.onerror = function () {
                    imagem.alt = "Imagem indisponível";
                    console.error("Não foi possível carregar:", produto.imagem_url);
                };

                const informacoes = document.createElement("div");
                informacoes.classList.add("descricaoDoProduto");

                const titulo = document.createElement("h3");
                titulo.classList.add("tituloDoAcai");
                titulo.textContent = produto.nome;

                const descricao = document.createElement("p");
                descricao.classList.add("descricaoDoAcai");
                descricao.textContent = produto.descricao;

                const preco = document.createElement("strong");
                preco.classList.add("valorDoacai");
                preco.textContent = "Valor: " + formatarPreco(produto.preco);

                const areaBotao = document.createElement("div");
                areaBotao.classList.add("divButaoEscolherProduto");

                const botao = document.createElement("a");
                botao.classList.add("butaoEscolherProduto");
                botao.href = `opcoes.html?id=${encodeURIComponent(produto.id)}`;
                botao.textContent = "Escolher";

                informacoes.append(titulo, descricao, preco);

                areaBotao.appendChild(botao);

                card.append(imagem, informacoes, areaBotao);

                listaProdutos.appendChild(card);

            });

        } catch (erro) {

            console.error("Erro ao carregar produtos:", erro);

            listaProdutos.innerHTML =
                '<p class="mensagemVazia">Não foi possível carregar os produtos.</p>';

        }

    }

    // ==========================================
    // MENU HAMBÚRGUER
    // ==========================================

    function iniciarMenu() {

        const menuBtn = document.getElementById("menuBtn");
        const menu = document.getElementById("menu");

        if (!menuBtn || !menu) {
            console.error("Botão ou menu não encontrado. Verifique os IDs no HTML.");
            return;
        }

        menuBtn.type = "button";
        menuBtn.setAttribute("aria-expanded", "false");
        menuBtn.setAttribute("aria-label", "Abrir menu");

        menuBtn.addEventListener("click", function (event) {

            event.stopPropagation();

            const aberto = menu.classList.toggle("ativo");

            menuBtn.setAttribute("aria-expanded", String(aberto));

            menuBtn.setAttribute(
                "aria-label",
                aberto ? "Fechar menu" : "Abrir menu"
            );

        });

        document.addEventListener("click", function (event) {

            if (!menu.contains(event.target) && !menuBtn.contains(event.target)) {

                menu.classList.remove("ativo");

                menuBtn.setAttribute("aria-expanded", "false");
                menuBtn.setAttribute("aria-label", "Abrir menu");

            }

        });

        document.addEventListener("keydown", function (event) {

            if (event.key === "Escape") {

                menu.classList.remove("ativo");

                menuBtn.setAttribute("aria-expanded", "false");
                menuBtn.setAttribute("aria-label", "Abrir menu");

            }

        });

    }

    // ==========================================
    // INICIAR
    // ==========================================

    iniciarMenu();
    carregarProdutos();

})();
